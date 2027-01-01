export function isHexColor(value: string | undefined): value is string {
  return Boolean(value && /^#[\da-f]{3}(?:[\da-f]{3})?$/i.test(value.trim()))
}
