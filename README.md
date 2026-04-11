# Highlight Annotator - Chrome 高亮批注插件

一个基于 Manifest V3 + TypeScript 开发的 Chrome 浏览器插件，让用户可以在任意网页上选择文本并添加高亮批注，支持自动恢复和导出功能。

## 功能特性

### 核心功能
1. **文本高亮** - 选中文本后，通过工具条选择颜色进行高亮
2. **添加备注** - 为高亮的文本添加自定义备注说明
3. **自动恢复** - 再次打开相同页面时自动恢复之前的高亮和批注
4. **模糊匹配** - 页面内容轻微变动时，仍能尝试定位原文本
5. **批注管理** - 在 Popup 中查看、编辑、删除当前页面的所有批注
6. **数据导出** - 支持将批注导出为 JSON 格式

### 支持的页面类型
- 普通网页（HTTP/HTTPS）
- 单页应用（SPA）

### 不支持的场景
- PDF 文档
- iframe 嵌套页面
- Shadow DOM 内容

## 技术栈

- **Manifest V3** - Chrome 扩展最新版本
- **TypeScript** - 严格类型检查，无 `any` 类型滥用
- **原生 DOM API** - 不依赖第三方高亮库
- **chrome.storage.local** - 本地数据持久化

## 项目结构

```
src/
├── background/
│   └── service-worker.ts    # Service Worker - 后台脚本，处理消息通信和存储管理
├── content/
│   ├── content-script.ts    # 内容脚本主入口，协调各模块
│   ├── anchor.ts            # 文本锚点模块，创建和解析文本位置
│   ├── highlight.ts         # 高亮渲染模块，管理高亮元素
│   ├── toolbar.ts           # 工具条模块，选中文本后的操作UI
│   └── toolbar.css          # 工具条样式
├── popup/
│   ├── popup.html           # 弹出窗口 HTML
│   ├── popup.css            # 弹出窗口样式
│   └── popup.ts             # 弹出窗口脚本，批注列表和导出功能
├── shared/
│   ├── types.ts             # 类型定义（接口、枚举、消息类型）
│   ├── utils.ts             # 工具函数（哈希、选择器、模糊匹配等）
│   └── storage.ts           # 存储管理模块
└── manifest.json            # 扩展清单文件
```

## 实现思路

### 1. 文本定位锚点系统

为了实现页面内容变化后的恢复能力，设计了多层锚点定位策略：

```typescript
interface TextAnchor {
  textHash: string;        // 文本内容的哈希值
  prefix: string;          // 文本前缀（模糊匹配用）
  suffix: string;          // 文本后缀（模糊匹配用）
  position: number;        // 页面字符偏移量
  parentSelector: string;  // 父元素CSS选择器
  textNodeIndex: number;   // 文本节点索引
  startOffset: number;     // 起始偏移量
  endOffset: number;       // 结束偏移量
}
```

定位优先级：
1. **精确匹配** - 通过选择器+偏移量精确定位
2. **模糊匹配** - 通过前缀/后缀文本匹配
3. **位置匹配** - 通过页面字符偏移量大致定位

### 2. 消息通信系统

所有组件间通信通过严格类型的消息协议：

```typescript
enum MessageType {
  CREATE_ANNOTATION = 'CREATE_ANNOTATION',
  UPDATE_ANNOTATION = 'UPDATE_ANNOTATION',
  DELETE_ANNOTATION = 'DELETE_ANNOTATION',
  GET_ANNOTATIONS = 'GET_ANNOTATIONS',
  RESTORE_HIGHLIGHTS = 'RESTORE_HIGHLIGHTS',
  EXPORT_ANNOTATIONS = 'EXPORT_ANNOTATIONS',
  // ...
}
```

### 3. 高亮渲染机制

- 使用 `Range.surroundContents()` 或 `extractContents()` 包裹选中文本
- 创建带样式的 `<span>` 元素作为高亮容器
- 为每个高亮元素附加事件监听器（点击显示详情、悬停效果）
- 通过 `Map` 管理已渲染的高亮元素，支持动态更新和删除

### 4. 存储结构

```typescript
interface StorageData {
  annotations: Record<string, Annotation[]>;  // 按URL分组
  version: string;                            // 数据版本
}
```

## 安装使用

### 开发环境搭建

1. 克隆仓库
```bash
git clone <repository-url>
cd chrome-highlight-annotator
```

2. 安装依赖
```bash
npm install
```

3. 编译 TypeScript
```bash
npm run build
```

### 加载到 Chrome

1. 打开 Chrome 浏览器，访问 `chrome://extensions/`
2. 开启右上角的"开发者模式"
3. 点击"加载已解压的扩展程序"
4. 选择项目中的 `dist` 文件夹

### 使用说明

1. **添加高亮**
   - 在网页上选中一段文本
   - 在弹出的工具条中选择颜色
   - 可选：点击"添加备注"输入备注内容

2. **查看批注**
   - 点击浏览器工具栏的插件图标
   - 查看当前页面的所有批注列表
   - 点击高亮文本可查看详情和备注

3. **编辑/删除**
   - 在 Popup 中点击批注的"编辑"或"删除"按钮
   - 或点击页面上的高亮文本，在弹出的提示框中操作

4. **导出数据**
   - 在 Popup 中点击"导出JSON"导出当前页面批注
   - 点击"导出全部"导出所有批注

## 批注数据格式

导出的 JSON 文件格式：

```json
{
  "exportTime": "2024-01-15T08:30:00.000Z",
  "version": "1.0.0",
  "annotations": [
    {
      "id": "1705312200000-abc123",
      "url": "https://example.com/article",
      "text": "要高亮的文本内容",
      "anchor": {
        "textHash": "1234567",
        "prefix": "文本前30个字符",
        "suffix": "文本后30个字符",
        "position": 1523,
        "parentSelector": "div.content > p:nth-of-type(3)",
        "textNodeIndex": 2,
        "startOffset": 10,
        "endOffset": 25
      },
      "color": "#ffeb3b",
      "note": "这是我的备注",
      "createdAt": 1705312200000,
      "updatedAt": 1705312200000
    }
  ]
}
```

## 开发说明

### 代码规范

- 所有函数必须有 JSDoc 注释
- 所有文件必须有文件注释说明用途
- 使用 TypeScript 严格模式，禁止 `any` 类型
- 使用 ES2020 模块系统

### 调试技巧

1. **查看背景脚本日志**
   - 访问 `chrome://extensions/`
   - 点击插件卡片的"背景页"链接
   - 在 DevTools 中查看 Console

2. **查看内容脚本日志**
   - 在目标页面按 F12 打开 DevTools
   - 切换到 Console 面板
   - 筛选"Highlight Annotator"相关日志

3. **检查存储数据**
   - 在背景页 DevTools 中执行：
   ```javascript
   chrome.storage.local.get('highlight_annotations', console.log)
   ```

## 许可证

MIT License

## 更新日志

### v1.0.0
- 初始版本发布
- 支持文本高亮和备注
- 支持自动恢复和模糊匹配
- 支持批注导出
