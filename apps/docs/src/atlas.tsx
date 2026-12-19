import { useEffect } from 'react'
import * as P from '@crackrammer/prism-design-react'
import { Demo } from './demo'

// Each open overlay needs its own top layer and focus scope.
const overlays = ['CommandPalette', 'Dialog', 'Popover', 'Dropdown', 'Tooltip']
const remaining = Object.keys(P.fields).filter(
  (name) => !['Button', 'Checkbox', 'Input', 'Card', 'Select'].includes(name),
)
function Overlay({ name }: { name: string }) {
  useEffect(() => {
    const part = document.querySelector<HTMLElement>('[tabindex="0"],button')!
    if (name === 'Tooltip') part.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
    else part.click()
  }, [name])
  return <Demo name={name} preview overrides={{}} />
}
export function Atlas({ config }: { config: P.PrismConfig }) {
  const query = new URLSearchParams(location.search)
  const part = query.get('part')
  return (
    <P.PrismProvider config={config} motion="reduced">
      <style>{`
 html{overflow-anchor:none}body{margin:0}h2{margin:0}*{box-sizing:border-box}
 [data-pd-root]{background:var(--pd-canvas);min-height:100vh;line-height:1.5}
 [data-atlas]{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));padding:10px;gap:10px}
 [data-case]{background:var(--pd-surface);padding:12px;min-width:0;border-radius:8px}
 [data-case]>strong{display:block;margin-bottom:8px;font:600 12px/18px system-ui;color:var(--pd-muted)}
 /* Keep centered dialogs in an even, whole-pixel frame on fractional grid tracks. */
 iframe{display:block;width:100%;width:round(down,100%,2px);border:none;height:320px}
 *,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}
 `}</style>
      {part ? (
        <div style={{ padding: 16 }}>
          <Overlay name={part} />
        </div>
      ) : (
        <div data-atlas="">
          {remaining.map((name) => (
            <section key={name} data-case={name}>
              <strong>{name}</strong>
              {overlays.includes(name) ? (
                <iframe title={name} src={'?atlas=' + query.get('atlas') + '&part=' + name} />
              ) : (
                <Demo
                  name={name}
                  preview
                  overrides={name === 'InfiniteScroll' ? { hasMore: false } : {}}
                />
              )}
            </section>
          ))}
        </div>
      )}
    </P.PrismProvider>
  )
}
