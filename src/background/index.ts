/**
 * @file Background入口
 * @description Background Service Worker 入口文件，初始化消息处理器
 * @module background
 */

import { messageHandler } from './messageHandler';

/**
 * 初始化Background Service Worker
 */
function init(): void {
  messageHandler.register();
  console.log('[Annotation Extension] Background service worker initialized');
}

init();
