/**
 * @fileoverview 消息处理器
 * @description 处理来自content script和popup的消息请求
 */

import {
    MessageType,
    type Message,
    type CreateAnnotationResponse,
    type UpdateAnnotationResponse,
    type DeleteAnnotationResponse,
    type GetAnnotationsResponse,
    type ExportAnnotationsResponse,
} from '../shared/types';
import { StorageService } from './storage';

/**
 * 消息处理器类
 * 负责接收和分发消息到对应的处理函数
 */
export class MessageHandler {
    /**
     * 初始化消息监听器
     */
    public static init(): void {
        chrome.runtime.onMessage.addListener((message: Message, _sender, sendResponse) => {
            this.handleMessage(message)
                .then(sendResponse)
                .catch(error => {
                    sendResponse({ success: false, error: error.message });
                });
            return true;
        });
    }

    /**
     * 处理消息
     * @param message 消息对象
     * @returns 消息响应
     */
    private static async handleMessage(
        message: Message
    ): Promise<
        | CreateAnnotationResponse
        | UpdateAnnotationResponse
        | DeleteAnnotationResponse
        | GetAnnotationsResponse
        | ExportAnnotationsResponse
    > {
        switch (message.type) {
            case MessageType.CREATE_ANNOTATION:
                return this.handleCreateAnnotation(message);
            case MessageType.UPDATE_ANNOTATION:
                return this.handleUpdateAnnotation(message);
            case MessageType.DELETE_ANNOTATION:
                return this.handleDeleteAnnotation(message);
            case MessageType.GET_ANNOTATIONS:
                return this.handleGetAnnotations(message);
            case MessageType.GET_ALL_ANNOTATIONS:
                return this.handleGetAllAnnotations();
            case MessageType.EXPORT_ANNOTATIONS:
                return this.handleExportAnnotations(message);
            default:
                return { success: false, error: 'Unknown message type' };
        }
    }

    /**
     * 处理创建批注请求
     * @param message 创建批注消息
     * @returns 创建批注响应
     */
    private static async handleCreateAnnotation(
        message: Extract<Message, { type: MessageType.CREATE_ANNOTATION }>
    ): Promise<CreateAnnotationResponse> {
        try {
            const annotation = await StorageService.createAnnotation(message.url, message.params);
            return { success: true, annotation };
        } catch (error) {
            const err = error as Error;
            return { success: false, error: err.message };
        }
    }

    /**
     * 处理更新批注请求
     * @param message 更新批注消息
     * @returns 更新批注响应
     */
    private static async handleUpdateAnnotation(
        message: Extract<Message, { type: MessageType.UPDATE_ANNOTATION }>
    ): Promise<UpdateAnnotationResponse> {
        try {
            const annotation = await StorageService.updateAnnotation(message.url, message.params);
            if (!annotation) {
                return { success: false, error: 'Annotation not found' };
            }
            return { success: true, annotation };
        } catch (error) {
            const err = error as Error;
            return { success: false, error: err.message };
        }
    }

    /**
     * 处理删除批注请求
     * @param message 删除批注消息
     * @returns 删除批注响应
     */
    private static async handleDeleteAnnotation(
        message: Extract<Message, { type: MessageType.DELETE_ANNOTATION }>
    ): Promise<DeleteAnnotationResponse> {
        try {
            const deleted = await StorageService.deleteAnnotation(message.url, message.annotationId);
            if (!deleted) {
                return { success: false, error: 'Annotation not found' };
            }
            return { success: true };
        } catch (error) {
            const err = error as Error;
            return { success: false, error: err.message };
        }
    }

    /**
     * 处理获取指定URL批注请求
     * @param message 获取批注消息
     * @returns 获取批注响应
     */
    private static async handleGetAnnotations(
        message: Extract<Message, { type: MessageType.GET_ANNOTATIONS }>
    ): Promise<GetAnnotationsResponse> {
        try {
            const annotations = await StorageService.getAnnotations(message.url);
            return { success: true, annotations };
        } catch (error) {
            const err = error as Error;
            return { success: false, error: err.message };
        }
    }

    /**
     * 处理获取所有批注请求
     * @returns 获取批注响应
     */
    private static async handleGetAllAnnotations(): Promise<GetAnnotationsResponse> {
        try {
            const data = await StorageService.getAllAnnotations();
            const allAnnotations = Object.values(data).flat();
            return { success: true, annotations: allAnnotations };
        } catch (error) {
            const err = error as Error;
            return { success: false, error: err.message };
        }
    }

    /**
     * 处理导出批注请求
     * @param message 导出批注消息
     * @returns 导出批注响应
     */
    private static async handleExportAnnotations(
        message: Extract<Message, { type: MessageType.EXPORT_ANNOTATIONS }>
    ): Promise<ExportAnnotationsResponse> {
        try {
            const data = await StorageService.exportAnnotations(message.url);
            return { success: true, data };
        } catch (error) {
            const err = error as Error;
            return { success: false, error: err.message };
        }
    }
}
