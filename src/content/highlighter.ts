/**
 * @file 高亮渲染器模块
 * @description 负责在DOM中渲染和移除高亮标记，管理高亮元素
 * @module content/highlighter
 */

import type { Annotation } from '../shared/types';

const HIGHLIGHT_CLASS = 'annotation-highlight';
const HIGHLIGHT_ID_ATTR = 'data-annotation-id';

/**
 * 高亮渲染器类
 * 负责在DOM中渲染和移除高亮标记
 */
export class Highlighter {
  private highlightedRanges: Map<string, { elements: HTMLElement[] }> = new Map();

  /**
   * 高亮Range并返回创建的DOM元素
   * @param {Range} range - 要高亮的文本范围
   * @param {Annotation} annotation - 批注对象
   * @returns {HTMLElement[]} 创建的高亮元素数组
   */
  highlightRange(
    range: Range,
    annotation: Annotation
  ): HTMLElement[] {
    const elements: HTMLElement[] = [];

    try {
      const contents = range.extractContents();
      const highlight = document.createElement('span');
      highlight.className = HIGHLIGHT_CLASS;
      highlight.setAttribute(HIGHLIGHT_ID_ATTR, annotation.id);
      highlight.style.backgroundColor = annotation.highlightColor;
      highlight.setAttribute(
        'data-has-note',
        annotation.note.length > 0 ? 'true' : 'false'
      );
      highlight.appendChild(contents);
      range.insertNode(highlight);
      elements.push(highlight);
    } catch (e) {
      console.error('Failed to highlight range:', e);
      return [];
    }

    this.highlightedRanges.set(annotation.id, { elements });
    return elements;
  }

  /**
   * 移除指定批注的高亮
   */
  removeHighlight(annotationId: string): void {
    const highlighted = this.highlightedRanges.get(annotationId);
    if (!highlighted) return;

    for (const element of highlighted.elements) {
      try {
        const parent = element.parentNode;
        if (parent) {
          while (element.firstChild) {
            parent.insertBefore(element.firstChild, element);
          }
          parent.removeChild(element);
          parent.normalize();
        }
      } catch (e) {
        console.error('Failed to remove highlight:', e);
      }
    }

    this.highlightedRanges.delete(annotationId);
  }

  /**
   * 更新批注的高亮颜色或备注
   * @param {Annotation} annotation - 批注对象
   */
  updateHighlight(annotation: Annotation): void {
    const highlighted = this.highlightedRanges.get(annotation.id);
    if (!highlighted) return;

    for (const element of highlighted.elements) {
      element.style.backgroundColor = annotation.highlightColor;
      element.setAttribute(
        'data-has-note',
        annotation.note.length > 0 ? 'true' : 'false'
      );
    }
  }

  /**
   * 根据批注ID获取高亮元素
   * @param {string} annotationId - 批注ID
   * @returns {HTMLElement[]} 高亮元素数组
   */
  getHighlightElements(annotationId: string): HTMLElement[] {
    const highlighted = this.highlightedRanges.get(annotationId);
    return highlighted ? highlighted.elements : [];
  }

  /**
   * 清除所有高亮
   */
  clearAll(): void {
    for (const annotationId of this.highlightedRanges.keys()) {
      this.removeHighlight(annotationId);
    }
  }

  /**
   * 检查节点是否为高亮元素
   * @param {Element} element - DOM元素
   * @returns {boolean} 是否为高亮元素
   */
  static isHighlightElement(element: Element): boolean {
    return element.classList.contains(HIGHLIGHT_CLASS);
  }

  /**
   * 从元素获取批注ID
   * @param {Element} element - 高亮元素
   * @returns {string | null} 批注ID，失败返回null
   */
  static getAnnotationIdFromElement(element: Element): string | null {
    return element.getAttribute(HIGHLIGHT_ID_ATTR);
  }
}

export const highlighter = new Highlighter();
