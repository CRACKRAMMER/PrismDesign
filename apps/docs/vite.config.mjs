import { fileURLToPath } from 'node:url'
const page = (name) => fileURLToPath(new URL(name, import.meta.url))
export default ({ mode }) => ({
  build: {
    license: mode === 'website' ? { fileName: 'licenses.txt' } : false,
    rollupOptions: {
      // Keep the React runtime cached across edits to the catalog and examples.
      output: mode === 'website' ? { manualChunks: { react: ['react', 'react-dom/client'] } } : {},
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
