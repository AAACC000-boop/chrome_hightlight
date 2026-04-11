/**
 * @fileoverview 高亮模块
 * 负责创建、渲染和管理页面上的高亮元素
 */

import type { Annotation, HighlightElement } from '../shared/types.js';
import { locateTextByAnchor } from './anchor.js';

/**
 * 高亮类名前缀
 */
const HIGHLIGHT_CLASS_PREFIX = 'highlight-annotator-';

/**
 * 高亮数据集属性名
 */
const DATASET_ANNOTATION_ID = 'annotationId';

/**
 * 已渲染的高亮元素映射表
 */
const renderedHighlights: Map<string, HighlightElement> = new Map();

/**
 * 创建高亮元素
 * @param {Annotation} annotation - 批注数据
 * @returns {boolean} 是否成功创建
 */
export function createHighlight(annotation: Annotation): boolean {
  if (renderedHighlights.has(annotation.id)) {
    removeHighlight(annotation.id);
  }
  
  const location = locateTextByAnchor(annotation.anchor);
  if (!location) {
    console.warn('Could not locate text for annotation:', annotation.id);
    return false;
  }
  
  const { node, startOffset, endOffset } = location;
  const range = document.createRange();
  
  try {
    range.setStart(node, startOffset);
    range.setEnd(node, endOffset);
  } catch (error) {
    console.error('Failed to create range:', error);
    return false;
  }
  
  const highlightSpan = document.createElement('span');
  highlightSpan.className = `${HIGHLIGHT_CLASS_PREFIX}mark`;
  highlightSpan.style.backgroundColor = annotation.color;
  highlightSpan.style.cursor = 'pointer';
  highlightSpan.dataset[DATASET_ANNOTATION_ID] = annotation.id;
  
  if (annotation.note) {
    highlightSpan.title = annotation.note;
    highlightSpan.classList.add(`${HIGHLIGHT_CLASS_PREFIX}with-note`);
  }
  
  try {
    range.surroundContents(highlightSpan);
  } catch (error) {
    return createHighlightForComplexRange(range, annotation, highlightSpan);
  }
  
  addHighlightEventListeners(highlightSpan, annotation);
  
  renderedHighlights.set(annotation.id, {
    id: annotation.id,
    element: highlightSpan,
    annotation
  });
  
  return true;
}

/**
 * 为复杂范围创建高亮（跨多个节点的情况）
 * @param {Range} range - 文本范围
 * @param {Annotation} annotation - 批注数据
 * @param {HTMLSpanElement} highlightSpan - 高亮元素
 * @returns {boolean} 是否成功创建
 */
function createHighlightForComplexRange(
  range: Range,
  annotation: Annotation,
  highlightSpan: HTMLSpanElement
): boolean {
  const contents = range.extractContents();
  
  if (!contents.hasChildNodes()) {
    return false;
  }
  
  highlightSpan.appendChild(contents);
  
  try {
    range.insertNode(highlightSpan);
  } catch (error) {
    console.error('Failed to insert highlight:', error);
    return false;
  }
  
  addHighlightEventListeners(highlightSpan, annotation);
  
  renderedHighlights.set(annotation.id, {
    id: annotation.id,
    element: highlightSpan,
    annotation
  });
  
  return true;
}

/**
 * 为高亮元素添加事件监听器
 * @param {HTMLElement} element - 高亮元素
 * @param {Annotation} annotation - 批注数据
 */
function addHighlightEventListeners(element: HTMLElement, annotation: Annotation): void {
  element.addEventListener('click', (event) => {
    event.stopPropagation();
    showHighlightTooltip(element, annotation);
  });
  
  element.addEventListener('mouseenter', () => {
    element.style.filter = 'brightness(0.9)';
  });
  
  element.addEventListener('mouseleave', () => {
    element.style.filter = '';
  });
}

/**
 * 显示高亮提示框
 * @param {HTMLElement} element - 高亮元素
 * @param {Annotation} annotation - 批注数据
 */
function showHighlightTooltip(element: HTMLElement, annotation: Annotation): void {
  removeExistingTooltip();
  
  const tooltip = document.createElement('div');
  tooltip.className = `${HIGHLIGHT_CLASS_PREFIX}tooltip`;
  tooltip.innerHTML = `
    <div class="${HIGHLIGHT_CLASS_PREFIX}tooltip-content">
      <div class="${HIGHLIGHT_CLASS_PREFIX}tooltip-text">${escapeHtml(annotation.text)}</div>
      ${annotation.note ? `<div class="${HIGHLIGHT_CLASS_PREFIX}tooltip-note">备注: ${escapeHtml(annotation.note)}</div>` : ''}
      <div class="${HIGHLIGHT_CLASS_PREFIX}tooltip-actions">
        <button class="${HIGHLIGHT_CLASS_PREFIX}btn-edit">编辑</button>
        <button class="${HIGHLIGHT_CLASS_PREFIX}btn-delete">删除</button>
      </div>
    </div>
  `;
  
  document.body.appendChild(tooltip);
  
  const rect = element.getBoundingClientRect();
  tooltip.style.position = 'fixed';
  tooltip.style.left = `${rect.left}px`;
  tooltip.style.top = `${rect.bottom + 5}px`;
  tooltip.style.zIndex = '10000';
  
  const editBtn = tooltip.querySelector(`.${HIGHLIGHT_CLASS_PREFIX}btn-edit`);
  const deleteBtn = tooltip.querySelector(`.${HIGHLIGHT_CLASS_PREFIX}btn-delete`);
  
  editBtn?.addEventListener('click', () => {
    dispatchHighlightEvent('edit', annotation);
    removeExistingTooltip();
  });
  
  deleteBtn?.addEventListener('click', () => {
    dispatchHighlightEvent('delete', annotation);
    removeExistingTooltip();
  });
  
  setTimeout(() => {
    document.addEventListener('click', removeTooltipOnClickOutside);
  }, 0);
}

/**
 * 移除现有的提示框
 */
function removeExistingTooltip(): void {
  const existingTooltip = document.querySelector(`.${HIGHLIGHT_CLASS_PREFIX}tooltip`);
  if (existingTooltip) {
    existingTooltip.remove();
  }
  document.removeEventListener('click', removeTooltipOnClickOutside);
}

/**
 * 点击外部时移除提示框
 * @param {MouseEvent} event - 点击事件
 */
function removeTooltipOnClickOutside(event: MouseEvent): void {
  const tooltip = document.querySelector(`.${HIGHLIGHT_CLASS_PREFIX}tooltip`);
  if (tooltip && !tooltip.contains(event.target as Node)) {
    removeExistingTooltip();
  }
}

/**
 * 分发高亮事件
 * @param {'edit' | 'delete'} action - 动作类型
 * @param {Annotation} annotation - 批注数据
 */
function dispatchHighlightEvent(action: 'edit' | 'delete', annotation: Annotation): void {
  const event = new CustomEvent('highlight-annotator-action', {
    detail: { action, annotation }
  });
  document.dispatchEvent(event);
}

/**
 * 移除高亮
 * @param {string} id - 高亮ID
 * @returns {boolean} 是否成功移除
 */
export function removeHighlight(id: string): boolean {
  const highlight = renderedHighlights.get(id);
  if (!highlight) return false;
  
  const element = highlight.element;
  const parent = element.parentNode;
  
  if (parent) {
    while (element.firstChild) {
      parent.insertBefore(element.firstChild, element);
    }
    parent.removeChild(element);
    parent.normalize();
  }
  
  renderedHighlights.delete(id);
  return true;
}

/**
 * 更新高亮样式
 * @param {string} id - 高亮ID
 * @param {Partial<Pick<Annotation, 'color' | 'note'>>} updates - 更新内容
 * @returns {boolean} 是否成功更新
 */
export function updateHighlight(
  id: string,
  updates: Partial<Pick<Annotation, 'color' | 'note'>>
): boolean {
  const highlight = renderedHighlights.get(id);
  if (!highlight) return false;
  
  const element = highlight.element;
  
  if (updates.color !== undefined) {
    element.style.backgroundColor = updates.color;
    highlight.annotation.color = updates.color;
  }
  
  if (updates.note !== undefined) {
    highlight.annotation.note = updates.note;
    element.title = updates.note;
    
    if (updates.note) {
      element.classList.add(`${HIGHLIGHT_CLASS_PREFIX}with-note`);
    } else {
      element.classList.remove(`${HIGHLIGHT_CLASS_PREFIX}with-note`);
    }
  }
  
  return true;
}

/**
 * 恢复页面上的所有高亮
 * @param {Annotation[]} annotations - 批注数组
 * @returns {{ success: number; failed: number }} 恢复统计
 */
export function restoreHighlights(annotations: Annotation[]): { success: number; failed: number } {
  clearAllHighlights();
  
  let success = 0;
  let failed = 0;
  
  for (const annotation of annotations) {
    if (createHighlight(annotation)) {
      success++;
    } else {
      failed++;
    }
  }
  
  return { success, failed };
}

/**
 * 清除所有高亮
 */
export function clearAllHighlights(): void {
  const ids = Array.from(renderedHighlights.keys());
  for (const id of ids) {
    removeHighlight(id);
  }
}

/**
 * 获取已渲染的高亮数量
 * @returns {number} 高亮数量
 */
export function getRenderedHighlightCount(): number {
  return renderedHighlights.size;
}

/**
 * 检查文本是否已经被高亮
 * @param {string} text - 文本内容
 * @returns {boolean} 是否已高亮
 */
export function isTextHighlighted(text: string): boolean {
  for (const highlight of renderedHighlights.values()) {
    if (highlight.annotation.text === text) {
      return true;
    }
  }
  return false;
}

/**
 * HTML转义
 * @param {string} text - 原始文本
 * @returns {string} 转义后的文本
 */
function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * 注入高亮样式
 */
export function injectHighlightStyles(): void {
  if (document.getElementById(`${HIGHLIGHT_CLASS_PREFIX}styles`)) {
    return;
  }
  
  const style = document.createElement('style');
  style.id = `${HIGHLIGHT_CLASS_PREFIX}styles`;
  style.textContent = `
    .${HIGHLIGHT_CLASS_PREFIX}mark {
      border-radius: 2px;
      padding: 1px 0;
      transition: filter 0.2s ease;
    }
    
    .${HIGHLIGHT_CLASS_PREFIX}with-note {
      border-bottom: 2px dashed #666;
    }
    
    .${HIGHLIGHT_CLASS_PREFIX}tooltip {
      background: white;
      border: 1px solid #ddd;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      padding: 12px;
      max-width: 300px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 14px;
      line-height: 1.5;
    }
    
    .${HIGHLIGHT_CLASS_PREFIX}tooltip-content {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    
    .${HIGHLIGHT_CLASS_PREFIX}tooltip-text {
      color: #333;
      font-style: italic;
      border-left: 3px solid #2196F3;
      padding-left: 8px;
    }
    
    .${HIGHLIGHT_CLASS_PREFIX}tooltip-note {
      color: #666;
      font-size: 13px;
    }
    
    .${HIGHLIGHT_CLASS_PREFIX}tooltip-actions {
      display: flex;
      gap: 8px;
      margin-top: 8px;
    }
    
    .${HIGHLIGHT_CLASS_PREFIX}tooltip-actions button {
      padding: 6px 12px;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-size: 12px;
      transition: background-color 0.2s;
    }
    
    .${HIGHLIGHT_CLASS_PREFIX}btn-edit {
      background-color: #2196F3;
      color: white;
    }
    
    .${HIGHLIGHT_CLASS_PREFIX}btn-edit:hover {
      background-color: #1976D2;
    }
    
    .${HIGHLIGHT_CLASS_PREFIX}btn-delete {
      background-color: #f44336;
      color: white;
    }
    
    .${HIGHLIGHT_CLASS_PREFIX}btn-delete:hover {
      background-color: #d32f2f;
    }
  `;
  
  document.head.appendChild(style);
}
