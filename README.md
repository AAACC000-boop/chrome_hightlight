# Chrome 文本高亮批注插件

一个基于 Manifest V3 和 TypeScript 开发的 Chrome 扩展，允许用户在任意网页上选择文本并添加高亮批注，支持批注持久化存储和自动恢复。

## 功能特性

### 核心功能

1. **文本高亮** - 选中文本后弹出操作条，支持5种高亮颜色（黄、绿、蓝、粉、橙）
2. **添加备注** - 为高亮文本添加备注说明
3. **批注管理** - 删除已有批注、修改高亮颜色、编辑备注内容
4. **自动恢复** - 刷新页面后自动恢复所有批注
5. **智能定位** - 页面内容轻微变动后仍能定位到原文本位置
6. **批注导出** - 支持导出当前页面或全部批注为 JSON 格式

### 批注数据结构

每条批注包含以下信息：

- `id` - 唯一标识符
- `url` - 页面 URL
- `text` - 选中的文本内容
- `anchor` - 文本位置锚点信息
- `color` - 高亮颜色
- `note` - 备注内容
- `createdAt` - 创建时间
- `updatedAt` - 更新时间

## 项目结构

```
chrome_hightlight/
├── src/
│   ├── shared/                 # 共享模块
│   │   ├── types/              # 类型定义
│   │   │   ├── annotation.ts   # 批注数据类型
│   │   │   ├── message.ts      # 消息通信类型
│   │   │   └── index.ts        # 类型导出入口
│   │   ├── constants.ts        # 常量定义
│   │   └── index.ts            # 共享模块入口
│   │
│   ├── background/             # Background Service Worker
│   │   ├── storage.ts          # 存储服务（CRUD操作）
│   │   ├── messageHandler.ts   # 消息处理器
│   │   └── index.ts            # 入口文件
│   │
│   ├── content/                # Content Script
│   │   ├── messageClient.ts    # 消息客户端
│   │   ├── anchorUtils.ts      # 锚点定位工具
│   │   ├── highlightRenderer.ts# 高亮渲染器
│   │   ├── toolbar.ts          # 操作条组件
│   │   ├── content.css         # 样式文件
│   │   └── index.ts            # 主控制器
│   │
│   └── popup/                  # Popup 界面
│       ├── messageClient.ts    # 消息客户端
│       ├── popup.html          # HTML 模板
│       ├── popup.css           # 样式文件
│       └── index.ts            # 主控制器
│
├── public/
│   ├── manifest.json           # 扩展清单
│   └── icons/                  # 图标资源
│
├── package.json                # 项目配置
├── tsconfig.json               # TypeScript 配置
├── build.js                    # 构建脚本
└── README.md                   # 项目文档
```

## 实现思路

### 1. 文本锚点定位

为了在页面刷新或内容变动后能够准确定位批注位置，采用了多层次的锚点策略：

- **精确匹配**：记录文本节点的 XPath 路径和字符偏移量
- **内容验证**：使用文本哈希值验证内容是否一致
- **上下文匹配**：记录文本前后的上下文内容，用于模糊匹配
- **容错机制**：当精确匹配失败时，尝试通过上下文进行模糊定位

### 2. 高亮渲染

使用 Range API 将选中文本包裹在自定义的 `<span>` 元素中：

- 支持多种高亮颜色
- 添加视觉反馈（悬停效果）
- 保持原有文本内容和样式

### 3. 数据存储

使用 `chrome.storage.local` 进行数据持久化：

- 按 URL 分组存储批注
- 支持增删改查操作
- 数据结构清晰，便于导出

### 4. 消息通信

采用类型化的消息通信机制：

- Content Script ↔ Background Service Worker
- Popup ↔ Background Service Worker
- 所有消息都有严格的类型定义

### 5. 页面变动适应

当页面内容发生轻微变化时：

1. 首先尝试通过 XPath 精确定位
2. 验证文本内容哈希值
3. 如果精确匹配失败，使用上下文进行模糊匹配
4. 在整个页面范围内搜索目标文本

## 安装使用

### 开发环境

1. 安装依赖：
   ```bash
   npm install
   ```

2. 构建项目：
   ```bash
   npm run build
   ```

3. 在 Chrome 中加载扩展：
   - 打开 `chrome://extensions/`
   - 开启"开发者模式"
   - 点击"加载已解压的扩展程序"
   - 选择项目中的 `dist` 目录

### 使用方法

1. **添加高亮**：
   - 在网页上选中一段文本
   - 点击弹出的操作条中的颜色按钮

2. **添加备注**：
   - 选中文本后点击"备注"按钮
   - 在弹出的对话框中输入备注内容

3. **编辑批注**：
   - 点击已有的高亮文本
   - 可以修改颜色或编辑备注

4. **删除批注**：
   - 点击高亮文本
   - 点击"删除"按钮

5. **查看批注**：
   - 点击浏览器工具栏中的扩展图标
   - 查看当前页面的所有批注

6. **导出批注**：
   - 在 Popup 中点击"导出当前页"或"导出全部"
   - 批注数据将保存为 JSON 文件

## 技术栈

- **TypeScript** - 类型安全的 JavaScript 超集
- **Manifest V3** - Chrome 扩展最新规范
- **chrome.storage.local** - 本地数据存储
- **Range API** - 文本选区和操作
- **XPath** - DOM 元素定位

## 限制说明

- 仅支持普通文本节点上的批注
- 不支持 PDF、iframe、Shadow DOM 内的内容
- 页面大幅改版后可能无法完全恢复所有批注

## 许可证

MIT License
