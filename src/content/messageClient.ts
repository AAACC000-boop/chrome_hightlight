/**
 * @fileoverview 消息客户端
 * @description 封装与background script的消息通信
 */

import {
    MessageType,
    type Message,
    type CreateAnnotationParams,
    type UpdateAnnotationParams,
    type Annotation,
    type MessageResponse,
    type GetAnnotationsResponse,
    type CreateAnnotationResponse,
    type UpdateAnnotationResponse,
    type DeleteAnnotationResponse,
} from '../shared/types';

/**
 * 消息客户端类
 * 提供与background script通信的API
 */
export class MessageClient {
    /**
     * 发送消息到background script
     * @param message 消息对象
     * @returns 消息响应
     */
    private static async sendMessage<T extends MessageResponse>(message: Message): Promise<T> {
        const response = await chrome.runtime.sendMessage(message) as T;
        return response;
    }

    /**
     * 获取当前页面的所有批注
     * @param url 页面URL
     * @returns 批注列表
     */
    public static async getAnnotations(url: string): Promise<Annotation[]> {
        const response = await this.sendMessage<GetAnnotationsResponse>({
            type: MessageType.GET_ANNOTATIONS,
            url,
        });
        
        if (!response.success || !response.annotations) {
            throw new Error(response.error || 'Failed to get annotations');
        }
        
        return response.annotations;
    }

    /**
     * 创建新批注
     * @param url 页面URL
     * @param params 创建参数
     * @returns 创建的批注对象
     */
    public static async createAnnotation(
        url: string,
        params: CreateAnnotationParams
    ): Promise<Annotation> {
        const response = await this.sendMessage<CreateAnnotationResponse>({
            type: MessageType.CREATE_ANNOTATION,
            url,
            params,
        });
        
        if (!response.success || !response.annotation) {
            throw new Error(response.error || 'Failed to create annotation');
        }
        
        return response.annotation;
    }

    /**
     * 更新批注
     * @param url 页面URL
     * @param params 更新参数
     * @returns 更新后的批注对象
     */
    public static async updateAnnotation(
        url: string,
        params: UpdateAnnotationParams
    ): Promise<Annotation> {
        const response = await this.sendMessage<UpdateAnnotationResponse>({
            type: MessageType.UPDATE_ANNOTATION,
            url,
            params,
        });
        
        if (!response.success || !response.annotation) {
            throw new Error(response.error || 'Failed to update annotation');
        }
        
        return response.annotation;
    }

    /**
     * 删除批注
     * @param url 页面URL
     * @param annotationId 批注ID
     */
    public static async deleteAnnotation(url: string, annotationId: string): Promise<void> {
        const response = await this.sendMessage<DeleteAnnotationResponse>({
            type: MessageType.DELETE_ANNOTATION,
            url,
            annotationId,
        });
        
        if (!response.success) {
            throw new Error(response.error || 'Failed to delete annotation');
        }
    }
}
