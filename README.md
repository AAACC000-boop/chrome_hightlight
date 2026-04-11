# Chrome 文本高亮批注插件

一个基于 Manifest V3 + TypeScript 实现的 Chrome 扩展程序，允许用户在任意网页上选择文本并添加高亮批注，刷新页面后自动恢复批注。

## ✨ 功能特性

### 1. 文本批注功能
- **高亮文本**：选中文本后弹出工具栏，支持 6 种预设高亮颜色
- **添加备注**：为高亮文本添加自定义备注内容
- **删除批注**：随时删除已有的高亮和备注
- **悬浮提示**：鼠标悬停在高亮文本上显示备注内容

### 2. 智能恢复机制
- 刷新页面后自动恢复所有批注
- 使用 4 种渐进式定位策略，页面轻微改版后仍能准确定位文本
- 基于文本相似度和上下文的模糊匹配算法

### 3. 数据管理
- 使用 `chrome.storage.local` 持久化存储
- Popup 面板查看当前页面所有批注
- 一键导出所有批注为 JSON 文件

## 🎯 实现思路

### 文本锚点设计
为了解决 DOM 结构变化导致定位失效的问题，每个批注锚点包含多种定位信息：

```typescript
interface TextAnchor {
  text: string;              // 选中的纯文本
  startOffset: number;       // 在父节点中的起始偏移
  endOffset: number;         // 在父节点中的结束偏移
  cssPath: string;           // CSS选择器路径
  occurrenceIndex: number;   // 文本出现索引（处理重复文本）
  prefixText: string;        // 文本前缀上下文
  suffixText: string;        // 文本后缀上下文
}
```

### 批注恢复策略
恢复时按优先级依次尝试以下策略：

1. **精确偏移量恢复** - 使用 CSS Path + 原始偏移量（最快，成功率最高）
2. **CSS路径内搜索** - 在目标元素范围内搜索文本内容
3. **全文本搜索** - 遍历整个 DOM 树搜索文本
4. **模糊匹配** - 基于文本相似度和上下文进行模糊匹配

### 分层架构
项目采用严格的分层设计，各层职责清晰：

```
src/
├── shared/      # 共享层 - 类型定义、消息协议、工具函数
├── background/  # 后台层 - 存储管理、消息分发
├── content/     # 内容层 - 文本选择、高亮渲染、批注恢复
└── popup/       # 弹窗层 - 批注列表、导出功能
```

## 📁 代码结构

### shared/ 共享层

| 文件 | 说明 |
|------|------|
| `types.ts` | 核心类型定义（批注、锚点、颜色） |
| `messages.ts` | 跨进程通信协议（含类型守卫） |
| `anchor.ts` | 锚点生成与恢复算法（核心） |
| `utils.ts` | 通用工具函数 |

**核心亮点**：
- 所有消息通信有严格 TypeScript 类型定义
- 包含完整的文本相似度计算（Levenshtein距离）
- 健壮的 CSS Path 生成与解析

### background/ 后台层

| 文件 | 说明 |
|------|------|
| `storage.ts` | `chrome.storage.local` 封装 |
| `messageHandler.ts` | 消息分发与处理 |
| `index.ts` | Service Worker 入口 |

**核心亮点**：
- 存储操作全部使用 async/await
- URL 规范化处理（去除哈希和搜索参数）
- 统一的消息处理入口点

### content/ 内容层

| 文件 | 说明 |
|------|------|
| `styles.css` | 高亮、工具栏、备注样式 |
| `highlighter.ts` | DOM 高亮渲染器（安全处理节点操作） |
| `toolbar.ts` | 文本选择工具栏组件 |
| `noteEditor.ts` | 备注编辑器与悬浮提示 |
| `controller.ts` | 主控制器（事件协调、状态管理） |
| `index.ts` | Content Script 入口 |

**核心亮点**：
- 高亮标记不破坏 DOM 结构，移除时可完美恢复原状
- 工具栏智能定位（不超出视口边界）
- 防抖处理频繁的选择事件
- 完整的鼠标交互（悬停、点击、移出）

### popup/ 弹窗层

| 文件 | 说明 |
|------|------|
| `popup.html` | 弹窗 HTML 结构 |
| `popup.css` | 弹窗样式 |
| `index.ts` | 弹窗逻辑（列表、删除、导出） |

## 🚀 构建与安装

### 安装依赖
```bash
npm install
```

### 开发模式（监听文件变化）
```bash
npm run dev
```

### 生产构建
```bash
npm run build
```

### 类型检查
```bash
npm run typecheck
```

### 安装到 Chrome
1. 打开 Chrome 扩展管理页面：`chrome://extensions/`
2. 开启「开发者模式」
3. 点击「加载已解压的扩展程序」
4. 选择项目下的 `dist` 文件夹

## 📋 类型安全

本项目严格遵循 TypeScript 最佳实践：

- ✅ 启用 `strict: true` 严格模式
- ✅ 禁止隐式 `any` 类型
- ✅ 强制 `null` 检查
- ✅ 所有跨层消息都有类型定义和类型守卫
- ✅ 每个公共方法包含完整的 JSDoc 注释

## 🔒 隐私与安全

- 所有数据仅存储在用户本地 (`chrome.storage.local`)
- 不向任何服务器发送数据
- 仅请求必要的权限（`storage`、`activeTab`）

## 🔮 技术栈

- **TypeScript 5** - 严格类型
- **Manifest V3** - Chrome 最新扩展标准
- **Webpack 5** - 模块打包
- **Chrome Storage API** - 本地持久化
- **无第三方 SDK** - 纯原生 DOM 操作实现

---

**注意**：仅支持普通 HTML 文本节点，不支持 PDF、iframe 和 Shadow DOM 内容。
