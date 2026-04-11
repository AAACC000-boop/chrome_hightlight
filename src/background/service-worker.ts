/**
 * @fileoverview Service Worker 后台脚本
 * 处理插件的核心逻辑，包括消息通信、存储管理和标签页事件
 */

import {
  MessageType,
  type Message,
  type CreateAnnotationMessage,
  type UpdateAnnotationMessage,
  type DeleteAnnotationMessage,
  type GetAnnotationsMessage,
  type RestoreHighlightsMessage,
  type ExportAnnotationsMessage,
  type Annotation,
  type ExportData
} from '../shared/types.js';
import {
  saveAnnotation,
  updateAnnotation,
  deleteAnnotation,
  getAnnotationsByUrl,
  getAllAnnotations
} from '../shared/storage.js';
import { exportAnnotationsToJSON } from '../shared/utils.js';

/**
 * 消息处理器映射表
 */
const messageHandlers: Record<MessageType, (message: Message) => Promise<unknown>> = {
  [MessageType.CREATE_ANNOTATION]: handleCreateAnnotation,
  [MessageType.UPDATE_ANNOTATION]: handleUpdateAnnotation,
  [MessageType.DELETE_ANNOTATION]: handleDeleteAnnotation,
  [MessageType.GET_ANNOTATIONS]: handleGetAnnotations,
  [MessageType.RESTORE_HIGHLIGHTS]: handleRestoreHighlights,
  [MessageType.EXPORT_ANNOTATIONS]: handleExportAnnotations,
  [MessageType.GET_ALL_ANNOTATIONS]: handleGetAllAnnotations,
  [MessageType.RESPONSE]: async () => ({ success: true }),
  [MessageType.ERROR]: async () => ({ success: false })
};

/**
 * 安装事件监听器
 */
chrome.runtime.onInstalled.addListener(handleInstall);

/**
 * 消息事件监听器
 */
chrome.runtime.onMessage.addListener(handleMessage);

/**
 * 标签页更新事件监听器
 * 用于在页面加载完成后自动恢复高亮
 */
chrome.tabs.onUpdated.addListener(handleTabUpdated);

/**
 * 处理插件安装事件
 * @param {chrome.runtime.InstalledDetails} details - 安装详情
 */
function handleInstall(details: chrome.runtime.InstalledDetails): void {
  console.log('Highlight Annotator installed:', details.reason);
  
  if (details.reason === 'install') {
    chrome.storage.local.set({
      welcomeShown: false
    });
  }
}

/**
 * 处理消息事件
 * @param {Message} message - 接收到的消息
 * @param {chrome.runtime.MessageSender} _sender - 消息发送者
 * @param {(response: unknown) => void} sendResponse - 响应回调
 * @returns {boolean} 是否保持消息通道开放
 */
function handleMessage(
  message: Message,
  _sender: chrome.runtime.MessageSender,
  sendResponse: (response: unknown) => void
): boolean {
  const handler = messageHandlers[message.type];
  
  if (!handler) {
    sendResponse({
      type: MessageType.ERROR,
      payload: {
        message: `Unknown message type: ${message.type}`,
        code: 'UNKNOWN_MESSAGE_TYPE'
      }
    });
    return false;
  }
  
  handler(message)
    .then(result => {
      sendResponse({
        type: MessageType.RESPONSE,
        payload: result
      });
    })
    .catch(error => {
      console.error('Message handler error:', error);
      sendResponse({
        type: MessageType.ERROR,
        payload: {
          message: error instanceof Error ? error.message : 'Unknown error',
          code: 'HANDLER_ERROR'
        }
      });
    });
  
  return true;
}

/**
 * 处理创建批注消息
 * @param {Message} message - 消息对象
 * @returns {Promise<Annotation>} 创建的批注
 */
async function handleCreateAnnotation(message: Message): Promise<Annotation> {
  const { payload } = message as CreateAnnotationMessage;
  const now = Date.now();
  
  const annotation: Annotation = {
    id: `${now}-${Math.random().toString(36).substr(2, 9)}`,
    url: '',
    text: payload.text,
    anchor: payload.anchor,
    color: payload.color,
    note: payload.note,
    createdAt: now,
    updatedAt: now
  };
  
  await saveAnnotation(annotation);
  return annotation;
}

/**
 * 处理更新批注消息
 * @param {Message} message - 消息对象
 * @returns {Promise<Annotation | null>} 更新后的批注
 */
async function handleUpdateAnnotation(message: Message): Promise<Annotation | null> {
  const { payload } = message as UpdateAnnotationMessage;
  return await updateAnnotation(payload.id, payload.updates);
}

/**
 * 处理删除批注消息
 * @param {Message} message - 消息对象
 * @returns {Promise<boolean>} 是否成功删除
 */
async function handleDeleteAnnotation(message: Message): Promise<boolean> {
  const { payload } = message as DeleteAnnotationMessage;
  return await deleteAnnotation(payload.id);
}

/**
 * 处理获取批注消息
 * @param {Message} message - 消息对象
 * @returns {Promise<Annotation[]>} 批注数组
 */
async function handleGetAnnotations(message: Message): Promise<Annotation[]> {
  const { payload } = message as GetAnnotationsMessage;
  return await getAnnotationsByUrl(payload.url);
}

/**
 * 处理恢复高亮消息
 * @param {Message} message - 消息对象
 * @returns {Promise<{success: boolean; count: number}>} 恢复结果
 */
async function handleRestoreHighlights(
  message: Message
): Promise<{ success: boolean; count: number }> {
  const { payload } = message as RestoreHighlightsMessage;
  const annotations = await getAnnotationsByUrl(payload.url);
  
  return {
    success: true,
    count: annotations.length
  };
}

/**
 * 处理导出批注消息
 * @param {Message} message - 消息对象
 * @returns {Promise<ExportData>} 导出数据
 */
async function handleExportAnnotations(message: Message): Promise<ExportData> {
  const { payload } = message as ExportAnnotationsMessage;
  
  let annotations: Annotation[];
  if (payload.url) {
    annotations = await getAnnotationsByUrl(payload.url);
  } else {
    annotations = await getAllAnnotations();
  }
  
  return exportAnnotationsToJSON(annotations);
}

/**
 * 处理获取所有批注消息
 * @returns {Promise<Annotation[]>} 所有批注数组
 */
async function handleGetAllAnnotations(): Promise<Annotation[]> {
  return await getAllAnnotations();
}

/**
 * 处理标签页更新事件
 * @param {number} tabId - 标签页ID
 * @param {chrome.tabs.TabChangeInfo} changeInfo - 变化信息
 * @param {chrome.tabs.Tab} tab - 标签页对象
 */
function handleTabUpdated(
  tabId: number,
  changeInfo: chrome.tabs.TabChangeInfo,
  tab: chrome.tabs.Tab
): void {
  if (changeInfo.status === 'complete' && tab.url && tab.id) {
    const url = new URL(tab.url);
    
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return;
    }
    
    setTimeout(() => {
      chrome.tabs.sendMessage(tabId!, {
        type: MessageType.RESTORE_HIGHLIGHTS,
        payload: { url: tab.url }
      }).catch(error => {
        console.log('Tab not ready for message:', error);
      });
    }, 500);
  }
}

/**
 * 获取当前活动标签页的批注
 * @returns {Promise<{tab: chrome.tabs.Tab; annotations: Annotation[]} | null>}
 */
export async function getCurrentTabAnnotations(): Promise<{
  tab: chrome.tabs.Tab;
  annotations: Annotation[];
} | null> {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  
  if (tabs.length === 0 || !tabs[0].url) {
    return null;
  }
  
  const tab = tabs[0];
  const annotations = await getAnnotationsByUrl(tab.url!);
  
  return { tab, annotations };
}

console.log('Highlight Annotator service worker started');
