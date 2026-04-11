/**
 * @file 选择工具栏模块
 * @description 用户选中文本后弹出的操作条，提供高亮、备注、删除功能
 * @module content/toolbar
 */

import { HIGHLIGHT_COLORS, type HighlightColor } from '../shared/types';

/**
 * 工具栏回调接口
 */
export interface ToolbarCallbacks {
  onHighlight: (color: HighlightColor) => void;
  onAddNote: () => void;
  onDelete: () => void;
}

/**
 * 选择工具栏
 * 用户选中文本后弹出的操作条
 */
export class SelectionToolbar {
  private container: HTMLElement | null = null;
  private selectedColor: HighlightColor = HIGHLIGHT_COLORS[0];
  private callbacks: ToolbarCallbacks | null = null;
  private isVisible = false;

  /**
   * 渲染并显示工具栏
   * @param {DOMRect} rect - 选中文本的位置矩形
   * @param {ToolbarCallbacks} callbacks - 回调函数集合
   * @param {boolean} showDelete - 是否显示删除按钮
   */
  show(rect: DOMRect, callbacks: ToolbarCallbacks, showDelete: boolean = false): void {
    this.callbacks = callbacks;
    this.remove();

    this.container = document.createElement('div');
    this.container.className = 'annotation-toolbar';

    this.renderColorButtons();
    this.renderActionButtons(showDelete);

    document.body.appendChild(this.container);
    this.position(rect);
    this.isVisible = true;
  }

  /**
   * 定位工具栏到合适位置（不超出视口）
   * @param {DOMRect} rect - 选中文本的位置矩形
   */
  private position(rect: DOMRect): void {
    if (!this.container) return;

    const toolbarRect = this.container.getBoundingClientRect();
    let left = rect.left + (rect.width - toolbarRect.width) / 2;
    let top = rect.bottom + 8;

    if (left < 8) left = 8;
    if (left + toolbarRect.width > window.innerWidth - 8) {
      left = window.innerWidth - toolbarRect.width - 8;
    }
    if (top + toolbarRect.height > window.innerHeight - 8) {
      top = rect.top - toolbarRect.height - 8;
    }

    this.container.style.left = `${left + window.scrollX}px`;
    this.container.style.top = `${top + window.scrollY}px`;
  }

  /**
   * 渲染颜色选择按钮
   */
  private renderColorButtons(): void {
    if (!this.container) return;

    const colorContainer = document.createElement('div');
    colorContainer.style.display = 'flex';
    colorContainer.style.gap = '4px';
    colorContainer.style.padding = '0 4px';
    colorContainer.style.borderRight = '1px solid #eee';
    colorContainer.style.marginRight = '4px';

    for (const color of HIGHLIGHT_COLORS) {
      const colorBtn = document.createElement('div');
      colorBtn.className = 'annotation-toolbar-color';
      colorBtn.style.backgroundColor = color;
      if (color === this.selectedColor) {
        colorBtn.classList.add('active');
      }
      colorBtn.addEventListener('click', () => {
        this.selectedColor = color;
        this.updateColorSelection();
        this.callbacks?.onHighlight(color);
      });
      colorContainer.appendChild(colorBtn);
    }

    this.container.appendChild(colorContainer);
  }

  /**
   * 渲染操作按钮（备注、删除）
   * @param {boolean} showDelete - 是否显示删除按钮
   */
  private renderActionButtons(showDelete: boolean): void {
    if (!this.container) return;

    const noteBtn = document.createElement('button');
    noteBtn.className = 'annotation-toolbar-btn';
    noteBtn.textContent = '📝 添加备注';
    noteBtn.addEventListener('click', () => {
      this.callbacks?.onAddNote();
    });
    this.container.appendChild(noteBtn);

    if (showDelete) {
      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'annotation-toolbar-btn danger';
      deleteBtn.textContent = '🗑️ 删除';
      deleteBtn.addEventListener('click', () => {
        this.callbacks?.onDelete();
      });
      this.container.appendChild(deleteBtn);
    }
  }

  /**
   * 更新颜色选中状态的视觉显示
   */
  private updateColorSelection(): void {
    if (!this.container) return;
    const colorBtns = this.container.querySelectorAll('.annotation-toolbar-color');
    colorBtns.forEach((btn) => {
      const el = btn as HTMLElement;
      if (el.style.backgroundColor === this.selectedColor) {
        el.classList.add('active');
      } else {
        el.classList.remove('active');
      }
    });
  }

  /**
   * 获取当前选中的颜色
   * @returns {HighlightColor} 选中的高亮颜色
   */
  getSelectedColor(): HighlightColor {
    return this.selectedColor;
  }

  /**
   * 移除并隐藏工具栏
   */
  remove(): void {
    if (this.container) {
      this.container.remove();
      this.container = null;
    }
    this.isVisible = false;
  }

  /**
   * 检查工具栏是否可见
   * @returns {boolean} 工具栏可见状态
   */
  get visible(): boolean {
    return this.isVisible;
  }
}

export const selectionToolbar = new SelectionToolbar();
