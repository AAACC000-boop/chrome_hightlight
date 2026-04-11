/**
 * @fileoverview Popup消息客户端
 * @description 封装popup与background script的消息通信
 */

import {
    MessageType,
    type Message,
    type Annotation,
    type MessageResponse,
    type GetAnnotationsResponse,
    type ExportAnnotationsResponse,
} from '../shared/types';

/**
 * Popup消息客户端类
 */
export class PopupMessageClient {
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
     * 获取指定URL的批注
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
     * 获取所有批注
     * @returns 批注列表
     */
    public static async getAllAnnotations(): Promise<Annotation[]> {
        const response = await this.sendMessage<GetAnnotationsResponse>({
            type: MessageType.GET_ALL_ANNOTATIONS,
        });
        
        if (!response.success || !response.annotations) {
            throw new Error(response.error || 'Failed to get all annotations');
        }
        
        return response.annotations;
    }

    /**
     * 导出批注数据
     * @param url 可选的URL参数
     * @returns JSON字符串
     */
    public static async exportAnnotations(url?: string): Promise<string> {
        const response = await this.sendMessage<ExportAnnotationsResponse>({
            type: MessageType.EXPORT_ANNOTATIONS,
            url,
        });
        
        if (!response.success || !response.data) {
            throw new Error(response.error || 'Failed to export annotations');
        }
        
        return response.data;
    }
}
