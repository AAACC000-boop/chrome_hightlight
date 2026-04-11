/**
 * @fileoverview 内容脚本主模块
 * 页面注入的入口点，协调高亮、工具条和锚点模块
 */

import type { 
  Message, 
  Annotation, 
  SelectionInfo,
  CreateAnnotationMessage,
  UpdateAnnotationMessage,
  DeleteAnnotationMessage,
  RestoreHighlightsMessage
} from '../shared/types.js';
import { MessageType, HighlightColor } from '../shared/types.js';
import { createAnchorFromSelection } from './anchor.js';
import { 
  createHighlight, 
  removeHighlight, 
  updateHighlight, 
  restoreHighlights,
  clearAllHighlights,
  injectHighlightStyles 
} from './highlight.js';
import { showToolbar, hideToolbar, isToolbarVisible } from './toolbar.js';

/**
 * 初始化标志
 */
let isInitialized = false;

/**
 * 当前页面URL
 */
let currentUrl = window.location.href;

/**
 * 初始化内容脚本
 */
function initialize(): void {
  if (isInitialized) return;
  
  injectHighlightStyles();
  
  document.addEventListener('mouseup', handleMouseUp);
  document.addEventListener('selectionchange', handleSelectionChange);
  
  chrome.runtime.onMessage.addListener(handleMessage);
  
  document.addEventListener('highlight-annotator-action', ((event: Event) => {
    void handleHighlightAction(event as CustomEvent);
  }) as EventListener);
  
  restoreAnnotationsForCurrentPage();
  
  isInitialized = true;
  console.log('Highlight Annotator content script initialized');
}

/**
 * 处理鼠标释放事件
 * @param {MouseEvent} event - 鼠标事件
 */
function handleMouseUp(event: MouseEvent): void {
  if (isToolbarVisible()) return;
  if (event.target instanceof HTMLElement && isToolbarElement(event.target)) return;
  
  setTimeout(() => {
    const selection = getValidSelection();
    if (selection) {
      showToolbar(selection, handleToolbarAction);
    }
  }, 10);
}

/**
 * 处理选择变化事件
 */
function handleSelectionChange(): void {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed) {
    if (isToolbarVisible()) {
      hideToolbar();
    }
  }
}

/**
 * 获取有效的选择信息
 * @returns {SelectionInfo | null} 选择信息或null
 */
function getValidSelection(): SelectionInfo | null {
  const selection = window.getSelection();
  
  if (!selection || selection.isCollapsed) return null;
  
  const range = selection.getRangeAt(0);
  const text = selection.toString().trim();
  
  if (text.length < 2) return null;
  
  const container = range.commonAncestorContainer;
  const textNode = container.nodeType === Node.TEXT_NODE 
    ? container as Text 
    : findTextNodeInRange(range);
  
  if (!textNode) return null;
  
  if (isInsideHighlight(textNode)) return null;
  
  return {
    text,
    range: range.cloneRange(),
    textNode,
    startOffset: range.startOffset,
    endOffset: range.endOffset
  };
}

/**
 * 在范围中查找文本节点
 * @param {Range} range - DOM范围
 * @returns {Text | null} 文本节点
 */
function findTextNodeInRange(range: Range): Text | null {
  const filter: NodeFilter = {
    acceptNode: (node) => {
      const nodeRange = document.createRange();
      nodeRange.selectNode(node);
      const intersects = range.compareBoundaryPoints(Range.START_TO_END, nodeRange) > 0 &&
                        range.compareBoundaryPoints(Range.END_TO_START, nodeRange) < 0;
      return intersects ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    }
  };
  
  const walker = document.createTreeWalker(
    range.commonAncestorContainer,
    NodeFilter.SHOW_TEXT,
    filter
  );
  
  return walker.nextNode() as Text | null;
}

/**
 * 检查节点是否在高亮元素内
 * @param {Node} node - 要检查的节点
 * @returns {boolean} 是否在高亮内
 */
function isInsideHighlight(node: Node): boolean {
  let current: Node | null = node;
  while (current) {
    if (current instanceof HTMLElement && 
        current.classList.contains('highlight-annotator-mark')) {
      return true;
    }
    current = current.parentNode;
  }
  return false;
}

/**
 * 检查元素是否是工具条元素
 * @param {HTMLElement} element - 要检查的元素
 * @returns {boolean} 是否是工具条元素
 */
function isToolbarElement(element: HTMLElement): boolean {
  return element.closest('.highlight-annotator-toolbar') !== null ||
         element.closest('.highlight-annotator-tooltip') !== null;
}

/**
 * 处理工具条动作
 * @param {'highlight' | 'note' | 'cancel'} action - 动作类型
 * @param {HighlightColor} [color] - 高亮颜色
 * @param {string} [note] - 备注内容
 */
async function handleToolbarAction(
  action: 'highlight' | 'note' | 'cancel',
  color?: HighlightColor,
  note?: string
): Promise<void> {
  if (action === 'cancel') {
    window.getSelection()?.removeAllRanges();
    return;
  }
  
  const selection = getValidSelection();
  if (!selection) return;
  
  try {
    const anchor = createAnchorFromSelection(selection);
    
    const message: CreateAnnotationMessage = {
      type: MessageType.CREATE_ANNOTATION,
      payload: {
        text: selection.text,
        anchor,
        color: color || HighlightColor.YELLOW,
        note: note || ''
      }
    };
    
    const response = await chrome.runtime.sendMessage(message);
    
    if (response?.type === MessageType.RESPONSE) {
      const annotation = response.payload as Annotation;
      createHighlight(annotation);
      window.getSelection()?.removeAllRanges();
    }
  } catch (error) {
    console.error('Failed to create annotation:', error);
  }
}

/**
 * 处理高亮动作事件
 * @param {CustomEvent} event - 自定义事件
 */
async function handleHighlightAction(event: CustomEvent): Promise<void> {
  const { action, annotation } = event.detail as { 
    action: 'edit' | 'delete'; 
    annotation: Annotation 
  };
  
  if (action === 'delete') {
    try {
      const message: DeleteAnnotationMessage = {
        type: MessageType.DELETE_ANNOTATION,
        payload: { id: annotation.id }
      };
      
      await chrome.runtime.sendMessage(message);
      removeHighlight(annotation.id);
    } catch (error) {
      console.error('Failed to delete annotation:', error);
    }
  } else if (action === 'edit') {
    const newNote = prompt('编辑备注:', annotation.note);
    if (newNote !== null && newNote !== annotation.note) {
      try {
        const message: UpdateAnnotationMessage = {
          type: MessageType.UPDATE_ANNOTATION,
          payload: {
            id: annotation.id,
            updates: { note: newNote }
          }
        };
        
        await chrome.runtime.sendMessage(message);
        updateHighlight(annotation.id, { note: newNote });
      } catch (error) {
        console.error('Failed to update annotation:', error);
      }
    }
  }
}

/**
 * 处理来自后台脚本的消息
 * @param {Message} message - 消息对象
 * @param {chrome.runtime.MessageSender} _sender - 发送者
 * @param {(response: unknown) => void} sendResponse - 响应回调
 * @returns {boolean} 是否异步响应
 */
function handleMessage(
  message: Message,
  _sender: chrome.runtime.MessageSender,
  sendResponse: (response: unknown) => void
): boolean {
  switch (message.type) {
    case MessageType.RESTORE_HIGHLIGHTS:
      handleRestoreHighlights(message as RestoreHighlightsMessage)
        .then(result => sendResponse({ type: MessageType.RESPONSE, payload: result }))
        .catch(error => sendResponse({ 
          type: MessageType.ERROR, 
          payload: { message: String(error), code: 'RESTORE_ERROR' } 
        }));
      return true;
      
    case MessageType.GET_ANNOTATIONS:
      handleGetAnnotations()
        .then(result => sendResponse({ type: MessageType.RESPONSE, payload: result }))
        .catch(error => sendResponse({ 
          type: MessageType.ERROR, 
          payload: { message: String(error), code: 'GET_ERROR' } 
        }));
      return true;
      
    default:
      return false;
  }
}

/**
 * 处理恢复高亮消息
 * @param {RestoreHighlightsMessage} message - 消息对象
 * @returns {Promise<{success: boolean; count: number}>} 恢复结果
 */
async function handleRestoreHighlights(
  _message: RestoreHighlightsMessage
): Promise<{ success: boolean; count: number }> {
  return restoreAnnotationsForCurrentPage();
}

/**
 * 处理获取批注消息
 * @returns {Promise<Annotation[]>} 当前页面的批注
 */
async function handleGetAnnotations(): Promise<Annotation[]> {
  try {
    const response = await chrome.runtime.sendMessage({
      type: MessageType.GET_ANNOTATIONS,
      payload: { url: window.location.href }
    });
    
    if (response?.type === MessageType.RESPONSE) {
      return response.payload as Annotation[];
    }
    return [];
  } catch (error) {
    console.error('Failed to get annotations:', error);
    return [];
  }
}

/**
 * 恢复当前页面的批注
 * @returns {Promise<{success: boolean; count: number}>} 恢复结果
 */
async function restoreAnnotationsForCurrentPage(): Promise<{ success: boolean; count: number }> {
  try {
    const response = await chrome.runtime.sendMessage({
      type: MessageType.GET_ANNOTATIONS,
      payload: { url: window.location.href }
    });
    
    if (response?.type === MessageType.RESPONSE) {
      const annotations = response.payload as Annotation[];
      const result = restoreHighlights(annotations);
      console.log(`Restored ${result.success} highlights, ${result.failed} failed`);
      return { success: true, count: result.success };
    }
    
    return { success: false, count: 0 };
  } catch (error) {
    console.error('Failed to restore annotations:', error);
    return { success: false, count: 0 };
  }
}

/**
 * 处理页面URL变化
 */
function handleUrlChange(): void {
  const newUrl = window.location.href;
  if (newUrl !== currentUrl) {
    currentUrl = newUrl;
    clearAllHighlights();
    setTimeout(() => restoreAnnotationsForCurrentPage(), 500);
  }
}

/**
 * 监听URL变化（用于SPA）
 */
const observer = new MutationObserver(() => handleUrlChange());
observer.observe(document.body, { childList: true, subtree: true });

/**
 * 监听history变化
 */
window.addEventListener('popstate', handleUrlChange);

/**
 * 页面加载完成后初始化
 */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initialize);
} else {
  initialize();
}

console.log('Highlight Annotator content script loaded');
