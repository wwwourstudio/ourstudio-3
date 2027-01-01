import type {User} from 'firebase/auth'

export function getProviderName(user: User | null): string {
  const providerId = user?.providerData[0]?.providerId
  if (providerId === 'github.com') return 'GitHub'
  if (providerId === 'password') return 'Email'
  if (providerId === 'google.com') return 'Google'
  return 'Account'
}

export function dialogTabStops(dialog: HTMLElement): HTMLElement[] {
  return Array.from(dialog.querySelectorAll<HTMLElement>(
    'button, input, textarea, select, a[href], [tabindex], [contenteditable="true"]',
  )).filter(el =>
    el.tabIndex >= 0 && !el.matches(':disabled') &&
    !el.closest('[hidden], [inert], [aria-hidden="true"]') &&
    el.getClientRects().length > 0 && window.getComputedStyle(el).visibility === 'visible',
  )
}

export function focusDialog(dialog: HTMLElement) {
  const focusable = dialogTabStops(dialog)
  const preferred = focusable.find(el => el.id === 'auth-email' || el.id === 'acct-display-name')
  const target = preferred ?? focusable[0] ?? dialog
  target.focus()
}

export function computePasswordStrength(password: string): { score: number; label: string } {
  if (!password) return { score: 0, label: '' }
  let score = 0
  if (password.length >= 6) score += 1
  if (password.length >= 10) score += 1
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1
  if (/\d/.test(password) || /[^A-Za-z0-9]/.test(password)) score += 1
  const label = score <= 1 ? 'Weak' : score === 2 ? 'Fair' : score === 3 ? 'Good' : 'Strong'
  return { score, label }
}
