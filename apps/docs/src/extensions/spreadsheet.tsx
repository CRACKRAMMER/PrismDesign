import { useState } from 'react'
import { Spreadsheet, type SpreadsheetFormat } from '@crackrammer/prism-design-spreadsheet'
import '@crackrammer/prism-design-spreadsheet/styles.css'
export default function Example() {
  const [file, open] = useState<File>()
  const format = (file?.name.split('.').pop()?.toLowerCase() || 'csv') as SpreadsheetFormat
  return (
    <>
      <div className="extTools">
        <label className="pickFile">
          打开表格
          <input
            aria-label="打开表格"
            type="file"
            accept=".csv,.tsv,.xlsx"
            onChange={(e) => open(e.target.files?.[0])}
          />
        </label>
        <span>{file?.name ?? '内置示例'}</span>
      </div>
      <Spreadsheet
        src={file ?? '编号,物料,库存,单位\n001,铅笔,120,支\n002,素描本,48,本\n003,水彩,12,盒'}
        format={format}
        onExport={(blob) => {
          const a = document.createElement('a')
          a.href = URL.createObjectURL(blob)
          a.download = '库存-副本.' + format
          a.click()
          setTimeout(() => URL.revokeObjectURL(a.href), 30000)
        }}
      />
    </>
  )
}
