/**
 * @file 备注编辑器模块
 * @description 提供备注输入编辑器和悬浮提示功能
 * @module content/noteEditor
 */

/**
 * 备注编辑器回调接口
 */
export interface NoteEditorCallbacks {
  onSave: (note: string) => void;
  onCancel: () => void;
}

/**
 * 备注输入编辑器
 */
export class NoteEditor {
  private container: HTMLElement | null = null;
  private callbacks: NoteEditorCallbacks | null = null;
  private textarea: HTMLTextAreaElement | null = null;

  /**
   * 显示备注编辑器
   * @param {DOMRect} rect - 选中文本的位置矩形
   * @param {string} initialNote - 初始备注内容
   * @param {NoteEditorCallbacks} callbacks - 回调函数集合
   */
  show(rect: DOMRect, initialNote: string, callbacks: NoteEditorCallbacks): void {
    this.callbacks = callbacks;
    this.remove();

    this.container = document.createElement('div');
    this.container.className = 'annotation-note-input';

    this.textarea = document.createElement('textarea');
    this.textarea.placeholder = '输入备注内容...';
    this.textarea.value = initialNote;

    const actions = document.createElement('div');
    actions.className = 'annotation-note-input-actions';

    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'annotation-toolbar-btn';
    cancelBtn.textContent = '取消';
    cancelBtn.addEventListener('click', () => {
      this.callbacks?.onCancel();
    });

    const saveBtn = document.createElement('button');
    saveBtn.className = 'annotation-toolbar-btn primary';
    saveBtn.textContent = '保存';
    saveBtn.addEventListener('click', () => {
      this.callbacks?.onSave(this.textarea?.value || '');
    });

    actions.appendChild(cancelBtn);
    actions.appendChild(saveBtn);
    this.container.appendChild(this.textarea);
    this.container.appendChild(actions);

    document.body.appendChild(this.container);
    this.position(rect);
    this.textarea.focus();
  }

  /**
   * 定位编辑器
   */
  private position(rect: DOMRect): void {
    if (!this.container) return;

    const editorRect = this.container.getBoundingClientRect();
    let left = rect.left + (rect.width - editorRect.width) / 2;
    let top = rect.bottom + 8;

    if (left < 8) left = 8;
    if (left + editorRect.width > window.innerWidth - 8) {
      left = window.innerWidth - editorRect.width - 8;
    }
    if (top + editorRect.height > window.innerHeight - 8) {
      top = rect.top - editorRect.height - 8;
    }

    this.container.style.left = `${left + window.scrollX}px`;
    this.container.style.top = `${top + window.scrollY}px`;
  }

  /**
   * 移除并隐藏备注编辑器
   */
  remove(): void {
    if (this.container) {
      this.container.remove();
      this.container = null;
    }
  }
}

/**
 * 备注悬浮提示
 */
export class NoteTooltip {
  private container: HTMLElement | null = null;
  private hideTimeout: number | null = null;

  /**
   * 显示备注悬浮提示
   * @param {DOMRect} rect - 高亮元素的位置矩形
   * @param {string} note - 备注内容
   */
  show(rect: DOMRect, note: string): void {
    this.clearHideTimeout();
    this.remove();

    this.container = document.createElement('div');
    this.container.className = 'annotation-note-tooltip';

    const header = document.createElement('div');
    header.className = 'annotation-note-tooltip-header';
    header.textContent = '💡 备注';

    const content = document.createElement('div');
    content.className = 'annotation-note-tooltip-content';
    content.textContent = note;

    this.container.appendChild(header);
    this.container.appendChild(content);

    document.body.appendChild(this.container);
    this.position(rect);
  }

  /**
   * 定位提示框到合适位置
   * @param {DOMRect} rect - 高亮元素的位置矩形
   */
  private position(rect: DOMRect): void {
    if (!this.container) return;

    const tooltipRect = this.container.getBoundingClientRect();
    let left = rect.left;
    let top = rect.bottom + 8;

    if (left + tooltipRect.width > window.innerWidth - 8) {
      left = window.innerWidth - tooltipRect.width - 8;
    }
    if (top + tooltipRect.height > window.innerHeight - 8) {
      top = rect.top - tooltipRect.height - 8;
    }

    this.container.style.left = `${left + window.scrollX}px`;
    this.container.style.top = `${top + window.scrollY}px`;
  }

  /**
   * 延迟隐藏提示
   * @param {number} delay - 延迟毫秒数，默认300ms
   */
  hideWithDelay(delay: number = 300): void {
    this.hideTimeout = window.setTimeout(() => {
      this.remove();
    }, delay);
  }

  /**
   * 清除延迟隐藏计时器
   */
  clearHideTimeout(): void {
    if (this.hideTimeout) {
      clearTimeout(this.hideTimeout);
      this.hideTimeout = null;
    }
  }

  /**
   * 立即移除并隐藏悬浮提示
   */
  remove(): void {
    this.clearHideTimeout();
    if (this.container) {
      this.container.remove();
      this.container = null;
    }
  }
}

export const noteEditor = new NoteEditor();
export const noteTooltip = new NoteTooltip();
