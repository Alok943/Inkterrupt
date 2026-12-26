import type {KeyboardEvent} from 'react'

export type VisualItem = {
  id: string | null
  label: string
}

export function extractItems(labels: unknown, ids: unknown): VisualItem[] {
  if (!Array.isArray(labels)) return []
  const idList = Array.isArray(ids) ? ids : []
  const items: VisualItem[] = []
  for (let i = 0; i < labels.length; i++) {
    const raw = labels[i]
    if (typeof raw !== 'string') continue
    const label = raw.trim()
    if (!label) continue
    const rawId = idList[i]
    const id = typeof rawId === 'string' && rawId.trim().length > 0 ? rawId : null
    items.push({id, label})
  }
  return items
}

export function moveFocusByArrow(e: KeyboardEvent<HTMLElement>, orientation: 'horizontal' | 'vertical'){
  const prevKeys = orientation === 'horizontal' ? ['ArrowLeft', 'ArrowUp'] : ['ArrowUp', 'ArrowLeft']
  const nextKeys = orientation === 'horizontal' ? ['ArrowRight', 'ArrowDown'] : ['ArrowDown', 'ArrowRight']
  let delta = 0
  if (prevKeys.includes(e.key)) delta = -1
  else if (nextKeys.includes(e.key)) delta = 1
  else if (e.key !== 'Home' && e.key !== 'End') return

  const container = e.currentTarget.closest('[data-bv-group]')
  if (!container) return
  const buttons = Array.from(container.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'))
  if (buttons.length < 2) return

  const index = buttons.indexOf(e.currentTarget as HTMLButtonElement)
  if (index < 0) return

  e.preventDefault()
  const nextIndex = e.key === 'Home'
    ? 0
    : e.key === 'End'
    ? buttons.length - 1
    : (index + delta + buttons.length) % buttons.length
  buttons[nextIndex]?.focus()
}
