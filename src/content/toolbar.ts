/**
 * @fileoverview 工具条模块
 * 负责显示和操作高亮/批注的工具条UI
 */

import type { SelectionInfo, HighlightColor } from '../shared/types.js';
import { HighlightColor as HighlightColors } from '../shared/types.js';

/**
 * 工具条类名
 */
const TOOLBAR_CLASS = 'highlight-annotator-toolbar';

/**
 * 工具条容器元素
 */
let toolbarElement: HTMLElement | null = null;

/**
 * 当前选择信息
 */
let currentSelection: SelectionInfo | null = null;

/**
 * 工具条回调函数类型
 */
type ToolbarCallback = (action: 'highlight' | 'note' | 'cancel', color?: HighlightColor, note?: string) => void;

/**
 * 当前回调函数
 */
let currentCallback: ToolbarCallback | null = null;

/**
 * 显示工具条
 * @param {SelectionInfo} selection - 选择信息
 * @param {ToolbarCallback} callback - 回调函数
 */
export function showToolbar(selection: SelectionInfo, callback: ToolbarCallback): void {
  hideToolbar();
  
  currentSelection = selection;
  currentCallback = callback;
  
  toolbarElement = createToolbarElement();
  document.body.appendChild(toolbarElement);
  
  positionToolbar();
  
  document.addEventListener('click', handleDocumentClick);
  document.addEventListener('scroll', handleScroll, { passive: true });
  document.addEventListener('resize', handleResize, { passive: true });
}

/**
 * 隐藏工具条
 */
export function hideToolbar(): void {
  if (toolbarElement) {
    toolbarElement.remove();
    toolbarElement = null;
  }
  
  currentSelection = null;
  currentCallback = null;
  
  document.removeEventListener('click', handleDocumentClick);
  document.removeEventListener('scroll', handleScroll);
  document.removeEventListener('resize', handleResize);
}

/**
 * 检查工具条是否显示
 * @returns {boolean} 是否显示
 */
export function isToolbarVisible(): boolean {
  return toolbarElement !== null;
}

/**
 * 创建工具条元素
 * @returns {HTMLElement} 工具条元素
 */
function createToolbarElement(): HTMLElement {
  const toolbar = document.createElement('div');
  toolbar.className = TOOLBAR_CLASS;
  
  toolbar.innerHTML = `
    <div class="${TOOLBAR_CLASS}-colors">
      ${Object.entries(HighlightColors).map(([name, color]) => `
        <button 
          class="${TOOLBAR_CLASS}-color-btn" 
          data-color="${color}"
          style="background-color: ${color};"
          title="${getColorName(name)}"
        ></button>
      `).join('')}
    </div>
    <div class="${TOOLBAR_CLASS}-actions">
      <button class="${TOOLBAR_CLASS}-btn ${TOOLBAR_CLASS}-btn-note">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
        </svg>
        添加备注
      </button>
      <button class="${TOOLBAR_CLASS}-btn ${TOOLBAR_CLASS}-btn-cancel">取消</button>
    </div>
    <div class="${TOOLBAR_CLASS}-note-input" style="display: none;">
      <textarea placeholder="输入备注..." rows="3"></textarea>
      <div class="${TOOLBAR_CLASS}-note-actions">
        <button class="${TOOLBAR_CLASS}-btn ${TOOLBAR_CLASS}-btn-save">保存</button>
        <button class="${TOOLBAR_CLASS}-btn ${TOOLBAR_CLASS}-btn-cancel-note">取消</button>
      </div>
    </div>
  `;
  
  attachToolbarEventListeners(toolbar);
  
  return toolbar;
}

/**
 * 获取颜色名称
 * @param {string} name - 颜色枚举名
 * @returns {string} 颜色中文名
 */
function getColorName(name: string): string {
  const names: Record<string, string> = {
    'YELLOW': '黄色',
    'GREEN': '绿色',
    'BLUE': '蓝色',
    'PINK': '粉色',
    'ORANGE': '橙色',
    'PURPLE': '紫色'
  };
  return names[name] || name;
}

/**
 * 附加工具条事件监听器
 * @param {HTMLElement} toolbar - 工具条元素
 */
function attachToolbarEventListeners(toolbar: HTMLElement): void {
  const colorBtns = toolbar.querySelectorAll(`.${TOOLBAR_CLASS}-color-btn`);
  const noteBtn = toolbar.querySelector(`.${TOOLBAR_CLASS}-btn-note`);
  const cancelBtn = toolbar.querySelector(`.${TOOLBAR_CLASS}-btn-cancel`);
  const noteInput = toolbar.querySelector(`.${TOOLBAR_CLASS}-note-input`) as HTMLElement;
  const saveNoteBtn = toolbar.querySelector(`.${TOOLBAR_CLASS}-btn-save`);
  const cancelNoteBtn = toolbar.querySelector(`.${TOOLBAR_CLASS}-btn-cancel-note`);
  const textarea = toolbar.querySelector('textarea');
  
  let selectedColor: HighlightColor = HighlightColors.YELLOW;
  
  colorBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      selectedColor = btn.getAttribute('data-color') as HighlightColor;
      colorBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      if (currentCallback) {
        currentCallback('highlight', selectedColor);
        hideToolbar();
      }
    });
  });
  
  noteBtn?.addEventListener('click', () => {
    noteInput.style.display = 'block';
    textarea?.focus();
  });
  
  cancelBtn?.addEventListener('click', () => {
    if (currentCallback) {
      currentCallback('cancel');
    }
    hideToolbar();
  });
  
  saveNoteBtn?.addEventListener('click', () => {
    const note = textarea?.value.trim() || '';
    if (currentCallback) {
      currentCallback('highlight', selectedColor, note);
    }
    hideToolbar();
  });
  
  cancelNoteBtn?.addEventListener('click', () => {
    noteInput.style.display = 'none';
    if (textarea) textarea.value = '';
  });
  
  textarea?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.ctrlKey) {
      saveNoteBtn?.dispatchEvent(new Event('click'));
    }
    if (e.key === 'Escape') {
      cancelNoteBtn?.dispatchEvent(new Event('click'));
    }
  });
  
  toolbar.addEventListener('click', (e) => {
    e.stopPropagation();
  });
}

/**
 * 定位工具条
 */
function positionToolbar(): void {
  if (!toolbarElement || !currentSelection) return;
  
  const range = currentSelection.range;
  const rect = range.getBoundingClientRect();
  
  const toolbarRect = toolbarElement.getBoundingClientRect();
  
  let top = rect.top - toolbarRect.height - 10;
  let left = rect.left + (rect.width / 2) - (toolbarRect.width / 2);
  
  if (top < 10) {
    top = rect.bottom + 10;
  }
  
  left = Math.max(10, Math.min(left, window.innerWidth - toolbarRect.width - 10));
  
  toolbarElement.style.position = 'fixed';
  toolbarElement.style.top = `${top}px`;
  toolbarElement.style.left = `${left}px`;
}

/**
 * 处理文档点击事件
 * @param {MouseEvent} event - 点击事件
 */
function handleDocumentClick(event: MouseEvent): void {
  if (toolbarElement && !toolbarElement.contains(event.target as Node)) {
    if (currentCallback) {
      currentCallback('cancel');
    }
    hideToolbar();
  }
}

/**
 * 处理滚动事件
 */
function handleScroll(): void {
  positionToolbar();
}

/**
 * 处理窗口大小变化事件
 */
function handleResize(): void {
  positionToolbar();
}

/**
 * 获取当前选择信息
 * @returns {SelectionInfo | null} 选择信息
 */
export function getCurrentSelection(): SelectionInfo | null {
  return currentSelection;
}
