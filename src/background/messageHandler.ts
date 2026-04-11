/**
 * @file 消息处理器模块
 * @description 处理content script和popup发来的所有消息，进行消息分发
 * @module background/messageHandler
 */

import {
  Message,
  MessageType,
  type GetAnnotationsMessage,
  type GetAnnotationsByUrlMessage,
  type SaveAnnotationMessage,
  type DeleteAnnotationMessage,
  type ExportAnnotationsMessage
} from '../shared/messages';
import { storage } from './storage';

/**
 * 消息处理器类
 * 处理来自content script和popup的所有消息
 */
export class MessageHandler {
  /**
   * 注册Chrome运行时消息监听器
   */
  register(): void {
    chrome.runtime.onMessage.addListener(
      (
        message: Message,
        sender: chrome.runtime.MessageSender,
        sendResponse: (response: Message) => void
      ) => {
        this.handleMessage(message).then(sendResponse).catch(console.error);
        return true;
      }
    );
  }

  /**
   * 分发处理所有消息
   * @param {Message} message - 收到的消息
   * @returns {Promise<Message>} 处理后的响应消息
   */
  private async handleMessage(message: Message): Promise<Message> {
    switch (message.type) {
      case MessageType.GET_ANNOTATIONS:
        return this.handleGetAnnotations(message);
      case MessageType.GET_ANNOTATIONS_BY_URL:
        return this.handleGetAnnotationsByUrl(message);
      case MessageType.SAVE_ANNOTATION:
        return this.handleSaveAnnotation(message);
      case MessageType.DELETE_ANNOTATION:
        return this.handleDeleteAnnotation(message);
      case MessageType.EXPORT_ANNOTATIONS:
        return this.handleExportAnnotations(message);
      default:
        throw new Error(`Unknown message type: ${(message as Message).type}`);
    }
  }

  /**
   * 处理获取所有批注请求
   */
  private async handleGetAnnotations(
    _message: GetAnnotationsMessage
  ): Promise<Message> {
    const annotations = await storage.getAll();
    return {
      type: MessageType.GET_ANNOTATIONS_RESPONSE,
      payload: annotations
    };
  }

  /**
   * 处理根据URL获取批注请求
   * @param {GetAnnotationsByUrlMessage} message - 请求消息，包含URL
   * @returns {Promise<Message>} 响应消息，包含匹配URL的批注
   */
  private async handleGetAnnotationsByUrl(
    message: GetAnnotationsByUrlMessage
  ): Promise<Message> {
    const annotations = await storage.getByUrl(message.payload.url);
    return {
      type: MessageType.GET_ANNOTATIONS_BY_URL_RESPONSE,
      payload: annotations
    };
  }

  /**
   * 处理保存批注请求
   * @param {SaveAnnotationMessage} message - 请求消息，包含要保存的批注
   * @returns {Promise<Message>} 响应消息
   */
  private async handleSaveAnnotation(
    message: SaveAnnotationMessage
  ): Promise<Message> {
    const annotation = await storage.save(message.payload);
    return {
      type: MessageType.SAVE_ANNOTATION_RESPONSE,
      payload: {
        success: true,
        annotation
      }
    };
  }

  /**
   * 处理删除批注请求
   * @param {DeleteAnnotationMessage} message - 请求消息，包含要删除的批注ID
   * @returns {Promise<Message>} 响应消息
   */
  private async handleDeleteAnnotation(
    message: DeleteAnnotationMessage
  ): Promise<Message> {
    const success = await storage.delete(message.payload.id);
    return {
      type: MessageType.DELETE_ANNOTATION_RESPONSE,
      payload: {
        success,
        id: message.payload.id
      }
    };
  }

  /**
   * 处理导出批注请求
   * @param {ExportAnnotationsMessage} _message - 请求消息
   * @returns {Promise<Message>} 响应消息，包含JSON字符串
   */
  private async handleExportAnnotations(
    _message: ExportAnnotationsMessage
  ): Promise<Message> {
    const json = await storage.exportToJson();
    return {
      type: MessageType.EXPORT_ANNOTATIONS_RESPONSE,
      payload: json
    };
  }
}

export const messageHandler = new MessageHandler();
