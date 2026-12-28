import { GoogleGenAI } from '@google/genai';
import express, { type Request, type Response } from 'express';

const MODEL = 'gemini-3.5-flash-lite';

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const SECTION_IDS = ['about', 'pricing', 'testimonials', 'faq'] as const;

const styleOverrideSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', description: 'Element data-el ID (e.g. hero-title, header, section-hero, pricing-grid, faq-list).' },
    color: { type: 'string', description: 'Optional CSS hex color for text.' },
    backgroundColor: { type: 'string', description: 'Optional CSS hex color for background.' },
    fontSize: { type: 'string', description: 'Optional CSS font-size (e.g. 52px, 18px).' },
    fontWeight: { type: 'string', description: 'Optional numeric font weight string (400, 500, 600, 700, 800).' },
    padding: { type: 'string', description: 'Optional CSS padding shorthand.' },
    borderRadius: { type: 'string', description: 'Optional CSS border-radius (e.g. 12px, 999px).' },
    textAlign: { type: 'string', enum: ['left', 'center', 'right'] },
    gridColumns: { type: 'string', enum: ['1', '2', '3'] },
  },
  required: ['id'],
};

const textOverrideSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', description: 'Element data-el ID.' },
    text: { type: 'string', description: 'New plain-text content for the element.' },
  },
  required: ['id', 'text'],
};

const pricingPlanSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    name: { type: 'string' },
    price: { type: 'string' },
    cadence: { type: 'string' },
    description: { type: 'string' },
    features: { type: 'array', items: { type: 'string' } },
    cta: { type: 'string' },
    highlighted: { type: 'boolean' },
  },
  required: ['id', 'name', 'price', 'cadence', 'description', 'features', 'cta'],
};

const testimonialSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    quote: { type: 'string' },
    author: { type: 'string' },
    role: { type: 'string' },
  },
  required: ['id', 'quote', 'author', 'role'],
};

const faqSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    question: { type: 'string' },
    answer: { type: 'string' },
  },
  required: ['id', 'question', 'answer'],
};

const pageAddSchema = {
  type: 'object',
  properties: {
    name: { type: 'string', description: 'Short navigation label (1-2 words, e.g. Pricing, FAQ, Stories).' },
    slug: { type: 'string', description: 'URL-safe lowercase slug (e.g. pricing, faq, stories).' },
    sections: {
      type: 'array',
      items: { type: 'string', enum: ['hero', 'journeys', 'about', 'pricing', 'testimonials', 'faq'] },
      description: 'Ordered sections to place on the new page.',
    },
  },
  required: ['name', 'slug', 'sections'],
};

const patchSchema = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    subtitle: { type: 'string' },
    accent: { type: 'string', description: 'Hex color string like #e6f66a.' },
    compact: { type: 'boolean' },
    addSections: {
      type: 'array',
      items: { type: 'string', enum: [...SECTION_IDS] },
    },
    removeSections: {
      type: 'array',
      items: { type: 'string', enum: [...SECTION_IDS] },
    },
    addPage: pageAddSchema,
    textOverrides: {
      type: 'array',
      items: textOverrideSchema,
    },
    styleOverrides: {
      type: 'array',
      items: styleOverrideSchema,
    },
    pricingPlans: {
      type: 'array',
      items: pricingPlanSchema,
    },
    testimonials: {
      type: 'array',
      items: testimonialSchema,
    },
    faqItems: {
      type: 'array',
      items: faqSchema,
    },
  },
};

const followUpSchema = {
  type: 'object',
  properties: {
    label: { type: 'string', description: 'Short actionable pill label (3-6 words).' },
    prompt: { type: 'string', description: 'Prompt executed when clicked.' },
    action: { type: 'string', enum: ['open-logo'] },
  },
  required: ['label', 'prompt'],
};

const clarifyingQuestionSchema = {
  type: 'object',
  properties: {
    question: { type: 'string', description: 'Short clarifying question about an assumption made (max 14 words).' },
    options: {
      type: 'array',
      items: { type: 'string' },
      description: '2 to 3 concise tappable answer options (2-5 words each).',
    },
  },
  required: ['question', 'options'],
};

const editResponseSchema = {
  type: 'object',
  properties: {
    reply: { type: 'string', description: 'Concise 1-2 sentence response summarizing what changed and any assumption.' },
    steps: {
      type: 'array',
      items: { type: 'string' },
      description: '3 to 4 short build progress step labels.',
    },
    thoughts: {
      type: 'array',
      items: { type: 'string' },
      description: '2 to 3 short design reasoning notes.',
    },
    clarifyingQuestions: {
      type: 'array',
      items: clarifyingQuestionSchema,
      description: '1 to 2 immediate follow-up questions whenever the user request required an assumption or left key details unspecified. Return an empty array only when the request is completely unambiguous.',
    },
    variantA: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Short label for option A (2-3 words).' },
        summary: { type: 'string', description: 'Short description (4-7 words).' },
        swatch: { type: 'string', description: 'Hex color swatch representing option A.' },
        patch: patchSchema,
      },
      required: ['title', 'summary', 'patch'],
    },
    variantB: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Short label for option B (2-3 words).' },
        summary: { type: 'string', description: 'Short description (4-7 words).' },
        swatch: { type: 'string', description: 'Hex color swatch representing option B.' },
        patch: patchSchema,
      },
      required: ['title', 'summary', 'patch'],
    },
    followUps: {
      type: 'array',
      items: followUpSchema,
      description: '3 tailored next-step suggestions for the resulting page.',
    },
  },
  required: ['reply', 'steps', 'thoughts', 'clarifyingQuestions', 'variantA', 'variantB', 'followUps'],
};

const nextStepsResponseSchema = {
  type: 'object',
  properties: {
    followUps: {
      type: 'array',
      items: followUpSchema,
      description: '3 to 4 short, context-specific next-step pills for this page.',
    },
  },
  required: ['followUps'],
};

function sanitizeSiteForPrompt(site: Record<string, unknown>) {
  const rawOverrides = (site.mediaOverrides ?? {}) as Record<string, { kind?: string; src?: string }>;
  const safeMedia: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawOverrides)) {
    if (v && typeof v === 'object') {
      safeMedia[k] = v.src?.startsWith('data:') ? `[uploaded ${v.kind || 'media'}]` : String(v.src || '');
    }
  }
  const rawLogo = (site.logo && typeof site.logo === 'object' ? site.logo : null) as Record<string, unknown> | null;
  const safeLogo = rawLogo
    ? {
        kind: rawLogo.kind,
        text: rawLogo.text,
        font: rawLogo.font,
        accent: rawLogo.accent,
        textColor: rawLogo.textColor,
      }
    : undefined;
  const stylesObj = (site.styles && typeof site.styles === 'object' ? site.styles : {}) as Record<string, Record<string, unknown>>;
  const safePalette = {
    bodyBg: stylesObj.body?.backgroundColor,
    headerBg: stylesObj.header?.backgroundColor,
    footerBg: stylesObj.footer?.backgroundColor,
    heroBg: stylesObj['section-hero']?.backgroundColor,
    heroTitleColor: stylesObj['hero-title']?.color,
    heroCtaBg: stylesObj['hero-cta']?.backgroundColor,
    heroCtaColor: stylesObj['hero-cta']?.color,
  };
  return {
    title: site.title,
    subtitle: site.subtitle,
    accent: site.accent,
    compact: site.compact,
    branding: site.branding,
    logo: safeLogo,
    palette: safePalette,
    sections: site.sections,
    activePageId: site.activePageId,
    pages: Array.isArray(site.pages)
      ? site.pages.slice(0, 8).map((p: Record<string, unknown>) => ({
          id: p.id,
          name: p.name,
          slug: p.slug,
          sections: p.sections,
        }))
      : [],
    pricing: Array.isArray(site.pricing) ? site.pricing.slice(0, 4) : [],
    testimonials: Array.isArray(site.testimonials) ? site.testimonials.slice(0, 4) : [],
    faq: Array.isArray(site.faq) ? site.faq.slice(0, 6) : [],
    textOverrides: site.textOverrides,
    styles: site.styles,
    mediaOverrides: safeMedia,
    archetype: site.archetype,
    buildPhase: site.buildPhase,
    modules: Array.isArray(site.modules)
      ? site.modules.slice(0, 12).map((m: Record<string, unknown>) => ({
          id: m.id,
          type: m.type,
          name: m.name,
          slug: m.slug,
          rootPageId: m.rootPageId,
          capabilities: m.capabilities,
        }))
      : [],
  };
}

function withAiTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`AI_TIMEOUT:${label} timed out after ${Math.round(timeoutMs / 1000)}s. Please try again.`));
    }, timeoutMs);
    promise.then(
      val => {
        clearTimeout(timer);
        resolve(val);
      },
      err => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

function parseAiJson<T>(raw: string | undefined, fallbackMsg: string): T {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) {
    throw new Error(fallbackMsg);
  }
  const cleaned = trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new Error(fallbackMsg);
  }
}

function handleUpstreamError(res: Response, error: unknown, context: string) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[AI ${context}]`, message);
  if (message.startsWith('AI_TIMEOUT:')) {
    res.status(504).json({
      error: message.slice('AI_TIMEOUT:'.length),
    });
    return;
  }
  if (/API_KEY_INVALID|GEMINI_API_KEY is not configured|PERMISSION_DENIED/i.test(message)) {
    res.status(503).json({
      error: 'Gemini API key is missing or invalid. Check your key in Settings > Secrets.',
    });
    return;
  }
  if (/RESOURCE_EXHAUSTED|429/i.test(message)) {
    res.status(429).json({
      error: 'Gemini API rate limit or quota reached. Please try again shortly.',
    });
    return;
  }
  res.status(502).json({
    error: `AI request failed: ${message.slice(0, 220)}`,
  });
}

export const aiRouter = express.Router();

aiRouter.post('/edit', async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      prompt?: unknown;
      site?: Record<string, unknown>;
      activePageId?: unknown;
      selectedItems?: Array<{ id: string; label: string; kind: string; text?: string }>;
      pastPicks?: string[];
      autoApply?: boolean;
      targetScope?: {
        pageId?: string;
        pageName?: string;
        sectionId?: string;
        sectionLabel?: string;
        allowedElementIds?: string[];
      };
    };

    const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 1000) : '';
    if (!prompt) {
      res.status(400).json({ error: 'Prompt is required.' });
      return;
    }
    if (!body.site || typeof body.site !== 'object') {
      res.status(400).json({ error: 'Current site state is required.' });
      return;
    }

    const ai = getClient();
    const safeSite = sanitizeSiteForPrompt(body.site);
    const selected = Array.isArray(body.selectedItems) ? body.selectedItems.slice(0, 8) : [];
    const targetScope = body.targetScope && typeof body.targetScope === 'object' ? body.targetScope : undefined;
    const pastPicks = Array.isArray(body.pastPicks)
      ? body.pastPicks.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).slice(0, 10)
      : [];
    const autoApply = Boolean(body.autoApply);

    const systemInstruction = [
      'You are OurStudio AI, an expert website design and copywriting engine inside a visual site builder.',
      'Given the user prompt, the current site state JSON (including branding/palette/logo), pastPicks (the user’s previously chosen styles and A/B winners), the active page ID, targetScope, and any selected elements, return TWO genuinely distinct design/copy variants (variantA and variantB) that both fulfill the prompt.',
      autoApply
        ? 'AUTO-APPLY MODE: Make variantA your single strongest, most cohesive choice that strictly matches the Brand Kit (currentSite.branding, currentSite.accent, currentSite.palette, currentSite.logo) AND echoes the user’s pastPicks preferences. Make variantB a fresh, high-contrast alternative they can flip to in one click.'
        : 'Give the user a meaningful creative A/B choice while keeping variantA strongly aligned with currentSite.branding, currentSite.accent, and any pastPicks.',
      'CRITICAL A/B PARITY RULE: Both variantA and variantB MUST edit the EXACT SAME page and EXACT SAME target section specified in targetScope. NEVER let variantA modify one section while variantB modifies a different section. NEVER let one variant call addPage or removeSections when the other does not. Both variants must target the exact same data-el element IDs so the user sees a true apples-to-apples visual comparison.',
      'Supported sections: hero, journeys, about, pricing, testimonials, faq.',
      'You may add/remove optional sections (about, pricing, testimonials, faq), add a new linked page via addPage (only if targetScope does not lock a single section), edit hero title/subtitle/accent/compact, update pricingPlans (up to 3), testimonials (up to 3), faqItems (up to 5), textOverrides (by data-el ID), and styleOverrides (by data-el ID).',
      'Common data-el IDs: header, brand, header-cta, section-hero, hero-kicker, hero-title, hero-subtitle, hero-cta, section-journeys, journeys-label, journeys-title, journeys-all, journeys-grid, section-about, about-label, about-title, about-body, section-pricing, pricing-label, pricing-title, pricing-subtitle, pricing-grid, section-testimonials, testimonials-label, testimonials-title, testimonials-grid, section-faq, faq-label, faq-title, faq-list, footer, footer-brand, footer-tagline.',
      'If elements are selected or targetScope.allowedElementIds is provided, restrict ALL edits exclusively to those IDs while making variantA and variantB visually distinct (different contrast/surface tone, layout alignment, emphasis, or copy direction).',
      'Never set borderRadius on full-bleed sections (section-hero, section-about, section-journeys, section-pricing, section-testimonials, section-faq), header, or footer unless they also have visible outer margin/padding around them.',
      'Respect the site’s existing brand kit, palette, typography, and aesthetic unless asked to change it.',
      'Keep copy crisp, human, and realistic. Do not include markdown or HTML inside text fields.',
      'ASSUMPTION RULE: Return an empty clarifyingQuestions array in most edits. Only populate clarifyingQuestions when an edit forces a structural or content assumption that affects a dependency node (missing copy, fallback color/contrast, missing media, or ambiguous page/section target).',
      'Generate exactly 3 short, specific followUps tailored to the resulting page and what is still missing or would elevate it next (for example: adding Pricing, FAQ, Testimonials, a linked page, tightening copy, matching colors, or opening Brand Kit with action: "open-logo").',
      'Follow every schema constraint strictly.',
    ].join('\n');

    const userPayload = JSON.stringify({
      prompt,
      autoApply,
      activePageId: typeof body.activePageId === 'string' ? body.activePageId : 'home',
      targetScope,
      selectedElements: selected,
      pastPicks,
      currentSite: safeSite,
    });

    const interaction = await withAiTimeout(
      ai.interactions.create({
        model: MODEL,
        system_instruction: systemInstruction,
        input: userPayload,
        generation_config: { thinking_level: 'minimal' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: editResponseSchema,
        },
      }),
      45000,
      'AI edit',
    );

    const parsed = parseAiJson<Record<string, unknown>>(
      interaction.output_text,
      'Model returned an empty response for the edit request.',
    );

    res.json(parsed);
  } catch (error) {
    handleUpstreamError(res, error, 'edit');
  }
});

aiRouter.post('/next-steps', async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      site?: Record<string, unknown>;
      activePageId?: unknown;
      lastPrompt?: unknown;
    };

    if (!body.site || typeof body.site !== 'object') {
      res.status(400).json({ error: 'Site summary is required.' });
      return;
    }

    const ai = getClient();
    const safeSite = sanitizeSiteForPrompt(body.site);
    const lastPrompt = typeof body.lastPrompt === 'string' ? body.lastPrompt.slice(0, 400) : '';

    const systemInstruction = [
      'You suggest 3 to 4 crisp, high-value next-step action pills for a visual website builder.',
      'Look at which sections are currently on the active page (hero, journeys, about, pricing, testimonials, faq), which pages exist, the current brand/accent, and the last user prompt.',
      'Prioritize genuinely useful next actions the user has not done yet (e.g., adding Pricing, Testimonials, FAQ, Our story, creating a linked page like /pricing or /faq, refining hero copy, testing a contrasting palette, or designing a custom vector SVG logo in Brand Kit with action: "open-logo").',
      'Keep every pill label short (3-6 words, no trailing punctuation spam).',
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: systemInstruction,
      input: JSON.stringify({
        activePageId: typeof body.activePageId === 'string' ? body.activePageId : 'home',
        lastPrompt,
        currentSite: safeSite,
      }),
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: nextStepsResponseSchema,
      },
    });

    const parsed = parseAiJson<{ followUps?: Array<{ label: string; prompt: string; action?: 'open-logo' }> }>(
      interaction.output_text,
      'Model returned an empty response for next steps.',
    );

    res.json({ followUps: Array.isArray(parsed.followUps) ? parsed.followUps.slice(0, 4) : [] });
  } catch (error) {
    handleUpstreamError(res, error, 'next-steps');
  }
});

const IMAGE_MODEL = 'gemini-3.1-flash-lite-image';

const IMAGE_STYLE_PAIRS: Array<[string, string, string, string]> = [
  ['Editorial Daylight', 'crisp natural daylight, editorial magazine travel photography, balanced contrast, clean composition', 'Moody Twilight', 'blue-hour twilight atmosphere, dramatic cinematic shadows, soft glowing horizon, subtle film grain'],
  ['Golden Hour', 'warm golden hour sunlight, soft lens glow, rich amber and pine green palette, wide angle', 'Minimalist Nordic', 'overcast soft diffused light, quiet Scandinavian composition, desaturated cool slate and mist tones'],
  ['High-Contrast Film', 'medium format analog film photography, crisp textures, deep greens and crisp highlights', 'Aerial Wide View', 'sweeping elevated perspective, expansive landscape scale, atmospheric depth, crisp clarity'],
];

aiRouter.post('/images', async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      prompt?: unknown;
      aspectRatio?: unknown;
      batch?: unknown;
    };

    const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 500) : '';
    if (!prompt) {
      res.status(400).json({ error: 'Image prompt is required.' });
      return;
    }

    const allowedRatios = new Set(['16:9', '4:3', '1:1', '3:2', '3:4', '9:16']);
    const aspectRatio =
      typeof body.aspectRatio === 'string' && allowedRatios.has(body.aspectRatio)
        ? body.aspectRatio
        : '16:9';
    const batch = typeof body.batch === 'number' && Number.isFinite(body.batch) ? Math.max(0, Math.floor(body.batch)) : 0;
    const [titleA, styleA, titleB, styleB] = IMAGE_STYLE_PAIRS[batch % IMAGE_STYLE_PAIRS.length];

    const ai = getClient();

    const generateOne = async (title: string, direction: string) => {
      const fullPrompt = `${prompt}. Art direction: ${direction}. No text, no watermarks, no logos.`;
      const interaction = await ai.interactions.create({
        model: IMAGE_MODEL,
        input: fullPrompt,
        store: false,
        response_format: {
          type: 'image',
          aspect_ratio: aspectRatio as '16:9' | '4:3' | '1:1' | '3:2' | '3:4' | '9:16',
        },
      });
      const img = interaction.output_image;
      if (!img?.data) {
        throw new Error(`Image model returned no image output (status: ${interaction.status ?? 'unknown'}).`);
      }
      const mimeType = img.mime_type || 'image/png';
      return {
        title,
        prompt: direction,
        src: `data:${mimeType};base64,${img.data}`,
      };
    };

    const [a, b] = await Promise.all([
      generateOne(titleA, styleA),
      generateOne(titleB, styleB),
    ]);

    res.json({ a, b, aspectRatio, batch });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('[AI images]', message);
    if (/API_KEY_INVALID|GEMINI_API_KEY is not configured|PERMISSION_DENIED/i.test(message)) {
      res.status(503).json({
        error: 'AI image generation requires a valid billing-enabled Gemini API key in Settings > Secrets.',
      });
      return;
    }
    if (/RESOURCE_EXHAUSTED|429|billing|paid/i.test(message)) {
      res.status(429).json({
        error: 'AI image generation requires a paid/billing-enabled API key in Settings > Secrets, or quota was reached.',
      });
      return;
    }
    res.status(502).json({
      error: `Image generation failed: ${message.slice(0, 220)}`,
    });
  }
});

aiRouter.post('/media/image', async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      prompt?: unknown;
      aspectRatio?: unknown;
      style?: unknown;
    };

    const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 600) : '';
    if (!prompt) {
      res.status(400).json({ error: 'Image prompt is required.' });
      return;
    }

    const allowedRatios = new Set(['16:9', '4:3', '1:1', '3:2', '3:4', '9:16']);
    const aspectRatio =
      typeof body.aspectRatio === 'string' && allowedRatios.has(body.aspectRatio)
        ? body.aspectRatio
        : '16:9';
    const style = typeof body.style === 'string' ? body.style.trim().slice(0, 200) : '';
    const fullPrompt = style
      ? `${prompt}. Art direction: ${style}. No text, no watermarks, no logos.`
      : `${prompt}. Editorial photography, crisp composition, natural lighting. No text, no watermarks, no logos.`;

    const ai = getClient();
    const interaction = await ai.interactions.create({
      model: IMAGE_MODEL,
      input: fullPrompt,
      store: false,
      response_format: {
        type: 'image',
        aspect_ratio: aspectRatio as '16:9' | '4:3' | '1:1' | '3:2' | '3:4' | '9:16',
      },
    });
    const img = interaction.output_image;
    if (!img?.data) {
      throw new Error(`Image model returned no image output (status: ${interaction.status ?? 'unknown'}).`);
    }
    const mimeType = img.mime_type || 'image/png';
    res.json({ src: `data:${mimeType};base64,${img.data}`, aspectRatio });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('[AI media/image]', message);
    if (/API_KEY_INVALID|GEMINI_API_KEY is not configured|PERMISSION_DENIED/i.test(message)) {
      res.status(503).json({
        error: 'AI image generation requires a valid billing-enabled Gemini API key in Settings > Secrets.',
      });
      return;
    }
    if (/RESOURCE_EXHAUSTED|429|billing|paid/i.test(message)) {
      res.status(429).json({
        error: 'AI image generation requires a paid/billing-enabled API key in Settings > Secrets, or quota was reached.',
      });
      return;
    }
    res.status(502).json({
      error: `Image generation failed: ${message.slice(0, 220)}`,
    });
  }
});

aiRouter.post('/media/edit', async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      imageData?: unknown;
      mimeType?: unknown;
      prompt?: unknown;
      aspectRatio?: unknown;
    };

    const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 600) : '';
    const imageData = typeof body.imageData === 'string' ? body.imageData.trim() : '';
    if (!prompt || !imageData) {
      res.status(400).json({ error: 'Both the current image and an edit prompt are required.' });
      return;
    }

    const allowedMime = new Set(['image/png', 'image/jpeg', 'image/webp']);
    const rawMime = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : 'image/png';
    const mimeType = allowedMime.has(rawMime) ? rawMime : 'image/png';
    const base64Clean = imageData.includes(',') ? imageData.split(',')[1] ?? '' : imageData;
    if (!base64Clean) {
      res.status(400).json({ error: 'Invalid base64 image payload.' });
      return;
    }

    const allowedRatios = new Set(['16:9', '4:3', '1:1', '3:2', '3:4', '9:16']);
    const aspectRatio =
      typeof body.aspectRatio === 'string' && allowedRatios.has(body.aspectRatio)
        ? body.aspectRatio
        : undefined;

    const ai = getClient();
    const interaction = await ai.interactions.create({
      model: IMAGE_MODEL,
      input: [
        {
          type: 'image',
          data: base64Clean,
          mime_type: mimeType,
        },
        {
          type: 'text',
          text: `${prompt}. Preserve natural photographic realism with no text, no watermarks, no logos.`,
        },
      ],
      store: false,
      response_format: {
        type: 'image',
        ...(aspectRatio
          ? { aspect_ratio: aspectRatio as '16:9' | '4:3' | '1:1' | '3:2' | '3:4' | '9:16' }
          : {}),
      },
    });

    const img = interaction.output_image;
    if (!img?.data) {
      throw new Error(`Image edit model returned no image output (status: ${interaction.status ?? 'unknown'}).`);
    }
    const outMime = img.mime_type || 'image/png';
    res.json({ src: `data:${outMime};base64,${img.data}` });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('[AI media/edit]', message);
    if (/API_KEY_INVALID|GEMINI_API_KEY is not configured|PERMISSION_DENIED/i.test(message)) {
      res.status(503).json({
        error: 'AI image editing requires a valid billing-enabled Gemini API key in Settings > Secrets.',
      });
      return;
    }
    if (/RESOURCE_EXHAUSTED|429|billing|paid/i.test(message)) {
      res.status(429).json({
        error: 'AI image editing requires a paid/billing-enabled API key in Settings > Secrets, or quota was reached.',
      });
      return;
    }
    res.status(502).json({
      error: `Image edit failed: ${message.slice(0, 220)}`,
    });
  }
});

const leafFixResponseSchema = {
  type: 'object',
  properties: {
    explanation: { type: 'string', description: 'Short 1-sentence explanation of the leaf fix.' },
    patch: patchSchema,
  },
  required: ['explanation', 'patch'],
};

aiRouter.post('/fix-leaf', async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      site?: Record<string, unknown>;
      node?: {
        id?: string;
        label?: string;
        kind?: string;
        elementId?: string;
        pageId?: string;
      };
      issues?: Array<{ code?: string; severity?: string; message?: string }>;
    };

    if (!body.site || typeof body.site !== 'object' || !body.node || typeof body.node !== 'object') {
      res.status(400).json({ error: 'Site state and target dependency node are required.' });
      return;
    }

    const ai = getClient();
    const safeSite = sanitizeSiteForPrompt(body.site);
    const issues = Array.isArray(body.issues) ? body.issues.slice(0, 10) : [];

    const systemInstruction = [
      'You are OurStudio Compiler AI, fixing a single failing leaf inside a website builder dependency map.',
      'Return the smallest, cleanest patch that completely resolves every reported issue on this exact node without breaking unrelated sections.',
      'Respect the editorial palette: cream canvas #f3f3eb, deep pine #151a16, hero dark green #202e29, lime accent #e6f66a.',
      'Ensure strong readable WCAG contrast (>= 4.5:1) whenever adjusting colors or backgrounds.',
      'Restore clear, concise, realistic copy if a text leaf is empty or weak.',
      'Do not include markdown or HTML inside text fields.',
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: systemInstruction,
      input: JSON.stringify({
        targetNode: body.node,
        reportedIssues: issues,
        currentSite: safeSite,
      }),
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: leafFixResponseSchema,
      },
    });

    const parsed = parseAiJson<{ explanation?: string; patch?: Record<string, unknown> }>(
      interaction.output_text,
      'Model returned an empty response for leaf repair.',
    );

    if (!parsed.patch || typeof parsed.patch !== 'object') {
      throw new Error('Model returned an incomplete leaf repair patch.');
    }

    res.json({
      explanation: typeof parsed.explanation === 'string' && parsed.explanation.trim()
        ? parsed.explanation.trim().slice(0, 240)
        : 'Applied AI leaf fix.',
      patch: parsed.patch,
    });
  } catch (error) {
    handleUpstreamError(res, error, 'fix-leaf');
  }
});

const moduleTypeEnum = ['store', 'blog', 'booking', 'services', 'app-workspace', 'newsletter', 'pricing', 'faq'] as const;
const archetypeEnum = ['store', 'blog', 'law-firm', 'web-app', 'booking', 'portfolio', 'services'] as const;

const moduleBlueprintSchema = {
  type: 'object',
  properties: {
    type: { type: 'string', enum: [...moduleTypeEnum] },
    name: { type: 'string', description: 'Short top-level nav label (1-2 words, e.g. Store, Blog, Booking, Practice, App).' },
    slug: { type: 'string', description: 'Lowercase URL slug (e.g. store, blog, booking).' },
    heading: { type: 'string' },
    subtitle: { type: 'string' },
    items: {
      type: 'array',
      description: '3 realistic domain items (products for store, posts for blog, services for booking, practice areas for services, tasks for app-workspace, plans for pricing, questions for faq).',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          title: { type: 'string' },
          category: { type: 'string' },
          price: { type: 'string' },
          meta: { type: 'string', description: 'Duration, read time, author, lead, cadence, or status.' },
          summary: { type: 'string' },
          body: { type: 'string' },
          badge: { type: 'string' },
        },
        required: ['title', 'summary'],
      },
    },
    shippingNote: { type: 'string' },
    checkoutMode: { type: 'string', enum: ['cart', 'inquiry'] },
    currency: { type: 'string' },
    categories: { type: 'array', items: { type: 'string' } },
  },
  required: ['type', 'name', 'slug', 'heading', 'subtitle'],
};

const homepageVariantSchema = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Short label for option (2-3 words, e.g. Warm Editorial, Bold Contrast).' },
    summary: { type: 'string', description: 'Short description (5-9 words).' },
    swatch: { type: 'string', description: 'Hex accent color.' },
    heroKicker: { type: 'string' },
    heroTitle: { type: 'string' },
    heroSubtitle: { type: 'string' },
    heroCta: { type: 'string' },
    headerCta: { type: 'string' },
    footerTagline: { type: 'string' },
    bodyBg: { type: 'string', description: 'Hex background color for body.' },
    headerBg: { type: 'string', description: 'Hex background color for header/footer.' },
    heroBg: { type: 'string', description: 'Hex background color for hero.' },
    compact: { type: 'boolean' },
  },
  required: ['title', 'summary', 'swatch', 'heroKicker', 'heroTitle', 'heroSubtitle', 'heroCta'],
};

const planReviewSchema = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Short 3-6 word plan title.' },
    summary: { type: 'string', description: 'Clear 1-2 sentence overview of what will be built and why.' },
    scopeItems: {
      type: 'array',
      description: '3 to 5 concrete pages, modules, or features to build.',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          detail: { type: 'string' },
        },
        required: ['label', 'detail'],
      },
    },
    plannedSteps: {
      type: 'array',
      description: '3 to 5 concise execution steps that will appear in the live todo list once approved.',
      items: { type: 'string' },
    },
  },
  required: ['title', 'summary', 'scopeItems', 'plannedSteps'],
};

const planResponseSchema = {
  type: 'object',
  properties: {
    stage: { type: 'string', enum: ['clarify', 'plan-review', 'homepage-ab', 'add-module'] },
    reply: { type: 'string', description: 'Concise 1-2 sentence response in plain language.' },
    archetype: { type: 'string', enum: [...archetypeEnum] },
    brandName: { type: 'string' },
    questions: {
      type: 'array',
      description: 'When stage is clarify, 2 to 4 crisp follow-up questions with 2-4 short tappable options each.',
      items: clarifyingQuestionSchema,
    },
    planReview: planReviewSchema,
    variantA: homepageVariantSchema,
    variantB: homepageVariantSchema,
    module: moduleBlueprintSchema,
  },
  required: ['stage', 'reply'],
};

const expandGraphResponseSchema = {
  type: 'object',
  properties: {
    reply: { type: 'string', description: 'Concise summary of the built top-level pages and module graphs.' },
    modules: {
      type: 'array',
      description: '1 to 3 top-level app modules tailored to the chosen homepage direction and answered assumptions.',
      items: moduleBlueprintSchema,
    },
  },
  required: ['reply', 'modules'],
};

aiRouter.post('/plan', async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      phase?: 'auto' | 'review' | 'build';
      intent?: 'new-site' | 'add-module';
      prompt?: unknown;
      site?: Record<string, unknown>;
      targetModuleType?: string;
      answeredAssumptions?: Array<{ question?: string; answer?: string }>;
    };

    const phase = body.phase === 'review' ? 'review' : body.phase === 'build' ? 'build' : 'auto';
    const intent = body.intent === 'add-module' ? 'add-module' : 'new-site';
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 1000) : '';
    if (!prompt) {
      res.status(400).json({ error: 'Prompt is required.' });
      return;
    }

    const answers = Array.isArray(body.answeredAssumptions)
      ? body.answeredAssumptions
          .filter(a => a && typeof a.question === 'string' && typeof a.answer === 'string')
          .slice(0, 6)
      : [];

    const ai = getClient();
    const safeSite = body.site && typeof body.site === 'object' ? sanitizeSiteForPrompt(body.site) : {};

    const systemInstruction = [
      'You are OurStudio Architect, a strict assumption-first website & web-app compiler planner.',
      'PHASE "auto": If answeredAssumptions is empty AND ANY important architectural detail is unspecified (e.g., physical vs digital goods, checkout vs inquiry flow, brand name, blog categories, practice areas, auth/workspace scope, visual tone, or pricing model), return stage: "clarify" with 2 to 4 crisp questions and 2 to 4 short tappable options each. If every detail is already clear, return stage: "plan-review" with a readable planReview object.',
      'PHASE "review": The user has answered the questionnaire. DO NOT build variants or modules yet. Return stage: "plan-review" with a detailed, plain-language planReview object (title, summary, 3-5 scopeItems describing concrete pages/modules/features, and 3-5 plannedSteps that will become the live todo list once approved).',
      'PHASE "build": The user has approved the readable plan. When intent is "new-site", return stage: "homepage-ab" with brandName, archetype, and TWO genuinely distinct homepage directions (variantA and variantB) covering App Core + Home ONLY (no sub-pages yet). When intent is "add-module", return stage: "add-module" with a complete, domain-realistic `module` blueprint containing 3 realistic items.',
      'Never include markdown or HTML inside text fields. Ensure high WCAG contrast between bodyBg/headerBg/heroBg and text.',
      'Follow the JSON schema strictly.',
    ].join('\n');

    const interaction = await withAiTimeout(
      ai.interactions.create({
        model: MODEL,
        system_instruction: systemInstruction,
        input: JSON.stringify({
          phase,
          intent,
          prompt,
          targetModuleType: typeof body.targetModuleType === 'string' ? body.targetModuleType : undefined,
          answeredAssumptions: answers,
          currentSite: safeSite,
        }),
        generation_config: { thinking_level: 'minimal' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: planResponseSchema,
        },
      }),
      45000,
      'AI planner',
    );

    const parsed = parseAiJson<Record<string, unknown>>(
      interaction.output_text,
      'Model returned an empty planning response.',
    );

    res.json(parsed);
  } catch (error) {
    handleUpstreamError(res, error, 'plan');
  }
});

aiRouter.post('/expand-graph', async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      originalPrompt?: unknown;
      archetype?: unknown;
      brandName?: unknown;
      chosenLabel?: unknown;
      chosenAccent?: unknown;
      answeredAssumptions?: Array<{ question?: string; answer?: string }>;
    };

    const originalPrompt = typeof body.originalPrompt === 'string' ? body.originalPrompt.trim().slice(0, 1000) : '';
    if (!originalPrompt) {
      res.status(400).json({ error: 'originalPrompt is required.' });
      return;
    }

    const ai = getClient();
    const systemInstruction = [
      'You are OurStudio Architect expanding Phase B of a modular website dependency graph after the user selected their preferred homepage direction.',
      'Return 1 to 3 complete, self-contained top-level modules matching the user prompt, archetype, brand name, answered assumptions, and chosen homepage aesthetic.',
      'Choose module types strictly relevant to the site type (for example: store -> ["store", "faq"]; blog -> ["blog", "newsletter"]; law-firm -> ["services", "booking", "faq"]; web-app -> ["app-workspace", "pricing", "faq"]; booking -> ["booking", "services", "faq"]; portfolio -> ["services", "blog"]).',
      'Every module MUST include 3 realistic domain-specific items with real titles, descriptions, prices/metadata, and categories. Zero placeholder lorem ipsum.',
      'No markdown or HTML inside text fields.',
    ].join('\n');

    const interaction = await withAiTimeout(
      ai.interactions.create({
        model: MODEL,
        system_instruction: systemInstruction,
        input: JSON.stringify({
          originalPrompt,
          archetype: typeof body.archetype === 'string' ? body.archetype : 'services',
          brandName: typeof body.brandName === 'string' ? body.brandName : 'Studio',
          chosenHomepageDirection: typeof body.chosenLabel === 'string' ? body.chosenLabel : '',
          chosenAccent: typeof body.chosenAccent === 'string' ? body.chosenAccent : '#e6f66a',
          answeredAssumptions: Array.isArray(body.answeredAssumptions) ? body.answeredAssumptions.slice(0, 6) : [],
        }),
        generation_config: { thinking_level: 'minimal' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: expandGraphResponseSchema,
        },
      }),
      45000,
      'Graph expansion',
    );

    const parsed = parseAiJson<Record<string, unknown>>(
      interaction.output_text,
      'Model returned an empty graph expansion response.',
    );

    res.json(parsed);
  } catch (error) {
    handleUpstreamError(res, error, 'expand-graph');
  }
});

const ALLOWED_SVG_TAGS = new Set(['path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'ellipse']);
const ALLOWED_COLOR_ROLES = new Set(['accent', 'text', 'bg', 'none']);
const ALLOWED_LINECAPS = new Set(['round', 'butt', 'square']);
const ALLOWED_LINEJOINS = new Set(['round', 'miter', 'bevel']);
const ALLOWED_LAYOUTS = new Set(['inline', 'badge', 'minimal', 'underline']);

const logoSvgShapeSchema = {
  type: 'object',
  properties: {
    tag: { type: 'string', enum: ['path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'ellipse'] },
    d: { type: 'string', description: 'SVG path d attribute for path tag only, inside 0..28 viewBox.' },
    cx: { type: 'number' },
    cy: { type: 'number' },
    r: { type: 'number' },
    rx: { type: 'number' },
    ry: { type: 'number' },
    x: { type: 'number' },
    y: { type: 'number' },
    width: { type: 'number' },
    height: { type: 'number' },
    x1: { type: 'number' },
    y1: { type: 'number' },
    x2: { type: 'number' },
    y2: { type: 'number' },
    points: { type: 'string', description: 'Space-separated x,y pairs for polyline/polygon only.' },
    transform: { type: 'string', description: 'Optional rotate(deg cx cy) or translate(x y) only.' },
    fillRole: { type: 'string', enum: ['accent', 'text', 'bg', 'none'] },
    strokeRole: { type: 'string', enum: ['accent', 'text', 'bg', 'none'] },
    strokeWidth: { type: 'number' },
    strokeLinecap: { type: 'string', enum: ['round', 'butt', 'square'] },
    strokeLinejoin: { type: 'string', enum: ['round', 'miter', 'bevel'] },
    opacity: { type: 'number' },
  },
  required: ['tag', 'fillRole', 'strokeRole'],
};

const logoSvgResponseSchema = {
  type: 'object',
  properties: {
    concepts: {
      type: 'array',
      description: 'Exactly 2 distinct vector logo mark concepts designed on a 28x28 viewBox.',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Short concept name (2-3 words).' },
          subtitle: { type: 'string', description: 'Brief design note (4-7 words).' },
          layout: { type: 'string', enum: ['inline', 'badge', 'minimal', 'underline'] },
          shapes: {
            type: 'array',
            description: '2 to 8 clean geometric SVG primitive shapes within 0..28.',
            items: logoSvgShapeSchema,
          },
        },
        required: ['name', 'subtitle', 'layout', 'shapes'],
      },
    },
  },
  required: ['concepts'],
};

type RawSvgShape = Record<string, unknown>;

function sanitizeSvgShape(raw: unknown): RawSvgShape | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Record<string, unknown>;
  const tag = typeof s.tag === 'string' ? s.tag.toLowerCase() : '';
  if (!ALLOWED_SVG_TAGS.has(tag)) return null;

  const fillRole = typeof s.fillRole === 'string' && ALLOWED_COLOR_ROLES.has(s.fillRole) ? s.fillRole : 'none';
  const strokeRole = typeof s.strokeRole === 'string' && ALLOWED_COLOR_ROLES.has(s.strokeRole) ? s.strokeRole : 'none';
  if (fillRole === 'none' && strokeRole === 'none') return null;

  const out: RawSvgShape = { tag, fillRole, strokeRole };
  const clampNum = (v: unknown, min: number, max: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Number(Math.max(min, Math.min(max, v)).toFixed(2)) : undefined;

  if (tag === 'path') {
    if (typeof s.d !== 'string') return null;
    const d = s.d.trim().slice(0, 500);
    if (!d || !/^[MmZzLlHhVvCcSsQqTtAa0-9.,+\-\s]+$/.test(d)) return null;
    out.d = d;
  } else if (tag === 'circle') {
    const cx = clampNum(s.cx, -10, 38);
    const cy = clampNum(s.cy, -10, 38);
    const r = clampNum(s.r, 0.5, 20);
    if (cx === undefined || cy === undefined || r === undefined) return null;
    out.cx = cx;
    out.cy = cy;
    out.r = r;
  } else if (tag === 'ellipse') {
    const cx = clampNum(s.cx, -10, 38);
    const cy = clampNum(s.cy, -10, 38);
    const rx = clampNum(s.rx, 0.5, 20);
    const ry = clampNum(s.ry, 0.5, 20);
    if (cx === undefined || cy === undefined || rx === undefined || ry === undefined) return null;
    out.cx = cx;
    out.cy = cy;
    out.rx = rx;
    out.ry = ry;
  } else if (tag === 'rect') {
    const x = clampNum(s.x, -6, 30);
    const y = clampNum(s.y, -6, 30);
    const width = clampNum(s.width, 0.5, 28);
    const height = clampNum(s.height, 0.5, 28);
    if (x === undefined || y === undefined || width === undefined || height === undefined) return null;
    out.x = x;
    out.y = y;
    out.width = width;
    out.height = height;
    const rx = clampNum(s.rx, 0, 14);
    const ry = clampNum(s.ry, 0, 14);
    if (rx !== undefined) out.rx = rx;
    if (ry !== undefined) out.ry = ry;
  } else if (tag === 'line') {
    const x1 = clampNum(s.x1, -6, 34);
    const y1 = clampNum(s.y1, -6, 34);
    const x2 = clampNum(s.x2, -6, 34);
    const y2 = clampNum(s.y2, -6, 34);
    if (x1 === undefined || y1 === undefined || x2 === undefined || y2 === undefined) return null;
    out.x1 = x1;
    out.y1 = y1;
    out.x2 = x2;
    out.y2 = y2;
  } else if (tag === 'polyline' || tag === 'polygon') {
    if (typeof s.points !== 'string') return null;
    const pts = s.points.trim().slice(0, 300);
    if (!pts || !/^[0-9.,+\-\s]+$/.test(pts)) return null;
    out.points = pts;
  }

  if (typeof s.transform === 'string') {
    const tr = s.transform.trim();
    if (/^(?:(?:rotate|translate|scale)\([0-9.,+\-\s]+\)\s*)+$/.test(tr)) {
      out.transform = tr.slice(0, 80);
    }
  }

  const sw = clampNum(s.strokeWidth, 0.6, 4);
  if (sw !== undefined) out.strokeWidth = sw;
  if (typeof s.strokeLinecap === 'string' && ALLOWED_LINECAPS.has(s.strokeLinecap)) out.strokeLinecap = s.strokeLinecap;
  if (typeof s.strokeLinejoin === 'string' && ALLOWED_LINEJOINS.has(s.strokeLinejoin)) out.strokeLinejoin = s.strokeLinejoin;
  const opacity = clampNum(s.opacity, 0.15, 1);
  if (opacity !== undefined && opacity < 1) out.opacity = opacity;

  return out;
}

aiRouter.post('/logo-svg', async (req: Request, res: Response) => {
  const body = req.body as {
    prompt?: unknown;
    brandName?: unknown;
    style?: unknown;
  };

  const prompt = typeof body.prompt === 'string' ? body.prompt.trim().slice(0, 300) : '';
  const brandName = typeof body.brandName === 'string' ? body.brandName.trim().slice(0, 32) : 'NORTHLINE';
  const style = typeof body.style === 'string' && ['geometric', 'minimal', 'emblem', 'line'].includes(body.style)
    ? body.style
    : 'geometric';

  if (!prompt) {
    res.status(400).json({ error: 'Describe the logo mark you want to design.' });
    return;
  }

  try {
    const ai = getClient();
    const systemInstruction = [
      'You are an expert brand identity designer creating clean, minimal, scalable vector SVG logo marks.',
      'Design EXACTLY 2 genuinely distinct vector logo mark concepts on a square 28x28 viewBox (coordinates between 2 and 26 with crisp breathing room).',
      'Use ONLY simple geometric primitive shapes (path, circle, rect, line, polyline, polygon, ellipse). Use 2 to 7 shapes per concept so the mark reads sharply at 20px–28px in a site header.',
      'Do NOT include text letters inside paths unless strictly a simple geometric monogram requested by the prompt.',
      'Use fillRole/strokeRole values of "accent", "text", "bg", or "none" so colors recolor dynamically to the user palette.',
      'Style guide: geometric = bold balanced polygons/arcs; minimal = ultra-clean 2-3 shape negative-space mark; emblem = framed badge/circle/hex seal; line = uniform 1.8px-2px monoline strokes with fillRole="none".',
      'Keep concept names crisp (2-3 words) and subtitles short (4-7 words).',
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: systemInstruction,
      input: JSON.stringify({
        brandName,
        conceptPrompt: prompt,
        style,
      }),
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: logoSvgResponseSchema,
      },
    });

    const parsed = parseAiJson<{
      concepts?: Array<{
        name?: unknown;
        subtitle?: unknown;
        layout?: unknown;
        shapes?: unknown;
      }>;
    }>(interaction.output_text, 'Model returned an empty SVG logo response.');

    const cleanConcepts = (Array.isArray(parsed.concepts) ? parsed.concepts : [])
      .slice(0, 2)
      .map((c, idx) => {
        const shapes = (Array.isArray(c?.shapes) ? c.shapes : [])
          .map(sanitizeSvgShape)
          .filter((item): item is RawSvgShape => item !== null)
          .slice(0, 10);
        if (shapes.length === 0) return null;
        const layout = typeof c?.layout === 'string' && ALLOWED_LAYOUTS.has(c.layout) ? c.layout : 'inline';
        return {
          name: typeof c?.name === 'string' && c.name.trim() ? c.name.trim().slice(0, 32) : `Concept ${idx + 1}`,
          subtitle: typeof c?.subtitle === 'string' && c.subtitle.trim() ? c.subtitle.trim().slice(0, 64) : 'Custom vector logo mark',
          layout,
          shapes,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    if (cleanConcepts.length === 0) {
      throw new Error('No valid SVG shapes generated.');
    }

    res.json({ concepts: cleanConcepts.slice(0, 2) });
  } catch (error) {
    handleUpstreamError(res, error, 'logo-svg');
  }
});
