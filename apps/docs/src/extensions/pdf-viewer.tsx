import { useState } from 'react'
import { PDFViewer } from '@crackrammer/prism-design-pdf-viewer'
import '@crackrammer/prism-design-pdf-viewer/styles.css'

// Two local pages so the example also works without a remote file server.
function sample() {
  let data = '%PDF-1.4\n'
  const offsets: number[] = []
  function object(body: string) {
    offsets.push(data.length)
    data += offsets.length + ' 0 obj\n' + body + '\nendobj\n'
  }
  object('<< /Type /Catalog /Pages 2 0 R >>')
  object('<< /Type /Pages /Count 2 /Kids [4 0 R 6 0 R] >>')
  object('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')
  for (const [i, title] of ['Prism Design', 'Document viewer'].entries()) {
    object(
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 640 320] /Resources << /Font << /F 3 0 R >> >> /Contents ' +
        (5 + i * 2) +
        ' 0 R >>',
    )
    const content =
      '0.32 0.26 0.84 rg 44 234 36 36 re f BT /F 36 Tf 44 136 Td (' +
      title +
      ') Tj /F 14 Tf 0 -50 Td (Field notes    /    0' +
      (i + 1) +
      ') Tj ET'
    object('<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream')
  }
  const start = data.length
  data +=
    'xref\n0 8\n0000000000 65535 f \n' +
    offsets.map((n) => String(n).padStart(10, '0') + ' 00000 n \n').join('')
  return new Blob([data + 'trailer\n<< /Size 8 /Root 1 0 R >>\nstartxref\n' + start + '\n%%EOF'], {
    type: 'application/pdf',
  })
}
export default function Example() {
  const [file, open] = useState(sample)
  return (
    <>
      <div className="extTools">
        <label className="pickFile">
          打开 PDF
          <input
            aria-label="打开 PDF"
            type="file"
            accept=".pdf"
            onChange={(e) => open(e.target.files?.[0] ?? sample())}
          />
        </label>
        <span>{(file instanceof File ? file.name : null) ?? '内置示例'}</span>
      </div>
      <PDFViewer src={file} height={460} />
    </>
  )
}
