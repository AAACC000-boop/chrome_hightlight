/**
 * @file 文本锚点模块
 * @description 文本定位锚点的生成与恢复算法，包含4种渐进式匹配策略
 * @module shared/anchor
 */

import type { TextAnchor } from './types';

/**
 * 上下文窗口大小，用于模糊匹配文本
 */
const CONTEXT_WINDOW = 30;

/**
 * 文本相似度阈值（0-1）
 * 低于此阈值认为匹配失败
 */
const SIMILARITY_THRESHOLD = 0.7;

/**
 * 生成DOM元素的CSS选择器路径
 * 用于快速定位元素
 * @param {Node} element - DOM节点
 * @returns {string} CSS选择器路径
 */
export function getCssPath(element: Node): string {
  if (!(element instanceof Element)) {
    return getCssPath(element.parentNode as Node);
  }

  const path: string[] = [];
  let current: Element | null = element;

  while (current && current.nodeType === Node.ELEMENT_NODE) {
    let selector = current.tagName.toLowerCase();

    if (current.id) {
      selector += `#${current.id}`;
      path.unshift(selector);
      break;
    }

    const parent = current.parentElement;
    if (parent) {
      const siblings = Array.from(parent.children).filter(
        (child) => child.tagName === current!.tagName
      );
      if (siblings.length > 1) {
        const index = siblings.indexOf(current) + 1;
        selector += `:nth-of-type(${index})`;
      }
    }

    path.unshift(selector);
    current = current.parentElement;
  }

  return path.join(' > ');
}

/**
 * 根据CSS选择器路径查找DOM元素
 * @param {string} cssPath - CSS选择器路径
 * @returns {Element | null} 找到的元素，失败返回null
 */
export function findElementByCssPath(cssPath: string): Element | null {
  try {
    return document.querySelector(cssPath);
  } catch {
    return null;
  }
}

/**
 * 从Range创建文本锚点
 * 包含多种定位策略以提高恢复成功率
 * @param {Range} range - 文本选择范围
 * @returns {TextAnchor} 文本定位锚点
 */
export function createAnchorFromRange(range: Range): TextAnchor {
  const startContainer = range.startContainer;
  const textContent = startContainer.textContent || '';

  const fullText = range.toString();
  const occurrenceIndex = findOccurrenceIndex(
    startContainer,
    fullText,
    range.startOffset
  );

  const prefixStart = Math.max(0, range.startOffset - CONTEXT_WINDOW);
  const suffixEnd = Math.min(
    textContent.length,
    range.endOffset + CONTEXT_WINDOW
  );

  return {
    text: fullText,
    startOffset: range.startOffset,
    endOffset: range.endOffset,
    cssPath: getCssPath(startContainer.parentElement || startContainer),
    occurrenceIndex,
    prefixText: textContent.slice(prefixStart, range.startOffset),
    suffixText: textContent.slice(range.endOffset, suffixEnd)
  };
}

/**
 * 计算文本在父节点中的出现索引
 * 用于区分相同文本的不同出现位置
 */
function findOccurrenceIndex(
  container: Node,
  searchText: string,
  startOffset: number
): number {
  const textContent = container.textContent || '';
  let index = 0;
  let occurrence = 0;

  while ((index = textContent.indexOf(searchText, index)) !== -1) {
    if (index >= startOffset) {
      break;
    }
    occurrence++;
    index += searchText.length;
  }

  return occurrence;
}

/**
 * 根据锚点恢复Range
 * 使用多种策略尝试定位文本
 * @param {TextAnchor} anchor - 文本定位锚点
 * @returns {Range | null} 恢复的Range，失败返回null
 */
export function restoreRangeFromAnchor(anchor: TextAnchor): Range | null {
  const strategies = [
    restoreByExactOffset,
    restoreByCssPathAndSearch,
    restoreByFullTextSearch,
    restoreByFuzzyMatching
  ];

  for (const strategy of strategies) {
    const range = strategy(anchor);
    if (range) {
      return range;
    }
  }

  return null;
}

/**
 * 策略1：精确偏移量恢复（最快）
 */
function restoreByExactOffset(anchor: TextAnchor): Range | null {
  const element = findElementByCssPath(anchor.cssPath);
  if (!element) return null;

  const textNodes = getTextNodesInElement(element);

  for (const textNode of textNodes) {
    const text = textNode.textContent || '';
    if (
      text.length >= anchor.endOffset &&
      text.slice(anchor.startOffset, anchor.endOffset) === anchor.text
    ) {
      const range = document.createRange();
      range.setStart(textNode, anchor.startOffset);
      range.setEnd(textNode, anchor.endOffset);
      return range;
    }
  }

  return null;
}

/**
 * 策略2：在CSS路径内搜索文本
 */
function restoreByCssPathAndSearch(anchor: TextAnchor): Range | null {
  const element = findElementByCssPath(anchor.cssPath);
  if (!element) return null;

  return findTextInElement(element, anchor);
}

/**
 * 策略3：全文本搜索（DOM遍历）
 */
function restoreByFullTextSearch(anchor: TextAnchor): Range | null {
  return findTextInElement(document.body, anchor);
}

/**
 * 策略4：模糊匹配（基于上下文）
 */
function restoreByFuzzyMatching(anchor: TextAnchor): Range | null {
  const textNodes = getTextNodesInElement(document.body);

  let bestMatch: { node: Text; similarity: number; offset: number } | null = null;

  for (const textNode of textNodes) {
    const text = textNode.textContent || '';
    const results = findFuzzyMatches(text, anchor);

    for (const result of results) {
      if (!bestMatch || result.similarity > bestMatch.similarity) {
        bestMatch = { node: textNode, ...result };
      }
    }
  }

  if (bestMatch && bestMatch.similarity >= SIMILARITY_THRESHOLD) {
    const range = document.createRange();
    range.setStart(bestMatch.node, bestMatch.offset);
    range.setEnd(bestMatch.node, bestMatch.offset + anchor.text.length);
    return range;
  }

  return null;
}

/**
 * 在元素内查找文本
 */
function findTextInElement(element: Element, anchor: TextAnchor): Range | null {
  const textNodes = getTextNodesInElement(element);
  let occurrenceCount = 0;

  for (const textNode of textNodes) {
    const text = textNode.textContent || '';
    let searchIndex = 0;

    while ((searchIndex = text.indexOf(anchor.text, searchIndex)) !== -1) {
      if (occurrenceCount === anchor.occurrenceIndex) {
        const range = document.createRange();
        range.setStart(textNode, searchIndex);
        range.setEnd(textNode, searchIndex + anchor.text.length);
        return range;
      }
      occurrenceCount++;
      searchIndex += anchor.text.length;
    }
  }

  return null;
}

/**
 * 获取元素内的所有文本节点
 */
function getTextNodesInElement(element: Element): Text[] {
  const textNodes: Text[] = [];
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) => {
      if ((node.textContent || '').trim().length === 0) {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    }
  });

  let node: Node | null;
  while ((node = walker.nextNode())) {
    if (node instanceof Text) {
      textNodes.push(node);
    }
  }

  return textNodes;
}

/**
 * 查找模糊匹配
 * 使用简单的Levenshtein距离计算相似度
 */
function findFuzzyMatches(
  text: string,
  anchor: TextAnchor
): Array<{ similarity: number; offset: number }> {
  const matches: Array<{ similarity: number; offset: number }> = [];
  const searchLength = anchor.text.length;

  for (let i = 0; i <= text.length - searchLength; i++) {
    const substring = text.slice(i, i + searchLength);
    const similarity = calculateSimilarity(anchor.text, substring);

    if (similarity >= SIMILARITY_THRESHOLD * 0.8) {
      const prefixMatch = anchor.prefixText
        ? calculateSimilarity(
            anchor.prefixText,
            text.slice(Math.max(0, i - anchor.prefixText.length), i)
          )
        : 1;
      const suffixMatch = anchor.suffixText
        ? calculateSimilarity(
            anchor.suffixText,
            text.slice(i + searchLength, i + searchLength + anchor.suffixText.length)
          )
        : 1;

      const totalSimilarity = (similarity + prefixMatch + suffixMatch) / 3;
      matches.push({ similarity: totalSimilarity, offset: i });
    }
  }

  return matches.sort((a, b) => b.similarity - a.similarity);
}

/**
 * 计算两个字符串的相似度（0-1）
 * 使用Levenshtein编辑距离
 */
function calculateSimilarity(str1: string, str2: string): number {
  if (str1 === str2) return 1;
  if (str1.length === 0 || str2.length === 0) return 0;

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

  const maxLength = Math.max(str1.length, str2.length);
  return 1 - matrix[str2.length][str1.length] / maxLength;
}
