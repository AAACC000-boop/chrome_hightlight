/**
 * @file Content主控制器
 * @description 协调文本选择、高亮渲染、批注存储和恢复的核心控制器
 * @module content/controller
 */

import {
  MessageType,
  type Message,
  createAnchorFromRange,
  restoreRangeFromAnchor,
  generateId,
  sendMessage,
  isValidSelection,
  isGetAnnotationsByUrlResponse,
  isSaveAnnotationResponse,
  isDeleteAnnotationResponse,
  type Annotation,
  type HighlightColor
} from '../shared';
import { highlighter } from './highlighter';
import { selectionToolbar } from './toolbar';
import { noteEditor, noteTooltip } from './noteEditor';

/**
 * Content Script 主控制器类
 * 协调文本选择、高亮、批注存储和恢复
 */
export class ContentController {
  private currentRange: Range | null = null;
  private currentSelectionAnnotation: Annotation | null = null;
  private loadedAnnotations: Map<string, Annotation> = new Map();

  /**
   * 初始化控制器
   * 设置事件监听并恢复已保存的批注
   * @returns {Promise<void>}
   */
  async init(): Promise<void> {
    this.setupEventListeners();
    await this.restoreAnnotations();
    console.log('[Annotation Extension] Content script initialized');
  }

  /**
   * 设置DOM事件监听器
   */
  private setupEventListeners(): void {
    document.addEventListener('mouseup', this.handleSelection.bind(this));
    document.addEventListener('mousedown', this.handleDocumentClick.bind(this));
    document.addEventListener('mouseover', this.handleHighlightHover.bind(this));
    document.addEventListener('mouseout', this.handleHighlightMouseOut.bind(this));
    document.addEventListener('click', this.handleHighlightClick.bind(this));
  }

  /**
   * 处理文本选择事件
   * @param {MouseEvent} e - 鼠标事件对象
   */
  private handleSelection(e: MouseEvent): void {
    window.setTimeout(() => {
      const selection = window.getSelection();
      if (!selection || !isValidSelection(selection)) {
        this.hideToolbarIfNotTarget(e.target as Node);
        return;
      }

      this.currentRange = selection.getRangeAt(0).cloneRange();
      const rect = this.currentRange.getBoundingClientRect();

      const existingAnnotation = this.getAnnotationFromRange(this.currentRange);

      selectionToolbar.show(
        rect,
        {
          onHighlight: this.handleHighlight.bind(this),
          onAddNote: this.handleAddNote.bind(this),
          onDelete: this.handleDelete.bind(this)
        },
        !!existingAnnotation
      );

      this.currentSelectionAnnotation = existingAnnotation;
    }, 10);
  }

  /**
   * 从Range获取已存在的批注
   * @param {Range} range - 文本选择范围
   * @returns {Annotation | null} 找到的批注，未找到返回null
   */
  private getAnnotationFromRange(range: Range): Annotation | null {
    const container = range.commonAncestorContainer;
    const highlightEl = (container instanceof Element
      ? container
      : container.parentElement
    )?.closest('.annotation-highlight');

    if (highlightEl) {
      const id = highlightEl.getAttribute('data-annotation-id');
      if (id) {
        return this.loadedAnnotations.get(id) || null;
      }
    }
    return null;
  }

  /**
   * 处理高亮操作
   * @param {HighlightColor} color - 高亮颜色
   * @returns {Promise<void>}
   */
  private async handleHighlight(color: HighlightColor): Promise<void> {
    if (!this.currentRange) return;

    const annotation = this.currentSelectionAnnotation || {
      id: generateId(),
      url: window.location.href,
      text: this.currentRange.toString(),
      anchor: createAnchorFromRange(this.currentRange),
      highlightColor: color,
      note: '',
      createdAt: Date.now()
    };

    annotation.highlightColor = color;

    if (this.currentSelectionAnnotation) {
      highlighter.updateHighlight(annotation);
    } else {
      highlighter.highlightRange(this.currentRange, annotation);
    }

    const response = await sendMessage<Message>({
      type: MessageType.SAVE_ANNOTATION,
      payload: annotation
    });

    if (isSaveAnnotationResponse(response)) {
      this.loadedAnnotations.set(annotation.id, response.payload.annotation);
    }

    selectionToolbar.remove();
    window.getSelection()?.removeAllRanges();
  }

  /**
   * 处理添加备注
   */
  private handleAddNote(): void {
    if (!this.currentRange) return;

    const rect = this.currentRange.getBoundingClientRect();
    const initialNote = this.currentSelectionAnnotation?.note || '';
    const isEditingExisting = !!this.currentSelectionAnnotation;
    const tempAnnotationId = this.currentSelectionAnnotation?.id || null;

    noteEditor.show(rect, initialNote, {
      onSave: async (note) => {
        await this.handleHighlight(
          (this.currentSelectionAnnotation?.highlightColor as HighlightColor) ||
            selectionToolbar.getSelectedColor()
        );

        let annotation: Annotation | undefined;

        if (tempAnnotationId) {
          annotation = this.loadedAnnotations.get(tempAnnotationId);
        } else {
          annotation = Array.from(this.loadedAnnotations.values()).pop();
        }

        if (annotation) {
          annotation.note = note;
          highlighter.updateHighlight(annotation);

          const response = await sendMessage<Message>({
            type: MessageType.SAVE_ANNOTATION,
            payload: annotation
          });

          if (isSaveAnnotationResponse(response)) {
            this.loadedAnnotations.set(annotation.id, response.payload.annotation);
          }
        }

        noteEditor.remove();
      },
      onCancel: () => {
        noteEditor.remove();
      }
    });

    selectionToolbar.remove();
  }

  /**
   * 处理删除批注
   * @returns {Promise<void>}
   */
  private async handleDelete(): Promise<void> {
    if (!this.currentSelectionAnnotation) return;

    highlighter.removeHighlight(this.currentSelectionAnnotation.id);
    this.loadedAnnotations.delete(this.currentSelectionAnnotation.id);

    await sendMessage({
      type: MessageType.DELETE_ANNOTATION,
      payload: { id: this.currentSelectionAnnotation.id }
    });

    selectionToolbar.remove();
    window.getSelection()?.removeAllRanges();
    this.currentSelectionAnnotation = null;
  }

  /**
   * 处理文档点击，隐藏工具栏
   * @param {MouseEvent} e - 鼠标事件对象
   */
  private handleDocumentClick(e: MouseEvent): void {
    const target = e.target as Node;
    this.hideToolbarIfNotTarget(target);
  }

  /**
   * 如果点击目标不是工具栏则隐藏
   * @param {Node} target - 点击目标节点
   */
  private hideToolbarIfNotTarget(target: Node): void {
    const isToolbarClick = (target as Element).closest?.('.annotation-toolbar');
    const isNoteEditorClick = (target as Element).closest?.('.annotation-note-input');
    if (!isToolbarClick && !isNoteEditorClick) {
      selectionToolbar.remove();
    }
  }

  /**
   * 处理高亮悬停显示备注
   */
  private handleHighlightHover(e: MouseEvent): void {
    const target = e.target as HTMLElement;
    const highlightEl = target.closest?.('.annotation-highlight');

    if (highlightEl) {
      const id = highlightEl.getAttribute('data-annotation-id');
      const annotation = id ? this.loadedAnnotations.get(id) : null;

      if (annotation?.note) {
        const rect = highlightEl.getBoundingClientRect();
        noteTooltip.show(rect, annotation.note);
      }
    }
  }

  /**
   * 处理高亮鼠标移出
   * @param {MouseEvent} e - 鼠标事件对象
   */
  private handleHighlightMouseOut(e: MouseEvent): void {
    const target = e.target as HTMLElement;
    const highlightEl = target.closest?.('.annotation-highlight');

    if (highlightEl) {
      noteTooltip.hideWithDelay();
    }
  }

  /**
   * 处理高亮点击，选中并显示工具栏
   * @param {MouseEvent} e - 鼠标事件对象
   */
  private handleHighlightClick(e: MouseEvent): void {
    const target = e.target as HTMLElement;
    const highlightEl = target.closest?.('.annotation-highlight');

    if (highlightEl) {
      noteTooltip.clearHideTimeout();

      const id = highlightEl.getAttribute('data-annotation-id');
      const annotation = id ? this.loadedAnnotations.get(id) : null;

      if (annotation) {
        const range = document.createRange();
        range.selectNodeContents(highlightEl);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);

        this.currentRange = range;
        this.currentSelectionAnnotation = annotation;

        const rect = highlightEl.getBoundingClientRect();
        selectionToolbar.show(
          rect,
          {
            onHighlight: this.handleHighlight.bind(this),
            onAddNote: this.handleAddNote.bind(this),
            onDelete: this.handleDelete.bind(this)
          },
          true
        );
      }
    }
  }

  /**
   * 恢复当前页面的所有批注
   * 使用4种渐进式策略尝试定位文本
   * @returns {Promise<void>}
   */
  private async restoreAnnotations(): Promise<void> {
    const response = await sendMessage<Message>({
      type: MessageType.GET_ANNOTATIONS_BY_URL,
      payload: { url: window.location.href }
    });

    if (!isGetAnnotationsByUrlResponse(response)) return;

    const annotations = response.payload;
    let restoredCount = 0;

    for (const annotation of annotations) {
      const range = restoreRangeFromAnchor(annotation.anchor);

      if (range) {
        highlighter.highlightRange(range, annotation);
        this.loadedAnnotations.set(annotation.id, annotation);
        restoredCount++;
      }
    }

    console.log(
      `[Annotation Extension] Restored ${restoredCount}/${annotations.length} annotations`
    );
  }
}

export const controller = new ContentController();
