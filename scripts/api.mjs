import { fields } from '../packages/tokens/dist/index.js'
import ts from 'typescript'
import { readFileSync, writeFileSync } from 'node:fs'
const entry = 'packages/react/src/index.ts'
const program = ts.createProgram([entry], {
  strict: true,
  target: ts.ScriptTarget.ES2022,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  module: ts.ModuleKind.ESNext,
  jsx: ts.JsxEmit.ReactJSX,
  skipLibCheck: true,
})
const checker = program.getTypeChecker(),
  source = program.getSourceFile(entry)
const result = {}
const names = Object.values(JSON.parse(readFileSync('packages/react/registry.json'))).flat()
const basics = [
  'className',
  'variant',
  'size',
  'preset',
  'shape',
  'shadow',
  'surface',
  'effect',
  'iconPlacement',
  'type',
  'name',
  'disabled',
  'value',
  'checked',
  'children',
  'onClick',
  'onChange',
  'placeholder',
  'defaultValue',
  'label',
  'title',
  'open',
  'src',
  'alt',
  'href',
  'onSubmit',
  'readOnly',
  'required',
  'step',
  'style',
  'defaultChecked',
  'max',
  'min',
]
for (const member of checker.getExportsOfModule(checker.getSymbolAtLocation(source))) {
  if (!names.includes(member.name)) continue
  const type = checker.getTypeOfSymbolAtLocation(member, source)
  const signature = type.getCallSignatures()[0] ?? type.getConstructSignatures()[0]
  const arg = signature?.getParameters()[0]
  const props = arg ? checker.getTypeOfSymbolAtLocation(arg, source).getProperties() : []
  const field = [
    'DatePicker',
    'TimePicker',
    'ColorPicker',
    'Input',
    'Checkbox',
    'Switch',
    'Radio',
    'Slider',
    'Combobox',
    'Upload',
  ].includes(member.name)
  const checked = ['Checkbox', 'Switch', 'Radio'].includes(member.name)
  result[member.name] = props
    .filter((p) => {
      if (p.name === 'defaultChecked' && !checked && member.name !== 'Input') return false
      if (member.name === 'Button' && ['defaultValue', 'onChange'].includes(p.name)) return false
      if (field && ['src', 'alt', 'children', 'onSubmit', 'title'].includes(p.name)) return false
      if (!checked && field && ['checked', 'defaultChecked'].includes(p.name) && member.name !== 'Input')
        return false
      if (
        checked &&
        ['min', 'max', 'step', 'type', 'placeholder', 'readOnly', 'defaultValue'].includes(p.name)
      )
        return false
      if (field && p.name === 'type' && member.name !== 'Input') return false
      if (
        ['ColorPicker', 'Upload', 'Combobox'].includes(member.name) &&
        ['min', 'max', 'step'].includes(p.name)
      )
        return false
      if (member.name !== 'Form' && p.name === 'onSubmit') return false
      return true
    })
    .filter(
      (p) =>
        basics.includes(p.name) ||
        (p.name === 'color' && 'color' in fields[member.name]) ||
        p.declarations?.some(
          (d) =>
            d.getSourceFile().fileName.includes('/packages/') &&
            !d.getSourceFile().fileName.includes('node_modules'),
        ),
    )
    .map((p) => {
      const t = checker.typeToString(checker.getTypeOfSymbolAtLocation(p, source), source)
      return {
        name: p.name,
        required: !(p.flags & ts.SymbolFlags.Optional),
        type:
          p.name === 'color'
            ? 'Color'
            : p.name === 'preset'
              ? member.name === 'Button'
                ? '"primary" | "secondary" | "danger"'
                : '项目预设名（CLI 同步）'
              : t.replace(/ \| undefined$/, '').replace(/import\("[^"]+"\)\./g, ''),
      }
    })
}
if (Object.keys(result).length !== names.length) throw Error('Missing component metadata')
writeFileSync('apps/docs/src/api.json', JSON.stringify(result))
