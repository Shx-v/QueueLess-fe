// Small hand-rolled primitives. When shadcn/ui is added these get swapped for
// its Button, Card, Badge etc.; the call sites stay roughly the same.

import clsx from 'clsx'
import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react'
import type { TokenState } from '../api/types'

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost'

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <button
      className={clsx(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600',
        'disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' && 'h-8 px-3 text-sm',
        size === 'md' && 'h-10 px-4 text-sm',
        size === 'lg' && 'h-12 px-6 text-base',
        variant === 'primary' && 'bg-brand-600 text-white hover:bg-brand-700',
        variant === 'secondary' && 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50',
        variant === 'danger' && 'border border-red-200 bg-white text-red-700 hover:bg-red-50',
        variant === 'ghost' && 'text-slate-600 hover:bg-slate-100',
        className,
      )}
      {...props}
    />
  )
}

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={clsx('rounded-xl border border-slate-200 bg-white shadow-sm', className)} {...props} />
}

export function Badge({ tone = 'slate', children }: { tone?: 'slate' | 'brand' | 'amber' | 'green' | 'red'; children: ReactNode }) {
  return (
    <span
      className={clsx(
        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
        tone === 'slate' && 'bg-slate-100 text-slate-700',
        tone === 'brand' && 'bg-brand-50 text-brand-700',
        tone === 'amber' && 'bg-amber-50 text-amber-800',
        tone === 'green' && 'bg-green-50 text-green-700',
        tone === 'red' && 'bg-red-50 text-red-700',
      )}
    >
      {children}
    </span>
  )
}

const STATE_LABEL: Record<TokenState, { label: string; tone: 'slate' | 'brand' | 'amber' | 'green' | 'red' }> = {
  WAITING_REMOTE: { label: 'Not checked in', tone: 'slate' },
  WAITING: { label: 'Waiting', tone: 'slate' },
  CALLED: { label: 'Called', tone: 'amber' },
  SERVING: { label: 'Being served', tone: 'brand' },
  COMPLETED: { label: 'Done', tone: 'green' },
  TRANSFERRED: { label: 'Moved to next step', tone: 'green' },
  DROPPED: { label: 'Dropped', tone: 'red' },
  CANCELLED: { label: 'Cancelled', tone: 'red' },
  EXPIRED: { label: 'Expired', tone: 'red' },
}

export function StateBadge({ state }: { state: TokenState }) {
  const s = STATE_LABEL[state]
  return <Badge tone={s.tone}>{s.label}</Badge>
}

export function Spinner() {
  return <div className="size-5 animate-spin rounded-full border-2 border-slate-300 border-t-brand-600" />
}

export function PageState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      {body && <p className="mt-2 text-sm text-slate-600">{body}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  )
}

export function Loading() {
  return (
    <div className="flex justify-center py-16">
      <Spinner />
    </div>
  )
}
