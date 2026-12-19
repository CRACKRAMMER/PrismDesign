const shapes = {
  play: 'M7 4v16l13-8Z',
  pause: 'M7 5v14M17 5v14',
  stop: 'M5 5h14v14H5Z',
  next: 'M5 5v14l11-7ZM19 5v14',
  previous: 'M19 5v14L8 12ZM5 5v14',
  replay: 'M3 10a9 9 0 1 1 2 8M3 4v6h6',
  sound: 'M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8M19 5q7 7 0 14',
  mute: 'M3 9h4l5-4v14l-5-4H3ZM16 10l5 5m0-5-5 5',
  expand: 'M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5',
  shrink: 'M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5',
  pip: 'M20 9V5H3v14h6m3-7h9v8h-9Z',
  music: 'M9 17V6l11-3v12M9 17a3 3 0 1 1-3-3h3m11 1a3 3 0 1 1-3-3h3',
  captions: 'M3 5h18v14H3ZM10 10a2.5 2.5 0 1 0 0 4m7-4a2.5 2.5 0 1 0 0 4',
  back: 'M4 10a8 8 0 1 1 1 7M4 5v5h5',
  forward: 'M20 10a8 8 0 1 0-1 7m1-12v5h-5',
}
export type IconName = keyof typeof shapes
export function Icon({ name }: { name: IconName }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill={name === 'play' || name === 'stop' ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={name === 'pause' ? 4 : 1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={shapes[name]} />
    </svg>
  )
}
