/**
 * @fileoverview 文本锚点模块
 * 负责创建和解析文本位置锚点，支持页面内容变化时的模糊匹配
 */

import type { TextAnchor, SelectionInfo } from '../shared/types.js';
import {
  hashText,
  getTextPrefix,
  getTextSuffix,
  generateSelector,
  findElementBySelector,
  calculatePosition,
  getTextNodeIndex,
  getTextNodeByIndex,
  fuzzyMatchText
} from '../shared/utils.js';

/**
 * 从选择范围创建文本锚点
 * @param {SelectionInfo} selection - 选择信息
 * @returns {TextAnchor} 文本锚点
 */
export function createAnchorFromSelection(selection: SelectionInfo): TextAnchor {
  const { text, textNode, startOffset, endOffset } = selection;
  const parentElement = textNode.parentElement;
  
  if (!parentElement) {
    throw new Error('Text node has no parent element');
  }
  
  return {
    textHash: hashText(text),
    prefix: getTextPrefix(text),
    suffix: getTextSuffix(text),
    position: calculatePosition(textNode),
    parentSelector: generateSelector(parentElement),
    textNodeIndex: getTextNodeIndex(parentElement, textNode),
    startOffset,
    endOffset
  };
}

/**
 * 尝试通过锚点定位文本节点
 * @param {TextAnchor} anchor - 文本锚点
 * @returns {{ node: Text; startOffset: number; endOffset: number } | null} 定位结果
 */
export function locateTextByAnchor(
  anchor: TextAnchor
): { node: Text; startOffset: number; endOffset: number } | null {
  const result = locateBySelector(anchor);
  if (result) return result;
  
  const fuzzyResult = locateByFuzzyMatch(anchor);
  if (fuzzyResult) return fuzzyResult;
  
  return locateByPosition(anchor);
}

/**
 * 通过选择器精确定位
 * @param {TextAnchor} anchor - 文本锚点
 * @returns {{ node: Text; startOffset: number; endOffset: number } | null} 定位结果
 */
function locateBySelector(
  anchor: TextAnchor
): { node: Text; startOffset: number; endOffset: number } | null {
  const parent = findElementBySelector(anchor.parentSelector);
  if (!parent) return null;
  
  const textNode = getTextNodeByIndex(parent, anchor.textNodeIndex);
  if (!textNode) return null;
  
  const nodeText = textNode.textContent || '';
  const expectedText = nodeText.substring(anchor.startOffset, anchor.endOffset);
  
  if (hashText(expectedText) === anchor.textHash) {
    return {
      node: textNode,
      startOffset: anchor.startOffset,
      endOffset: anchor.endOffset
    };
  }
  
  const adjustedOffsets = adjustOffsets(nodeText, anchor);
  if (adjustedOffsets) {
    return {
      node: textNode,
      startOffset: adjustedOffsets.start,
      endOffset: adjustedOffsets.end
    };
  }
  
  return null;
}

/**
 * 通过模糊匹配定位
 * @param {TextAnchor} anchor - 文本锚点
 * @returns {{ node: Text; startOffset: number; endOffset: number } | null} 定位结果
 */
function locateByFuzzyMatch(
  anchor: TextAnchor
): { node: Text; startOffset: number; endOffset: number } | null {
  const parent = findElementBySelector(anchor.parentSelector);
  if (!parent) {
    return searchInDocument(anchor);
  }
  
  const walker = document.createTreeWalker(
    parent,
    NodeFilter.SHOW_TEXT,
    null
  );
  
  let node: Node | null;
  while ((node = walker.nextNode()) !== null) {
    const textNode = node as Text;
    const result = findTextInNode(textNode, anchor);
    if (result) return result;
  }
  
  return null;
}

/**
 * 在整个文档中搜索
 * @param {TextAnchor} anchor - 文本锚点
 * @returns {{ node: Text; startOffset: number; endOffset: number } | null} 定位结果
 */
function searchInDocument(
  anchor: TextAnchor
): { node: Text; startOffset: number; endOffset: number } | null {
  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
    null
  );
  
  let node: Node | null;
  while ((node = walker.nextNode()) !== null) {
    const textNode = node as Text;
    const result = findTextInNode(textNode, anchor);
    if (result) return result;
  }
  
  return null;
}

/**
 * 在单个文本节点中查找文本
 * @param {Text} textNode - 文本节点
 * @param {TextAnchor} anchor - 文本锚点
 * @returns {{ node: Text; startOffset: number; endOffset: number } | null} 定位结果
 */
function findTextInNode(
  textNode: Text,
  anchor: TextAnchor
): { node: Text; startOffset: number; endOffset: number } | null {
  const nodeText = textNode.textContent || '';
  
  const index = nodeText.indexOf(anchor.prefix);
  if (index !== -1) {
    const endIndex = nodeText.indexOf(anchor.suffix, index + anchor.prefix.length);
    if (endIndex !== -1) {
      const matchedText = nodeText.substring(index, endIndex + anchor.suffix.length);
      if (fuzzyMatchText(matchedText, anchor.prefix + anchor.suffix)) {
        return {
          node: textNode,
          startOffset: index,
          endOffset: endIndex + anchor.suffix.length
        };
      }
    }
  }
  
  const exactIndex = nodeText.indexOf(anchor.prefix + anchor.suffix);
  if (exactIndex !== -1) {
    const fullText = anchor.prefix + anchor.suffix;
    return {
      node: textNode,
      startOffset: exactIndex,
      endOffset: exactIndex + fullText.length
    };
  }
  
  return null;
}

/**
 * 通过位置信息定位
 * @param {TextAnchor} anchor - 文本锚点
 * @returns {{ node: Text; startOffset: number; endOffset: number } | null} 定位结果
 */
function locateByPosition(
  anchor: TextAnchor
): { node: Text; startOffset: number; endOffset: number } | null {
  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT,
    null
  );
  
  let currentPosition = 0;
  let node: Node | null;
  
  while ((node = walker.nextNode()) !== null) {
    const textNode = node as Text;
    const nodeLength = textNode.textContent?.length || 0;
    
    if (currentPosition <= anchor.position && 
        anchor.position < currentPosition + nodeLength) {
      const result = findTextInNode(textNode, anchor);
      if (result) return result;
    }
    
    currentPosition += nodeLength;
  }
  
  return null;
}

/**
 * 调整偏移量以适应文本变化
 * @param {string} nodeText - 节点文本
 * @param {TextAnchor} anchor - 文本锚点
 * @returns {{ start: number; end: number } | null} 调整后的偏移量
 */
function adjustOffsets(
  nodeText: string,
  anchor: TextAnchor
): { start: number; end: number } | null {
  const prefixIndex = nodeText.indexOf(anchor.prefix);
  if (prefixIndex === -1) return null;
  
  const suffixIndex = nodeText.indexOf(anchor.suffix, prefixIndex + anchor.prefix.length);
  if (suffixIndex === -1) return null;
  
  return {
    start: prefixIndex,
    end: suffixIndex + anchor.suffix.length
  };
}

/**
 * 验证锚点是否仍然有效
 * @param {TextAnchor} anchor - 文本锚点
 * @returns {boolean} 是否有效
 */
export function isAnchorValid(anchor: TextAnchor): boolean {
  const result = locateTextByAnchor(anchor);
  return result !== null;
}

/**
 * 获取锚点的可读描述
 * @param {TextAnchor} anchor - 文本锚点
 * @returns {string} 描述文本
 */
export function getAnchorDescription(anchor: TextAnchor): string {
  const preview = anchor.prefix.slice(-20) + anchor.suffix.slice(0, 20);
  return `位置: ${anchor.position}, 文本: "${preview}"`;
}
