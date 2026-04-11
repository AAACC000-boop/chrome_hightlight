/**
 * @file 类型定义模块
 * @description 定义批注、锚点、颜色等核心数据结构
 * @module shared/types
 */

/**
 * 批注锚点类型，用于定位文本在页面中的位置
 * 使用多种策略提高恢复成功率
 */
export interface TextAnchor {
  /** 选中的纯文本内容 */
  text: string;
  /** 文本在其父节点中的起始偏移 */
  startOffset: number;
  /** 文本在其父节点中的结束偏移 */
  endOffset: number;
  /** CSS选择器路径，用于快速定位DOM元素 */
  cssPath: string;
  /** 文本在整个页面中的出现索引（处理重复文本） */
  occurrenceIndex: number;
  /** 选中文本的前后文用于模糊匹配 */
  prefixText: string;
  suffixText: string;
}

/**
 * 批注数据结构
 * 包含完整的批注信息和定位锚点
 */
export interface Annotation {
  /** 唯一标识符 */
  id: string;
  /** 页面完整URL */
  url: string;
  /** 选中的文本内容 */
  text: string;
  /** 文本定位锚点 */
  anchor: TextAnchor;
  /** 高亮颜色（十六进制） */
  highlightColor: string;
  /** 批注备注内容 */
  note: string;
  /** 创建时间戳 */
  createdAt: number;
}

/**
 * 高亮颜色预设
 */
export const HIGHLIGHT_COLORS = [
  '#FFEB3B',
  '#81D4FA',
  '#A5D6A7',
  '#FFAB91',
  '#CE93D8',
  '#BCAAA4'
] as const;

export type HighlightColor = typeof HIGHLIGHT_COLORS[number];
