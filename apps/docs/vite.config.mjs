import { fileURLToPath } from 'node:url'
const page = (name) => fileURLToPath(new URL(name, import.meta.url))
export default ({ mode }) => ({
  build: {
    license: mode === 'website' ? { fileName: 'licenses.txt' } : false,
    rollupOptions: {
      input:
        mode === 'website'
          ? { docs: page('index.html') }
          : {
              docs: page('index.html'),
              atlas: page('atlas.html'),
              integration: page('integration.html'),
            },
    },
  },
})
