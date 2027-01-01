export type FontCategory = 'sans' | 'serif' | 'display' | 'mono' | 'script'

export type GoogleFontEntry = {
  family: string
  category: FontCategory
  weights?: string
  italic?: boolean
}
