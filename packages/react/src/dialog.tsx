import { InternalButton as Button } from './button'
import { styled, type Part } from './appearance'
import { InlineAction } from './inline-action'
import { useMessages } from './locale'
import {
  useLayoutEffect,
  useState,
  createContext,
  useContext,
  useRef,
  type ReactNode,
  type ComponentProps,
} from 'react'
import { useDialog, type DialogState } from '@crackrammer/prism-design-headless'
import css from './ui.module.css'
type Slot = { children?: ReactNode }
const Context = createContext<ReturnType<typeof useDialog> | null>(null)
function useScope() {
  const c = useContext(Context)
  if (!c) throw Error('Missing Dialog.Root')
  return c
}
function Root({ children, ...p }: DialogState & Slot) {
  return <Context.Provider value={useDialog(p)}>{children}</Context.Provider>
}
function Content({
  skin,
  children,
  placement = 'center',
  ...rest
}: Part & Slot & ComponentProps<'dialog'> & { placement?: 'center' | 'left' | 'right' | 'bottom' }) {
  const c = useScope()
  return (
    <dialog
      {...rest}
      {...skin}
      {...c.dialogProps}
      onSubmit={(event) => {
        rest.onSubmit?.(event)
        c.dialogProps.onSubmit(event)
      }}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return
        rest.onCancel?.(event)
        if (!event.defaultPrevented) c.dialogProps.onCancel(event)
      }}
      onClose={(event) => {
        if (event.target !== event.currentTarget) return
        c.dialogProps.onClose(event)
        if (!event.currentTarget.open) rest.onClose?.(event)
      }}
      className={css.dialog + ' ' + (rest.className ?? '')}
      data-placement={placement}
      aria-labelledby={rest['aria-labelledby'] ?? (rest['aria-label'] ? undefined : c.id + '-title')}
      onClick={(e) => {
        rest.onClick?.(e)
        if (
          e.defaultPrevented ||
          e.currentTarget !== e.target ||
          (e.detail === 0 && !e.clientX && !e.clientY)
        )
          return
        const r = e.currentTarget.getBoundingClientRect()
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
          c.change(false, 'outside')
      }}
    >
      {children}
    </dialog>
  )
}
function Title({ children }: Slot) {
  return <h2 id={useScope().id + '-title'}>{children}</h2>
}
function Trigger({ children }: Slot) {
  const c = useScope()
  return (
    <button
      type="button"
      className={css.button}
      aria-haspopup="dialog"
      aria-controls={c.id}
      onClick={() => c.change(true, 'trigger')}
    >
      {children}
    </button>
  )
}
function Close({ children }: Slot) {
  const c = useScope()
  return (
    <button type="button" className={css.button} onClick={() => c.change(false, 'action')}>
      {children}
    </button>
  )
}
export type BaseDialogProps = DialogState &
  Slot & {
    title: ReactNode
    description?: ReactNode
    footer?: ReactNode
    placement?: 'center' | 'left' | 'right' | 'bottom'
    closeLabel?: string
    swipeToClose?: boolean
    swipeThreshold?: number
    swipeIgnore?: string
    className?: string
    style?: ComponentProps<'dialog'>['style']
  }
function Quick({
  skin,
  children,
  title,
  description,
  footer,
  placement,
  closeLabel,
  className,
  style,
  swipeToClose = false,
  swipeThreshold = 64,
  swipeIgnore = 'input,textarea,select,button,[contenteditable],[data-pd-no-swipe]',
  ...p
}: BaseDialogProps & Part) {
  const c = useDialog(p)
  const t = useMessages()
  const gesture = useRef<{ x: number; y: number; id: number } | null>(null)
  return (
    <Context.Provider value={c}>
      <Content
        skin={skin}
        placement={placement}
        className={className}
        style={style}
        onTouchStart={(e) => {
          gesture.current = null
          if (
            !swipeToClose ||
            !placement ||
            placement === 'center' ||
            e.touches.length !== 1 ||
            (e.target as Element).closest(swipeIgnore)
          )
            return
          const a = e.touches[0]
          gesture.current = { x: a.clientX, y: a.clientY, id: a.identifier }
        }}
        onTouchMove={(e) => {
          const start = gesture.current
          if (!start) return
          const a = e.touches[0],
            dx = Math.abs(a.clientX - start.x),
            dy = Math.abs(a.clientY - start.y)
          if (
            e.touches.length !== 1 ||
            (placement === 'bottom' ? dx > 12 && dx > dy : dy > 12 && dy > dx)
          )
            gesture.current = null
        }}
        onTouchCancel={() => {
          gesture.current = null
        }}
        onTouchEnd={(e) => {
          const start = gesture.current
          gesture.current = null
          const a = e.changedTouches[0]
          if (!start || !a || start.id !== a.identifier || e.defaultPrevented) return
          const dx = a.clientX - start.x,
            dy = a.clientY - start.y
          const distance = placement === 'bottom' ? dy : placement === 'left' ? -dx : dx
          if (distance >= swipeThreshold && distance > 1.5 * Math.abs(placement === 'bottom' ? dx : dy))
            c.change(false, 'swipe')
        }}
        aria-describedby={description ? c.id + '-description' : undefined}
      >
        <header>
          <Title>{title}</Title>
          <InlineAction
            label={closeLabel ?? t.close}
            icon="close"
            onClick={() => c.change(false, 'action')}
          />
        </header>
        {description && <p id={c.id + '-description'}>{description}</p>}
        <section data-slot="dialog-body">{children}</section>
        {footer && <footer>{footer}</footer>}
      </Content>
    </Context.Provider>
  )
}
export const InternalDialog = Object.assign(Quick, { Close })
export type DialogProps = BaseDialogProps & import('./appearance').Appearance<'Dialog'>
function Confirm({
  skin,
  onConfirm,
  confirmLabel,
  cancelLabel,
  danger,
  busy,
  onConfirmError,
  beforeClose,
  ...p
}: BaseDialogProps & {
  onConfirm: () => unknown
  confirmLabel?: ReactNode
  cancelLabel?: ReactNode
  danger?: boolean
  busy?: boolean
  onConfirmError?: (error: unknown) => void
} & Part) {
  const t = useMessages()
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  const locked = useRef(false)
  const session = useRef(0)
  useLayoutEffect(() => {
    locked.current = false
    setFailed(false)
    setPending(false)
    return () => {
      session.current++
    }
  }, [p.open])
  const loading = pending || busy
  async function submit() {
    if (locked.current || busy) return
    const ticket = session.current
    locked.current = true
    setFailed(false)
    setPending(true)
    try {
      await onConfirm()
    } catch (error) {
      if (ticket !== session.current) return
      setFailed(true)
      onConfirmError?.(error)
    } finally {
      if (ticket === session.current) {
        locked.current = false
        setPending(false)
      }
    }
  }
  return (
    <Quick
      skin={skin}
      {...p}
      onOpenChange={(next, info) => {
        if (p.open === undefined && !next) setFailed(false)
        p.onOpenChange?.(next, info)
      }}
      beforeClose={(reason) => (locked.current || busy ? false : (beforeClose?.(reason) ?? true))}
      footer={
        <>
          {failed && <span role="alert">{t.retry}</span>}
          <Close>{cancelLabel ?? t.cancel}</Close>
          <Button preset={danger ? 'danger' : 'primary'} loading={loading} onClick={submit}>
            {confirmLabel ?? t.confirm}
          </Button>
        </>
      }
    />
  )
}
export const Dialog = Object.assign(styled('Dialog', Quick), {
  Confirm: styled('Dialog', Confirm),
  Root,
  Trigger,
  Content: styled('Dialog', Content),
  Title,
  Close,
  Header: ({ children }: Slot) => <header>{children}</header>,
  Description: ({ children }: Slot) => <p>{children}</p>,
  Body: ({ children }: Slot) => <section data-slot="dialog-body">{children}</section>,
  Footer: ({ children }: Slot) => <footer>{children}</footer>,
})
