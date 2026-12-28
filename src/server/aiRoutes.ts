import { GoogleGenAI } from '@google/genai';
import express, { type Request, type Response } from 'express';

const MODEL = 'gemini-helium';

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
  return {
    title: site.title,
    subtitle: site.subtitle,
    accent: site.accent,
    compact: site.compact,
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
  };
}

function parseAiJson<T>(raw: string | undefined, fallbackMsg: string): T {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) {
    throw new Error(fallbackMsg);
  }
  const cleaned = trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  return JSON.parse(cleaned) as T;
}

function handleUpstreamError(res: Response, error: unknown, context: string) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[AI ${context}]`, message);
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

    const systemInstruction = [
      'You are OurStudio AI, an expert website design and copywriting engine inside a visual site builder.',
      'Given the user prompt, the current site state JSON, the active page ID, and any selected elements, return TWO genuinely distinct design/copy variants (variantA and variantB) that both fulfill the prompt while giving the user a meaningful creative A/B choice.',
      'Supported sections: hero, journeys, about, pricing, testimonials, faq.',
      'You may add/remove optional sections (about, pricing, testimonials, faq), add a new linked page via addPage, edit hero title/subtitle/accent/compact, update pricingPlans (up to 3), testimonials (up to 3), faqItems (up to 5), textOverrides (by data-el ID), and styleOverrides (by data-el ID).',
      'Common data-el IDs: header, brand, header-cta, section-hero, hero-kicker, hero-title, hero-subtitle, hero-cta, section-journeys, journeys-label, journeys-title, journeys-all, journeys-grid, section-about, about-label, about-title, about-body, section-pricing, pricing-label, pricing-title, pricing-subtitle, pricing-grid, section-testimonials, testimonials-label, testimonials-title, testimonials-grid, section-faq, faq-label, faq-title, faq-list, footer, footer-brand, footer-tagline.',
      'If elements are selected, focus your edits on those selected IDs while still keeping variantA and variantB distinct.',
      'Respect the existing editorial aesthetic unless asked to change it: cream canvas #f3f3eb, deep pine #151a16, sage cards #e5e9da, bold accent colors like #e6f66a, #dbc5ff, #7dd3fc, #ffb9d4, #fdba74, #86efac.',
      'Keep copy crisp, human, and realistic. Do not include markdown or HTML inside text fields.',
      'ASSUMPTION RULE: Return an empty clarifyingQuestions array in most edits. Only populate clarifyingQuestions when an edit forces a structural or content assumption that affects a dependency node (missing copy, fallback color/contrast, missing media, or ambiguous page/section target).',
      'Generate exactly 3 short, specific followUps tailored to the resulting page and what is still missing or would elevate it next (for example: adding Pricing, FAQ, Testimonials, a linked page, tightening copy, matching colors, or opening Logo Studio with action: "open-logo").',
      'Follow every schema constraint strictly.',
    ].join('\n');

    const userPayload = JSON.stringify({
      prompt,
      activePageId: typeof body.activePageId === 'string' ? body.activePageId : 'home',
      selectedElements: selected,
      currentSite: safeSite,
    });

    const interaction = await ai.interactions.create({
      model: MODEL,
      system_instruction: systemInstruction,
      input: userPayload,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: editResponseSchema,
      },
    });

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
      'Prioritize genuinely useful next actions the user has not done yet (e.g., adding Pricing, Testimonials, FAQ, Our story, creating a linked page like /pricing or /faq, refining hero copy, testing a contrasting palette, or designing a custom logo with action: "open-logo").',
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
          aspect_ratio: aspectRatio as '16:9' | '4:3' | '1:1',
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


