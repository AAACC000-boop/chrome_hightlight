/**
 * @fileoverview Background Service Worker入口文件
 * @description 初始化消息处理器，作为扩展的后台服务运行
 */

import { MessageHandler } from './messageHandler';

/**
 * 初始化background service worker
 */
function init(): void {
    MessageHandler.init();
    console.log('Highlight Annotation extension background service initialized');
}

init();
