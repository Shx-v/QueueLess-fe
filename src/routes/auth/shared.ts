export const inputClass =
  'mt-1 block h-10 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-brand-600 focus:outline-none'

/** Only same-app paths, so ?next= can't send someone to another site */
export function safeNext(next: string | null) {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/'
}
