import { readdirSync, readFileSync } from 'node:fs'
const groups = JSON.parse(readFileSync('release-groups.json'))
const packages = new Set(
  readdirSync('packages')
    .map((id) => 'packages/' + id)
    .concat(readdirSync('templates').map((id) => 'templates/' + id)),
)
for (const [name, members] of Object.entries(groups)) {
  const versions = new Set()
  for (const member of members) {
    const path = (name === 'templates' ? 'templates/' : 'packages/') + member
    if (!packages.delete(path)) throw Error('Duplicate or unknown release member: ' + path)
    const manifest = JSON.parse(readFileSync(path + '/package.json'))
    versions.add(manifest.version)
  }
  if (versions.size !== 1) throw Error('Version mismatch in ' + name)
}
if (packages.size) throw Error('Ungrouped: ' + Array.from(packages).join(', '))
