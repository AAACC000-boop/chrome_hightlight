/**
 * @fileoverview 存储服务
 * @description 封装chrome.storage.local操作，提供批注数据的CRUD功能
 */

import type { Annotation, AnnotationStorage, CreateAnnotationParams, UpdateAnnotationParams } from '../shared/types';
import { STORAGE_KEY, ANNOTATION_ID_PREFIX } from '../shared/constants';

/**
 * 存储服务类
 * 负责批注数据的持久化存储和检索
 */
export class StorageService {
    /**
     * 生成唯一批注ID
     * @returns 唯一的批注标识符
     */
    private static generateId(): string {
        return `${ANNOTATION_ID_PREFIX}${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
    }

    /**
     * 获取所有批注数据
     * @returns 批注存储对象
     */
    private static async getAllData(): Promise<AnnotationStorage> {
        const result = await chrome.storage.local.get(STORAGE_KEY);
        return result[STORAGE_KEY] || {};
    }

    /**
     * 保存所有批注数据
     * @param data 批注存储对象
     */
    private static async saveAllData(data: AnnotationStorage): Promise<void> {
        await chrome.storage.local.set({ [STORAGE_KEY]: data });
    }

    /**
     * 获取指定URL的所有批注
     * @param url 页面URL
     * @returns 批注列表
     */
    public static async getAnnotations(url: string): Promise<Annotation[]> {
        const data = await this.getAllData();
        return data[url] || [];
    }

    /**
     * 获取所有批注（按URL分组）
     * @returns 批注存储对象
     */
    public static async getAllAnnotations(): Promise<AnnotationStorage> {
        return this.getAllData();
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
        const data = await this.getAllData();
        const now = Date.now();
        
        const annotation: Annotation = {
            id: this.generateId(),
            url,
            text: params.text,
            anchor: params.anchor,
            color: params.color,
            note: params.note || '',
            createdAt: now,
            updatedAt: now,
        };

        if (!data[url]) {
            data[url] = [];
        }
        data[url].push(annotation);
        
        await this.saveAllData(data);
        return annotation;
    }

    /**
     * 更新批注
     * @param url 页面URL
     * @param params 更新参数
     * @returns 更新后的批注对象，如果未找到则返回null
     */
    public static async updateAnnotation(
        url: string,
        params: UpdateAnnotationParams
    ): Promise<Annotation | null> {
        const data = await this.getAllData();
        const annotations = data[url];
        
        if (!annotations) {
            return null;
        }

        const index = annotations.findIndex(a => a.id === params.id);
        if (index === -1) {
            return null;
        }

        const annotation = annotations[index];
        if (params.color !== undefined) {
            annotation.color = params.color;
        }
        if (params.note !== undefined) {
            annotation.note = params.note;
        }
        annotation.updatedAt = Date.now();

        await this.saveAllData(data);
        return annotation;
    }

    /**
     * 删除批注
     * @param url 页面URL
     * @param annotationId 批注ID
     * @returns 是否删除成功
     */
    public static async deleteAnnotation(url: string, annotationId: string): Promise<boolean> {
        const data = await this.getAllData();
        const annotations = data[url];
        
        if (!annotations) {
            return false;
        }

        const index = annotations.findIndex(a => a.id === annotationId);
        if (index === -1) {
            return false;
        }

        annotations.splice(index, 1);
        
        if (annotations.length === 0) {
            delete data[url];
        }
        
        await this.saveAllData(data);
        return true;
    }

    /**
     * 导出批注数据为JSON字符串
     * @param url 可选的URL参数，如果提供则只导出该URL的批注
     * @returns JSON字符串
     */
    public static async exportAnnotations(url?: string): Promise<string> {
        const data = await this.getAllData();
        
        if (url) {
            const annotations = data[url] || [];
            return JSON.stringify(annotations, null, 2);
        }
        
        return JSON.stringify(data, null, 2);
    }
}
