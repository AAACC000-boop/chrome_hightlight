/**
 * @file 存储服务模块
 * @description 封装chrome.storage.local操作，管理批注的持久化存储
 * @module background/storage
 */

import type { Annotation } from '../shared/types';
import { normalizeUrl } from '../shared/utils';

const STORAGE_KEY = 'annotations';

/**
 * 存储服务类
 * 封装chrome.storage.local操作
 */
export class AnnotationStorage {
  /**
   * 获取所有批注
   * @returns {Promise<Annotation[]>} 所有批注的数组
   */
  async getAll(): Promise<Annotation[]> {
    const result = await chrome.storage.local.get(STORAGE_KEY);
    return (result[STORAGE_KEY] as Annotation[]) || [];
  }

  /**
   * 根据URL获取批注
   * @param {string} url - 页面URL
   * @returns {Promise<Annotation[]>} 匹配URL的批注数组
   */
  async getByUrl(url: string): Promise<Annotation[]> {
    const annotations = await this.getAll();
    const normalizedTargetUrl = normalizeUrl(url);
    return annotations.filter((a) => normalizeUrl(a.url) === normalizedTargetUrl);
  }

  /**
   * 保存批注
   * @param {Annotation} annotation - 要保存的批注对象
   * @returns {Promise<Annotation>} 保存后的批注
   */
  async save(annotation: Annotation): Promise<Annotation> {
    const annotations = await this.getAll();
    const existingIndex = annotations.findIndex((a) => a.id === annotation.id);

    if (existingIndex >= 0) {
      annotations[existingIndex] = annotation;
    } else {
      annotations.push(annotation);
    }

    await chrome.storage.local.set({ [STORAGE_KEY]: annotations });
    return annotation;
  }

  /**
   * 删除批注
   * @param {string} id - 批注ID
   * @returns {Promise<boolean>} 是否删除成功
   */
  async delete(id: string): Promise<boolean> {
    const annotations = await this.getAll();
    const filtered = annotations.filter((a) => a.id !== id);

    if (filtered.length === annotations.length) {
      return false;
    }

    await chrome.storage.local.set({ [STORAGE_KEY]: filtered });
    return true;
  }

  /**
   * 导出所有批注为JSON字符串
   * @returns {Promise<string>} JSON格式的批注数据
   */
  async exportToJson(): Promise<string> {
    const annotations = await this.getAll();
    const exportData = {
      version: '1.0',
      exportedAt: Date.now(),
      count: annotations.length,
      annotations
    };
    return JSON.stringify(exportData, null, 2);
  }
}

export const storage = new AnnotationStorage();
