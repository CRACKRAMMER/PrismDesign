import { createRoot } from 'react-dom/client'
import '@crackrammer/prism-design-react/styles.css'
import { presets } from './presets'
import { mixed } from './studio'
import { Atlas } from './atlas'

const index = Number(new URLSearchParams(location.search).get('atlas'))
createRoot(document.getElementById('root')!).render(
  <Atlas config={[...Object.values(presets), mixed][index]} />,
)
