/**
 * @fileoverview 常量定义
 * @description 定义项目中使用的常量
 */

import type { HighlightColor } from './types/annotation';

/**
 * 高亮颜色配置
 */
export const HIGHLIGHT_COLORS: Record<HighlightColor, { background: string; border: string }> = {
    yellow: { background: 'rgba(255, 255, 0, 0.4)', border: '#e6b800' },
    green: { background: 'rgba(0, 255, 0, 0.4)', border: '#00b300' },
    blue: { background: 'rgba(0, 191, 255, 0.4)', border: '#0095c9' },
    pink: { background: 'rgba(255, 105, 180, 0.4)', border: '#ff69b4' },
    orange: { background: 'rgba(255, 165, 0, 0.4)', border: '#cc8400' },
};

/**
 * 默认高亮颜色
 */
export const DEFAULT_HIGHLIGHT_COLOR: HighlightColor = 'yellow';

/**
 * 高亮元素类名
 */
export const HIGHLIGHT_CLASS_NAME = 'chrome-highlight-annotation';

/**
 * 高亮元素数据属性名
 */
export const HIGHLIGHT_DATA_ID = 'data-annotation-id';

/**
 * 操作条类名
 */
export const TOOLBAR_CLASS_NAME = 'chrome-highlight-toolbar';

/**
 * 存储键名
 */
export const STORAGE_KEY = 'annotations';

/**
 * 文本上下文长度（用于锚点匹配）
 */
export const CONTEXT_LENGTH = 50;

/**
 * 批注ID前缀
 */
export const ANNOTATION_ID_PREFIX = 'annotation-';
