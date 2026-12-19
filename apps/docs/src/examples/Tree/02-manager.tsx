// 文件管理
// 切换目录、选择本地文件、排序或移出列表。示例只保存文件名和大小，刷新后还原，不上传或删除实际文件。
import { useRef, useState } from 'react'
import { Button, Dropdown, Empty, Flex, Table, Tree, Upload } from '@crackrammer/prism-design-react'
import '@crackrammer/prism-design-react/styles.css'

const folders = [
  { value: 'docs', label: '文档' },
  { value: 'images', label: '图片' },
]
export default function Example() {
  const [folder, choose] = useState('docs')
  const next = useRef(3)
  const [files, set] = useState([
    { id: '1', folder: 'docs', name: '发布说明.md', size: 4096 },
    { id: '2', folder: 'images', name: '应用图标.svg', size: 2048 },
  ])
  const [notice, report] = useState('')
  const rows = files.filter((f) => f.folder === folder)
  return (
    <Flex vertical>
      <Flex wrap align="start">
        <Tree
          items={folders}
          value={folder}
          onChange={(id) => {
            choose(id)
            report('')
          }}
        />
        <div style={{ flex: '1 1 240px', minWidth: 0 }}>
          <Upload
            key={folder}
            drop
            multiple
            onChange={(event) => {
              event.currentTarget.value = ''
            }}
            onFiles={(items) => {
              const added = items.map(({ name, size }) => ({
                id: String(next.current++),
                folder,
                name,
                size,
              }))
              set((current) => [...current, ...added])
              report('已加入 ' + added.length + ' 个本地文件')
            }}
          />
        </div>
      </Flex>
      {rows.length ? (
        <div style={{ containerType: 'inline-size' }}>
          <style>{`@container (max-width: 410px) {
            .file-demo th:nth-child(2), .file-demo td:nth-child(2) { display:none }
            .file-demo .file-size { display:block }
          }`}</style>
          <Table
            className="file-demo"
            rows={rows}
            rowKey={(file) => file.id}
            columns={[
              {
                key: 'name',
                title: '名称',
                sort: (a, b) => a.name.localeCompare(b.name),
                render: (f) => (
                  <span style={{ overflowWrap: 'anywhere' }}>
                    {f.name}
                    <small hidden className="file-size">
                      {Math.ceil(f.size / 1024)} KB
                    </small>
                  </span>
                ),
              },
              {
                key: 'size',
                title: '大小',
                sort: (a, b) => a.size - b.size,
                render: (f) => Math.ceil(f.size / 1024) + ' KB',
              },
              {
                key: 'id',
                title: '操作',
                render: (f) => (
                  <Dropdown
                    label={f.name}
                    trigger="操作"
                    items={[
                      { value: 'move', label: folder === 'docs' ? '移至图片' : '移至文档' },
                      { value: 'remove', label: '移出列表' },
                    ]}
                    onChange={(action) => {
                      set((current) =>
                        action === 'remove'
                          ? current.filter((row) => row.id !== f.id)
                          : current.map((row) =>
                              row.id === f.id
                                ? { ...row, folder: folder === 'docs' ? 'images' : 'docs' }
                                : row,
                            ),
                      )
                      report(f.name + (action === 'remove' ? ' 已移出列表' : ' 已移动'))
                    }}
                  />
                ),
              },
            ]}
          />
        </div>
      ) : (
        <Empty title="此目录为空" description="选择文件或拖放到上方区域" />
      )}
      <output style={{ overflowWrap: 'anywhere' }}>{notice || '仅在本页演示，不会上传文件'}</output>
      <Button
        size="small"
        disabled={!rows.length}
        onClick={() =>
          report(
            '当前目录共 ' +
              rows.length +
              ' 个文件，合计 ' +
              rows.reduce((n, f) => n + f.size, 0) +
              ' 字节',
          )
        }
      >
        目录统计
      </Button>
    </Flex>
  )
}
