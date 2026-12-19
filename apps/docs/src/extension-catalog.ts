export const catalog = [
  ['markdown', 'Markdown', '源码与预览', '在分栏里同步校对正文和排版。切换视图会保留原稿。'],
  ['rich-text', 'RichTextEditor', '富文本', '编辑 HTML 片段，遇到完整网页或未知样式时可保留源码。'],
  ['pdf-viewer', 'PDFViewer', 'PDF 阅读', '按页阅读、旋转或查找文字。试着搜索 viewer 跳到第二页。'],
  ['image-editor', 'ImageEditor', '图片编辑', '拖动裁剪或输入精确尺寸。导出一份 PNG、JPEG 或 WebP。'],
  [
    'spreadsheet',
    'Spreadsheet',
    '电子表格',
    '打开 CSV、TSV 或多工作表 XLSX。在地址栏输入 B2 并按 Enter 定位。',
  ],
  [
    'grid',
    'DataGrid · TreeGrid',
    '虚拟表格',
    '一万条库存记录。用 End 跳到末行，按方向键移动，按 Enter 编辑数量。',
  ],
  [
    'code-editor',
    'CodeEditor',
    '代码编辑',
    '切换文档保留选区和撤销历史。按 Ctrl / ⌘ + S 触发保存回调。',
  ],
  ['media', 'AudioPlayer · VideoPlayer', '音视频', '试听和弦，切换字幕与倍速，或打开本地音视频文件。'],
  ['terminal', 'Terminal', '终端', '输入内容仅在当前页面回显。应用负责连接与会话控制。'],
] as const
