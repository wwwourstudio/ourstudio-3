import { questionsFor, type Category, type Field } from './plannerContract'

type Question = { question: string; options: string[] }
type Kind = Field | 'category'
const fields = ['identity','offer','contact','brand'] as const
const categories: Category[] = ['clinic','service','catalog']
function kindFor(question: string): Kind | undefined {
  if (questionsFor('unspecified')[0].question === question) return 'category'
  for (const category of categories) {
    for (const field of fields) {
      if (questionsFor(category, [field])[0].question === question) return field
    }
  }
}
const labels: Record<'identity'|'offer'|'contact',RegExp> = {
  identity: /^(?:public (?:business|practice) name|business name|practice name|clinic name|store name):\s*(.+)$/i,
  offer: /^(?:public services|public products|services|products):\s*(.+)$/i,
  contact: /^(?:public contact(?: method)?|public email|public phone|public contact url):\s*(.+)$/i,
}
const unresolved = /^(?:skipped|skip|unknown|not sure|i don.t know|i do not know|tbd|n\/a|none|you decide(?: the creative direction)?)$/i
export function requiredAnswerError(item: Question, answer: string, required: boolean): string | undefined {
  const value = answer.trim()
  const kind = kindFor(item.question)
  if (!value) return 'Enter your answer.'
  if (kind === 'category' || kind === 'brand') {
    if (!item.options.includes(value)) return 'Choose one of the supported options or enter its exact wording.'
  } else if (required && unresolved.test(value)) {
    return 'Enter the actual required value; an unknown answer cannot complete this question.'
  }
  if (required && value.length > (kind === 'identity' ? 140 : kind ? 256 : 1000)) {
    return 'This answer is too long. Enter a shorter exact value.'
  }
}
/** UI suggestions only. Never infer a fact from an industry, project title or unlabeled prose. */
export function questionnaireSuggestions(item: Question, originalBrief?: string) {
  const kind = kindFor(item.question)
  // The exact typed contract determines its own available choices; existing supplied
  // options are not rewritten. A stored factual prompt never gains an inferred option.
  if (kind === 'identity' || kind === 'offer' || kind === 'contact') {
    const matches = [...new Set((originalBrief ?? '').split(/[;\n]/).map(line => line.trim())
      .map(line => labels[kind].exec(line)?.[1]?.trim())
      .filter((v): v is string => !!v && !requiredAnswerError(item, v, true)))]
    return {
      options: matches.length === 1 ? [{ value: matches[0], source: 'From your brief' }] : [],
      hint: matches.length === 1 ? 'Confirm the detail from your brief, or enter the exact value below.' :
        'No confirmed value is available. Enter the exact public detail below.',
    }
  }
  return {
    options: [...new Set(item.options)].filter(value => !!value.trim()).map(value => ({ value, source: undefined })),
    hint: item.options.length ? undefined : 'No qualified suggestion is available. Enter the exact value below.',
  }
}
