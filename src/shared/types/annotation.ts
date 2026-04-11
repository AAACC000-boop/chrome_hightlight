/**
 * @fileoverview 批注数据类型定义
 * @description 定义批注相关的核心数据结构
 */

/**
 * 高亮颜色类型
 */
export type HighlightColor = 'yellow' | 'green' | 'blue' | 'pink' | 'orange';

/**
 * 文本位置锚点信息
 * 用于在页面内容变化后重新定位批注
 */
export interface TextAnchor {
    /** 文本起始偏移量 */
    startOffset: number;
    /** 文本结束偏移量 */
    endOffset: number;
    /** 文本内容的哈希值，用于验证 */
    textHash: string;
    /** XPath路径到文本节点的父元素 */
    parentXPath: string;
    /** 前后文本上下文，用于模糊匹配 */
    contextBefore: string;
    contextAfter: string;
    /** 文本在父元素中的相对位置（字符偏移） */
    textContent: string;
}

/**
 * 批注数据结构
 */
export interface Annotation {
    /** 批注唯一标识符 */
    id: string;
    /** 页面URL */
    url: string;
    /** 选中的文本内容 */
    text: string;
    /** 文本位置锚点信息 */
    anchor: TextAnchor;
    /** 高亮颜色 */
    color: HighlightColor;
    /** 备注内容 */
    note: string;
    /** 创建时间戳 */
    createdAt: number;
    /** 最后更新时间戳 */
    updatedAt: number;
}

/**
 * 按URL分组的批注存储结构
 */
export interface AnnotationStorage {
    /** URL到批注列表的映射 */
    [url: string]: Annotation[];
}

/**
 * 批注创建参数
 */
export interface CreateAnnotationParams {
    /** 选中的文本内容 */
    text: string;
    /** 文本位置锚点信息 */
    anchor: TextAnchor;
    /** 高亮颜色 */
    color: HighlightColor;
    /** 备注内容（可选） */
    note?: string;
}

/**
 * 批注更新参数
 */
export interface UpdateAnnotationParams {
    /** 批注ID */
    id: string;
    /** 高亮颜色（可选） */
    color?: HighlightColor;
    /** 备注内容（可选） */
    note?: string;
}
