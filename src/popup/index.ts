/**
 * @file Popup控制器
 * @description 弹窗页面的逻辑控制，包括批注列表展示、删除和导出功能
 * @module popup
 */

import './popup.css';
import {
  MessageType,
  type Message,
  sendMessage,
  isGetAnnotationsByUrlResponse,
  isDeleteAnnotationResponse,
  isExportAnnotationsResponse,
  type Annotation
} from '../shared';

/**
 * Popup 控制器类
 */
class PopupController {
  private annotations: Annotation[] = [];

  /**
   * 初始化Popup
   */
  async init(): Promise<void> {
    this.setupEventListeners();
    await this.loadAnnotations();
  }

  /**
   * 设置DOM事件监听器
   */
  private setupEventListeners(): void {
    document.getElementById('exportBtn')?.addEventListener('click', () => {
      this.exportAnnotations();
    });
  }

  /**
   * 加载当前页面的批注列表
   * @returns {Promise<void>}
   */
  private async loadAnnotations(): Promise<void> {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab.url) return;

    const response = await sendMessage<Message>({
      type: MessageType.GET_ANNOTATIONS_BY_URL,
      payload: { url: tab.url }
    });

    if (isGetAnnotationsByUrlResponse(response)) {
      this.annotations = response.payload;
      this.render();
    }
  }

  /**
   * 渲染批注列表到DOM
   */
  private render(): void {
    const listEl = document.getElementById('annotationList');
    if (!listEl) return;

    if (this.annotations.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <p>当前页面暂无批注</p>
          <p class="hint">选中文本后使用工具栏添加高亮和备注</p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = `
      <div class="annotation-count">
        共 ${this.annotations.length} 条批注
      </div>
      ${this.annotations.map((a) => this.renderAnnotationItem(a)).join('')}
    `;

    listEl.querySelectorAll('.delete-btn').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        const id = (e.target as HTMLElement).dataset.id;
        if (id) await this.deleteAnnotation(id);
      });
    });
  }

  /**
   * 渲染单个批注项的HTML
   * @param {Annotation} annotation - 批注对象
   * @returns {string} 批注项的HTML字符串
   */
  private renderAnnotationItem(annotation: Annotation): string {
    const date = new Date(annotation.createdAt);
    const timeStr = date.toLocaleString('zh-CN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    return `
      <div class="annotation-item">
        <div class="annotation-item-header">
          <div class="annotation-color" style="background: ${annotation.highlightColor}"></div>
          <div class="annotation-text">${this.escapeHtml(annotation.text)}</div>
        </div>
        ${annotation.note ? `<div class="annotation-note">💡 ${this.escapeHtml(annotation.note)}</div>` : ''}
        <div class="annotation-item-footer">
          <span class="annotation-time">${timeStr}</span>
          <button class="btn btn-danger delete-btn" data-id="${annotation.id}">删除</button>
        </div>
      </div>
    `;
  }

  /**
   * 删除指定的批注
   * @param {string} id - 批注ID
   * @returns {Promise<void>}
   */
  private async deleteAnnotation(id: string): Promise<void> {
    const response = await sendMessage<Message>({
      type: MessageType.DELETE_ANNOTATION,
      payload: { id }
    });

    if (isDeleteAnnotationResponse(response) && response.payload.success) {
      this.annotations = this.annotations.filter((a) => a.id !== id);
      this.render();
    }
  }

  /**
   * 导出所有批注为JSON文件
   * @returns {Promise<void>}
   */
  private async exportAnnotations(): Promise<void> {
    const response = await sendMessage<Message>({
      type: MessageType.EXPORT_ANNOTATIONS
    });

    if (!isExportAnnotationsResponse(response)) return;

    const blob = new Blob([response.payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `annotations-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /**
   * HTML转义，防止XSS注入
   * @param {string} text - 要转义的文本
   * @returns {string} 转义后的HTML字符串
   */
  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

/**
 * Popup 入口
 */
const popup = new PopupController();
popup.init();
