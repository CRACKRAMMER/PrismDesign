import type { ComponentProps } from 'react'
import css from './ui.module.css'
const icons = {
  close: 'M6 6l12 12M18 6 6 18',
  eye: 'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  eyeOff: 'M3 3l18 18M9 5.8Q16 4 22 12l-3 3.5M5 8.5 2 12Q9 22 16 17M10 10a3 3 0 0 0 4 4',
  time: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  color: 'M14 6l3-3a2.8 2.8 0 0 1 4 4l-3 3m-6-6 8 8m-6-6L4 16v2l-2 4 4-2h2l10-10',
  date: 'M4 5h16v15H4zM4 10h16M8 3v4M16 3v4',
}
export function ActionIcon({ icon }: { icon: keyof typeof icons }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={icons[icon]} />
    </svg>
  )
}
export function InlineAction({
  icon,
  label,
  ...props
}: ComponentProps<'button'> & { icon: keyof typeof icons; label: string }) {
  return (
    <button
      type="button"
      {...props}
      className={css.inlineAction}
      data-slot="inline-action"
      aria-label={label}
      title={label}
    >
      <ActionIcon icon={icon} />
    </button>
  )
}
