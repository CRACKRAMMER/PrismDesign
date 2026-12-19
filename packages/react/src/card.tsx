import type { ComponentProps } from 'react'
import { useAppearance, type Appearance } from './appearance'
import { InlineAction } from './inline-action'
import { useMessages } from './locale'
import s from './ui.module.css'
type Div = ComponentProps<'div'>
export type CardProps = Div & Appearance<'Card'> & { onDismiss?: () => void }
export function InternalCard({ className, ...p }: Div) {
  return <div {...p} className={[s.panel, className].filter(Boolean).join(' ')} />
}
export function Card(p: CardProps) {
  const { onDismiss, children, ...props } = p
  const t = useMessages()
  const { attrs, rest } = useAppearance('Card', props)
  return (
    <InternalCard {...rest} {...attrs} data-slot="card">
      {onDismiss && (
        <InlineAction
          label={t.close}
          icon="close"
          style={{ float: 'inline-end' }}
          onClick={(event) => {
            event.stopPropagation()
            onDismiss()
          }}
        />
      )}
      {children}
    </InternalCard>
  )
}
