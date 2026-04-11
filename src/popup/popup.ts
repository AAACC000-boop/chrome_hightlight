/**
 * @fileoverview Popup 脚本
 * 管理弹出窗口的UI和交互逻辑
 */

import type { Annotation, HighlightColor, ExportData } from '../shared/types.js';
import { MessageType, HighlightColor as HighlightColors } from '../shared/types.js';

/**
 * DOM 元素引用
 */
const elements = {
  count: document.querySelector('.annotation-count') as HTMLElement,
  emptyState: document.getElementById('empty-state') as HTMLElement,
  annotationsList: document.getElementById('annotations-list') as HTMLElement,
  exportBtn: document.getElementById('export-btn') as HTMLButtonElement,
  exportAllBtn: document.getElementById('export-all-btn') as HTMLButtonElement
};

/**
 * 当前页面的批注数据
 */
let currentAnnotations: Annotation[] = [];

/**
 * 当前标签页信息
 */
let currentTab: chrome.tabs.Tab | null = null;

/**
 * 初始化 Popup
 */
async function initialize(): Promise<void> {
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tabs.length === 0 || !tabs[0].url) {
      showError('无法获取当前页面信息');
      return;
    }
    
    currentTab = tabs[0];
    
    if (!isValidUrl(currentTab.url!)) {
      showError('此页面不支持批注功能');
      disableButtons();
      return;
    }
    
    await loadAnnotations();
    
    elements.exportBtn.addEventListener('click', () => exportAnnotations(false));
    elements.exportAllBtn.addEventListener('click', () => exportAnnotations(true));
  } catch (error) {
    console.error('Failed to initialize popup:', error);
    showError('初始化失败');
  }
}

/**
 * 检查URL是否有效
 * @param {string} url - URL字符串
 * @returns {boolean} 是否有效
 */
function isValidUrl(url: string): boolean {
  return url.startsWith('http://') || url.startsWith('https://');
}

/**
 * 加载批注数据
 */
async function loadAnnotations(): Promise<void> {
  if (!currentTab?.url) return;
  
  try {
    const response = await chrome.runtime.sendMessage({
      type: MessageType.GET_ANNOTATIONS,
      payload: { url: currentTab.url }
    });
    
    if (response?.type === MessageType.RESPONSE) {
      currentAnnotations = response.payload as Annotation[];
      renderAnnotations();
    }
  } catch (error) {
    console.error('Failed to load annotations:', error);
  }
}

/**
 * 渲染批注列表
 */
function renderAnnotations(): void {
  elements.count.textContent = String(currentAnnotations.length);
  
  if (currentAnnotations.length === 0) {
    elements.emptyState.style.display = 'flex';
    elements.annotationsList.style.display = 'none';
    return;
  }
  
  elements.emptyState.style.display = 'none';
  elements.annotationsList.style.display = 'block';
  
  elements.annotationsList.innerHTML = currentAnnotations
    .sort((a, b) => b.createdAt - a.createdAt)
    .map(annotation => createAnnotationHTML(annotation))
    .join('');
  
  attachAnnotationEventListeners();
}

/**
 * 创建批注 HTML
 * @param {Annotation} annotation - 批注数据
 * @returns {string} HTML字符串
 */
function createAnnotationHTML(annotation: Annotation): string {
  const date = new Date(annotation.createdAt);
  const timeStr = date.toLocaleString('zh-CN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
  
  const textPreview = annotation.text.length > 100 
    ? annotation.text.slice(0, 100) + '...' 
    : annotation.text;
  
  return `
    <div class="annotation-item" data-id="${annotation.id}">
      <div class="annotation-header">
        <span class="annotation-color" style="background-color: ${annotation.color};"></span>
        <span class="annotation-time">${timeStr}</span>
      </div>
      <div class="annotation-text">${escapeHtml(textPreview)}</div>
      ${annotation.note ? `
        <div class="annotation-note">
          <div class="annotation-note-label">备注</div>
          ${escapeHtml(annotation.note)}
        </div>
      ` : ''}
      <div class="annotation-actions">
        <button class="btn-icon edit" data-action="edit" data-id="${annotation.id}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
          </svg>
          编辑
        </button>
        <button class="btn-icon delete" data-action="delete" data-id="${annotation.id}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
          </svg>
          删除
        </button>
      </div>
    </div>
  `;
}

/**
 * 附加批注事件监听器
 */
function attachAnnotationEventListeners(): void {
  const editButtons = elements.annotationsList.querySelectorAll('[data-action="edit"]');
  const deleteButtons = elements.annotationsList.querySelectorAll('[data-action="delete"]');
  
  editButtons.forEach(btn => {
    btn.addEventListener('click', handleEditClick);
  });
  
  deleteButtons.forEach(btn => {
    btn.addEventListener('click', handleDeleteClick);
  });
}

/**
 * 处理编辑点击
 * @param {Event} event - 点击事件
 */
async function handleEditClick(event: Event): Promise<void> {
  const btn = event.currentTarget as HTMLElement;
  const id = btn.getAttribute('data-id');
  if (!id) return;
  
  const annotation = currentAnnotations.find(a => a.id === id);
  if (!annotation) return;
  
  showEditModal(annotation);
}

/**
 * 处理删除点击
 * @param {Event} event - 点击事件
 */
async function handleDeleteClick(event: Event): Promise<void> {
  const btn = event.currentTarget as HTMLElement;
  const id = btn.getAttribute('data-id');
  if (!id) return;
  
  if (!confirm('确定要删除这个批注吗？')) return;
  
  try {
    const response = await chrome.runtime.sendMessage({
      type: MessageType.DELETE_ANNOTATION,
      payload: { id }
    });
    
    if (response?.type === MessageType.RESPONSE && response.payload) {
      currentAnnotations = currentAnnotations.filter(a => a.id !== id);
      renderAnnotations();
      
      if (currentTab?.id) {
        chrome.tabs.sendMessage(currentTab.id, {
          type: MessageType.RESTORE_HIGHLIGHTS,
          payload: { url: currentTab.url }
        }).catch(() => {});
      }
    }
  } catch (error) {
    console.error('Failed to delete annotation:', error);
    alert('删除失败，请重试');
  }
}

/**
 * 显示编辑模态框
 * @param {Annotation} annotation - 批注数据
 */
function showEditModal(annotation: Annotation): void {
  const existingModal = document.querySelector('.edit-modal');
  if (existingModal) existingModal.remove();
  
  const modal = document.createElement('div');
  modal.className = 'edit-modal';
  modal.innerHTML = `
    <div class="edit-modal-content">
      <h3>编辑批注</h3>
      <div class="color-picker">
        ${Object.entries(HighlightColors).map(([name, color]) => `
          <div 
            class="color-option ${annotation.color === color ? 'selected' : ''}" 
            style="background-color: ${color};"
            data-color="${color}"
            title="${name}"
          ></div>
        `).join('')}
      </div>
      <textarea id="edit-note" placeholder="输入备注...">${escapeHtml(annotation.note)}</textarea>
      <div class="edit-modal-actions">
        <button class="btn btn-primary" id="save-edit">保存</button>
        <button class="btn btn-secondary" id="cancel-edit">取消</button>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  
  let selectedColor = annotation.color;
  
  const colorOptions = modal.querySelectorAll('.color-option');
  colorOptions.forEach(option => {
    option.addEventListener('click', () => {
      colorOptions.forEach(o => o.classList.remove('selected'));
      option.classList.add('selected');
      selectedColor = option.getAttribute('data-color') as HighlightColor;
    });
  });
  
  modal.querySelector('#save-edit')?.addEventListener('click', async () => {
    const note = (modal.querySelector('#edit-note') as HTMLTextAreaElement).value;
    
    try {
      const response = await chrome.runtime.sendMessage({
        type: MessageType.UPDATE_ANNOTATION,
        payload: {
          id: annotation.id,
          updates: { color: selectedColor, note }
        }
      });
      
      if (response?.type === MessageType.RESPONSE) {
        await loadAnnotations();
        
        if (currentTab?.id) {
          chrome.tabs.sendMessage(currentTab.id, {
            type: MessageType.RESTORE_HIGHLIGHTS,
            payload: { url: currentTab.url }
          }).catch(() => {});
        }
      }
    } catch (error) {
      console.error('Failed to update annotation:', error);
    }
    
    modal.remove();
  });
  
  modal.querySelector('#cancel-edit')?.addEventListener('click', () => {
    modal.remove();
  });
  
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.remove();
  });
}

/**
 * 导出批注
 * @param {boolean} exportAll - 是否导出全部
 */
async function exportAnnotations(exportAll: boolean): Promise<void> {
  try {
    const messageType = exportAll 
      ? MessageType.GET_ALL_ANNOTATIONS 
      : MessageType.EXPORT_ANNOTATIONS;
    
    const payload = exportAll ? {} : { url: currentTab?.url };
    
    const response = await chrome.runtime.sendMessage({
      type: messageType,
      payload
    });
    
    if (response?.type === MessageType.RESPONSE) {
      let data: ExportData;
      
      if (exportAll) {
        const annotations = response.payload as Annotation[];
        data = {
          exportTime: new Date().toISOString(),
          version: '1.0.0',
          annotations
        };
      } else {
        data = response.payload as ExportData;
      }
      
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = `annotations-${exportAll ? 'all' : new URL(currentTab?.url || '').hostname}-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  } catch (error) {
    console.error('Failed to export annotations:', error);
    alert('导出失败，请重试');
  }
}

/**
 * 显示错误信息
 * @param {string} message - 错误消息
 */
function showError(message: string): void {
  elements.emptyState.innerHTML = `
    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#999" stroke-width="1.5">
      <circle cx="12" cy="12" r="10"></circle>
      <line x1="12" y1="8" x2="12" y2="12"></line>
      <line x1="12" y1="16" x2="12.01" y2="16"></line>
    </svg>
    <p>${message}</p>
  `;
  elements.emptyState.style.display = 'flex';
  elements.annotationsList.style.display = 'none';
}

/**
 * 禁用按钮
 */
function disableButtons(): void {
  elements.exportBtn.disabled = true;
  elements.exportAllBtn.disabled = true;
  elements.exportBtn.style.opacity = '0.5';
  elements.exportAllBtn.style.opacity = '0.5';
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
 * 页面加载完成后初始化
 */
document.addEventListener('DOMContentLoaded', initialize);
