/**
 * @fileoverview 类型定义模块
 * 定义插件中使用的所有类型和接口
 */

/**
 * 高亮颜色选项
 */
export enum HighlightColor {
  YELLOW = '#ffeb3b',
  GREEN = '#a5d6a7',
  BLUE = '#90caf9',
  PINK = '#f48fb1',
  ORANGE = '#ffcc80',
  PURPLE = '#ce93d8'
}

/**
 * 文本位置锚点信息
 * 用于在页面内容变化时重新定位高亮
 */
export interface TextAnchor {
  /** 文本内容的哈希值，用于快速比较 */
  textHash: string;
  /** 文本内容的前缀（用于模糊匹配） */
  prefix: string;
  /** 文本内容的后缀（用于模糊匹配） */
  suffix: string;
  /** 文本在页面中的大致位置（字符偏移量） */
  position: number;
  /** 父元素的选择器路径 */
  parentSelector: string;
  /** 在父元素中的文本节点索引 */
  textNodeIndex: number;
  /** 在文本节点中的起始偏移量 */
  startOffset: number;
  /** 在文本节点中的结束偏移量 */
  endOffset: number;
}

/**
 * 批注数据
 */
export interface Annotation {
  /** 唯一标识符 */
  id: string;
  /** 页面URL */
  url: string;
  /** 高亮的文本内容 */
  text: string;
  /** 文本位置锚点 */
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
 * 存储数据结构
 */
export interface StorageData {
  /** 按URL分组的批注数据 */
  annotations: Record<string, Annotation[]>;
  /** 插件版本 */
  version: string;
}

/**
 * 消息类型枚举
 */
export enum MessageType {
  /** 创建新的高亮批注 */
  CREATE_ANNOTATION = 'CREATE_ANNOTATION',
  /** 更新批注 */
  UPDATE_ANNOTATION = 'UPDATE_ANNOTATION',
  /** 删除批注 */
  DELETE_ANNOTATION = 'DELETE_ANNOTATION',
  /** 获取当前页面的所有批注 */
  GET_ANNOTATIONS = 'GET_ANNOTATIONS',
  /** 恢复页面上的高亮 */
  RESTORE_HIGHLIGHTS = 'RESTORE_HIGHLIGHTS',
  /** 导出批注 */
  EXPORT_ANNOTATIONS = 'EXPORT_ANNOTATIONS',
  /** 获取所有批注 */
  GET_ALL_ANNOTATIONS = 'GET_ALL_ANNOTATIONS',
  /** 响应消息 */
  RESPONSE = 'RESPONSE',
  /** 错误消息 */
  ERROR = 'ERROR'
}

/**
 * 基础消息接口
 */
export interface BaseMessage {
  type: MessageType;
}

/**
 * 创建批注消息
 */
export interface CreateAnnotationMessage extends BaseMessage {
  type: MessageType.CREATE_ANNOTATION;
  payload: {
    text: string;
    anchor: TextAnchor;
    color: HighlightColor;
    note: string;
  };
}

/**
 * 更新批注消息
 */
export interface UpdateAnnotationMessage extends BaseMessage {
  type: MessageType.UPDATE_ANNOTATION;
  payload: {
    id: string;
    updates: Partial<Pick<Annotation, 'color' | 'note'>>;
  };
}

/**
 * 删除批注消息
 */
export interface DeleteAnnotationMessage extends BaseMessage {
  type: MessageType.DELETE_ANNOTATION;
  payload: {
    id: string;
  };
}

/**
 * 获取批注消息
 */
export interface GetAnnotationsMessage extends BaseMessage {
  type: MessageType.GET_ANNOTATIONS;
  payload: {
    url: string;
  };
}

/**
 * 恢复高亮消息
 */
export interface RestoreHighlightsMessage extends BaseMessage {
  type: MessageType.RESTORE_HIGHLIGHTS;
  payload: {
    url: string;
  };
}

/**
 * 导出批注消息
 */
export interface ExportAnnotationsMessage extends BaseMessage {
  type: MessageType.EXPORT_ANNOTATIONS;
  payload: {
    url?: string;
  };
}

/**
 * 获取所有批注消息
 */
export interface GetAllAnnotationsMessage extends BaseMessage {
  type: MessageType.GET_ALL_ANNOTATIONS;
}

/**
 * 响应消息
 */
export interface ResponseMessage extends BaseMessage {
  type: MessageType.RESPONSE;
  payload: unknown;
}

/**
 * 错误消息
 */
export interface ErrorMessage extends BaseMessage {
  type: MessageType.ERROR;
  payload: {
    message: string;
    code: string;
  };
}

/**
 * 所有消息类型的联合类型
 */
export type Message =
  | CreateAnnotationMessage
  | UpdateAnnotationMessage
  | DeleteAnnotationMessage
  | GetAnnotationsMessage
  | RestoreHighlightsMessage
  | ExportAnnotationsMessage
  | GetAllAnnotationsMessage
  | ResponseMessage
  | ErrorMessage;

/**
 * 消息处理器类型
 */
export type MessageHandler = (message: Message) => Promise<unknown>;

/**
 * 选择范围信息
 */
export interface SelectionInfo {
  /** 选中的文本 */
  text: string;
  /** 范围对象 */
  range: Range;
  /** 文本节点 */
  textNode: Text;
  /** 在文本节点中的起始偏移量 */
  startOffset: number;
  /** 在文本节点中的结束偏移量 */
  endOffset: number;
}

/**
 * 高亮元素数据
 */
export interface HighlightElement {
  /** 高亮元素ID */
  id: string;
  /** DOM元素引用 */
  element: HTMLElement;
  /** 关联的批注数据 */
  annotation: Annotation;
}

/**
 * 导出数据格式
 */
export interface ExportData {
  /** 导出时间 */
  exportTime: string;
  /** 插件版本 */
  version: string;
  /** 批注数据 */
  annotations: Annotation[];
}
