import * as P from '@crackrammer/prism-design-react'
import { useState } from 'react'

const options = [
  { label: '项目成员', value: 'team' },
  { label: '仅自己', value: 'me' },
  { label: '公开', value: 'all' },
]
export function Specimen() {
  const [saved, save] = useState(false)
  return (
    <div
      data-specimen=""
      style={{
        background:
          'linear-gradient(125deg,color-mix(in srgb,var(--pd-accent) 13%,var(--pd-canvas)),var(--pd-canvas))',
        padding: 16,
        display: 'grid',
        gap: 16,
        boxSizing: 'border-box',
        width: 'min(100%, 540px)',
        borderRadius: 14,
      }}
    >
      <P.Card
        data-sample="Card"
        style={{
          display: 'grid',
          lineHeight: 1.5,
          alignContent: 'start',
          gap: 'var(--pd-gap)',
          minWidth: 0,
        }}
      >
        <strong>项目设置</strong>
        <P.Input data-sample="Input" aria-label="项目名称" defaultValue="Prism Design" clearable />
        <P.Checkbox data-sample="Checkbox" defaultChecked label="接收更新通知" />
        <div
          data-sample="Select"
          style={{
            display: 'grid',
            gap: 10,
            gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,150px),1fr))',
          }}
        >
          <P.Select.List
            label="可见范围"
            defaultValue={['team']}
            options={options}
            sheetWhen={(width) => width < 600}
          />
          <P.Select aria-label="原生选择器" options={options} name="scope" />
        </div>
        <form
          data-sample="Button"
          style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}
          onSubmit={(e) => {
            e.preventDefault()
            save(true)
          }}
        >
          <P.Button type="submit" preset="primary">
            {saved ? '已保存' : '保存'}
          </P.Button>
          <P.Button onClick={() => save(false)}>重置</P.Button>
          <P.Button preset="primary" variant="outlined">
            下载
          </P.Button>
          <P.Button disabled>禁用</P.Button>
        </form>
      </P.Card>
    </div>
  )
}
