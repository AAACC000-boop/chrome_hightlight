/**
 * @fileoverview 工具函数模块
 * 提供通用的工具函数和辅助方法
 */

import type { ExportData, Annotation } from './types.js';
import { HighlightColor } from './types.js';

/**
 * 生成唯一ID
 * @returns {string} 唯一标识符
 */
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * 计算文本的简单哈希值
 * @param {string} text - 要哈希的文本
 * @returns {string} 哈希字符串
 */
export function hashText(text: string): string {
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    const char = text.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(36);
}

/**
 * 获取文本的前缀（用于模糊匹配）
 * @param {string} text - 完整文本
 * @param {number} length - 前缀长度，默认为30
 * @returns {string} 文本前缀
 */
export function getTextPrefix(text: string, length: number = 30): string {
  return text.slice(0, Math.min(length, text.length));
}

/**
 * 获取文本的后缀（用于模糊匹配）
 * @param {string} text - 完整文本
 * @param {number} length - 后缀长度，默认为30
 * @returns {string} 文本后缀
 */
export function getTextSuffix(text: string, length: number = 30): string {
  return text.slice(Math.max(0, text.length - length));
}

/**
 * 生成父元素的选择器路径
 * @param {Element} element - 目标元素
 * @returns {string} CSS选择器路径
 */
export function generateSelector(element: Element): string {
  const parts: string[] = [];
  let current: Element | null = element;

  while (current && current !== document.body) {
    let selector = current.tagName.toLowerCase();
    
    if (current.id) {
      selector += `#${current.id}`;
      parts.unshift(selector);
      break;
    }
    
    if (current.className && typeof current.className === 'string') {
      const classes = current.className
        .split(' ')
        .filter(c => c && !c.startsWith('highlight-'))
        .slice(0, 2);
      if (classes.length > 0) {
        selector += `.${classes.join('.')}`;
      }
    }
    
    const siblings = Array.from(current.parentElement?.children || []);
    const sameTagSiblings = siblings.filter(s => s.tagName === current!.tagName);
    if (sameTagSiblings.length > 1) {
      const index = sameTagSiblings.indexOf(current) + 1;
      selector += `:nth-of-type(${index})`;
    }
    
    parts.unshift(selector);
    current = current.parentElement;
  }

  return parts.join(' > ');
}

/**
 * 通过选择器路径查找元素
 * @param {string} selector - CSS选择器路径
 * @returns {Element | null} 找到的元素或null
 */
export function findElementBySelector(selector: string): Element | null {
  try {
    return document.querySelector(selector);
  } catch {
    return null;
  }
}

/**
 * 计算元素在页面中的大致位置（字符偏移量）
 * @param {Node} node - 目标节点
 * @returns {number} 字符偏移量
 */
export function calculatePosition(node: Node): number {
  let position = 0;
  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
    null
  );

  let currentNode: Node | null;
  while ((currentNode = walker.nextNode()) !== null) {
    if (currentNode === node) {
      return position;
    }
    position += currentNode.textContent?.length || 0;
  }

  return position;
}

/**
 * 获取元素中所有文本节点的索引
 * @param {Element} element - 父元素
 * @param {Text} targetNode - 目标文本节点
 * @returns {number} 文本节点索引，未找到返回-1
 */
export function getTextNodeIndex(element: Element, targetNode: Text): number {
  const walker = document.createTreeWalker(
    element,
    NodeFilter.SHOW_TEXT,
    null
  );

  let index = 0;
  let currentNode: Node | null;
  while ((currentNode = walker.nextNode()) !== null) {
    if (currentNode === targetNode) {
      return index;
    }
    index++;
  }

  return -1;
}

/**
 * 通过索引获取元素中的文本节点
 * @param {Element} element - 父元素
 * @param {number} index - 文本节点索引
 * @returns {Text | null} 找到的文本节点或null
 */
export function getTextNodeByIndex(element: Element, index: number): Text | null {
  const walker = document.createTreeWalker(
    element,
    NodeFilter.SHOW_TEXT,
    null
  );

  let currentIndex = 0;
  let currentNode: Node | null;
  while ((currentNode = walker.nextNode()) !== null) {
    if (currentIndex === index) {
      return currentNode as Text;
    }
    currentIndex++;
  }

  return null;
}

/**
 * 模糊匹配文本
 * @param {string} text1 - 第一个文本
 * @param {string} text2 - 第二个文本
 * @param {number} threshold - 相似度阈值，默认为0.8
 * @returns {boolean} 是否匹配
 */
export function fuzzyMatchText(text1: string, text2: string, threshold: number = 0.8): boolean {
  if (text1 === text2) return true;
  if (!text1 || !text2) return false;

  const longer = text1.length > text2.length ? text1 : text2;
  const shorter = text1.length > text2.length ? text2 : text1;

  if (longer.length === 0) return true;

  const distance = levenshteinDistance(longer, shorter);
  const similarity = (longer.length - distance) / longer.length;

  return similarity >= threshold;
}

/**
 * 计算Levenshtein编辑距离
 * @param {string} str1 - 第一个字符串
 * @param {string} str2 - 第二个字符串
 * @returns {number} 编辑距离
 */
function levenshteinDistance(str1: string, str2: string): number {
  const matrix: number[][] = [];

  for (let i = 0; i <= str2.length; i++) {
    matrix[i] = [i];
  }

  for (let j = 0; j <= str1.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }

  return matrix[str2.length][str1.length];
}

/**
 * 导出批注为JSON格式
 * @param {Annotation[]} annotations - 要导出的批注数组
 * @returns {ExportData} 导出数据对象
 */
export function exportAnnotationsToJSON(annotations: Annotation[]): ExportData {
  return {
    exportTime: new Date().toISOString(),
    version: '1.0.0',
    annotations: annotations.sort((a, b) => a.createdAt - b.createdAt)
  };
}

/**
 * 下载JSON文件
 * @param {ExportData} data - 要下载的数据
 * @param {string} filename - 文件名
 */
export function downloadJSON(data: ExportData, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * 获取默认高亮颜色
 * @returns {HighlightColor} 默认颜色
 */
export function getDefaultColor(): HighlightColor {
  return HighlightColor.YELLOW;
}

/**
 * 获取所有可用的高亮颜色
 * @returns {HighlightColor[]} 颜色数组
 */
export function getAvailableColors(): HighlightColor[] {
  return Object.values(HighlightColor);
}

/**
 * 验证批注数据的有效性
 * @param {unknown} data - 要验证的数据
 * @returns {data is Annotation} 是否为有效的批注数据
 */
export function isValidAnnotation(data: unknown): data is Annotation {
  if (!data || typeof data !== 'object') return false;
  
  const annotation = data as Partial<Annotation>;
  
  return (
    typeof annotation.id === 'string' &&
    typeof annotation.url === 'string' &&
    typeof annotation.text === 'string' &&
    typeof annotation.note === 'string' &&
    typeof annotation.createdAt === 'number' &&
    typeof annotation.updatedAt === 'number' &&
    annotation.anchor !== undefined &&
    typeof annotation.anchor.textHash === 'string' &&
    typeof annotation.anchor.prefix === 'string' &&
    typeof annotation.anchor.suffix === 'string' &&
    typeof annotation.anchor.position === 'number' &&
    typeof annotation.anchor.parentSelector === 'string' &&
    typeof annotation.anchor.textNodeIndex === 'number' &&
    typeof annotation.anchor.startOffset === 'number' &&
    typeof annotation.anchor.endOffset === 'number' &&
    Object.values(HighlightColor).includes(annotation.color as HighlightColor)
  );
}

/**
 * 防抖函数
 * @param {T} func - 要防抖的函数
 * @param {number} wait - 等待时间（毫秒）
 * @returns {(...args: Parameters<T>) => void} 防抖后的函数
 */
export function debounce<T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout> | null = null;
  
  return (...args: Parameters<T>): void => {
    if (timeout) {
      clearTimeout(timeout);
    }
    timeout = setTimeout(() => func(...args), wait);
  };
}

/**
 * 节流函数
 * @param {T} func - 要节流的函数
 * @param {number} limit - 限制时间（毫秒）
 * @returns {(...args: Parameters<T>) => void} 节流后的函数
 */
export function throttle<T extends (...args: unknown[]) => unknown>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle = false;
  
  return (...args: Parameters<T>): void => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => {
        inThrottle = false;
      }, limit);
    }
  };
}
