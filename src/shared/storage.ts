/**
 * @fileoverview 存储管理模块
 * 负责与chrome.storage.local交互，管理批注数据的持久化
 */

import type { Annotation, StorageData } from './types.js';
import { isValidAnnotation } from './utils.js';

/**
 * 存储键名
 */
const STORAGE_KEY = 'highlight_annotations';

/**
 * 插件版本
 */
const VERSION = '1.0.0';

/**
 * 获取存储数据
 * @returns {Promise<StorageData>} 存储的数据
 */
export async function getStorageData(): Promise<StorageData> {
  try {
    const result = await chrome.storage.local.get(STORAGE_KEY);
    const data = result[STORAGE_KEY] as StorageData | undefined;
    
    if (!data) {
      return {
        annotations: {},
        version: VERSION
      };
    }
    
    return data;
  } catch (error) {
    console.error('Failed to get storage data:', error);
    return {
      annotations: {},
      version: VERSION
    };
  }
}

/**
 * 保存存储数据
 * @param {StorageData} data - 要保存的数据
 * @returns {Promise<void>}
 */
export async function setStorageData(data: StorageData): Promise<void> {
  try {
    await chrome.storage.local.set({ [STORAGE_KEY]: data });
  } catch (error) {
    console.error('Failed to set storage data:', error);
    throw error;
  }
}

/**
 * 获取指定URL的所有批注
 * @param {string} url - 页面URL
 * @returns {Promise<Annotation[]>} 批注数组
 */
export async function getAnnotationsByUrl(url: string): Promise<Annotation[]> {
  const data = await getStorageData();
  return data.annotations[url] || [];
}

/**
 * 获取所有批注
 * @returns {Promise<Annotation[]>} 所有批注数组
 */
export async function getAllAnnotations(): Promise<Annotation[]> {
  const data = await getStorageData();
  return Object.values(data.annotations).flat();
}

/**
 * 保存批注
 * @param {Annotation} annotation - 要保存的批注
 * @returns {Promise<void>}
 */
export async function saveAnnotation(annotation: Annotation): Promise<void> {
  if (!isValidAnnotation(annotation)) {
    throw new Error('Invalid annotation data');
  }

  const data = await getStorageData();
  
  if (!data.annotations[annotation.url]) {
    data.annotations[annotation.url] = [];
  }
  
  const existingIndex = data.annotations[annotation.url].findIndex(
    a => a.id === annotation.id
  );
  
  if (existingIndex >= 0) {
    data.annotations[annotation.url][existingIndex] = annotation;
  } else {
    data.annotations[annotation.url].push(annotation);
  }
  
  await setStorageData(data);
}

/**
 * 更新批注
 * @param {string} id - 批注ID
 * @param {Partial<Pick<Annotation, 'color' | 'note'>>} updates - 更新的字段
 * @returns {Promise<Annotation | null>} 更新后的批注，未找到返回null
 */
export async function updateAnnotation(
  id: string,
  updates: Partial<Pick<Annotation, 'color' | 'note'>>
): Promise<Annotation | null> {
  const data = await getStorageData();
  
  for (const url of Object.keys(data.annotations)) {
    const index = data.annotations[url].findIndex(a => a.id === id);
    if (index >= 0) {
      const annotation = data.annotations[url][index];
      
      if (updates.color !== undefined) {
        annotation.color = updates.color;
      }
      if (updates.note !== undefined) {
        annotation.note = updates.note;
      }
      
      annotation.updatedAt = Date.now();
      
      await setStorageData(data);
      return annotation;
    }
  }
  
  return null;
}

/**
 * 删除批注
 * @param {string} id - 批注ID
 * @returns {Promise<boolean>} 是否成功删除
 */
export async function deleteAnnotation(id: string): Promise<boolean> {
  const data = await getStorageData();
  
  for (const url of Object.keys(data.annotations)) {
    const index = data.annotations[url].findIndex(a => a.id === id);
    if (index >= 0) {
      data.annotations[url].splice(index, 1);
      
      if (data.annotations[url].length === 0) {
        delete data.annotations[url];
      }
      
      await setStorageData(data);
      return true;
    }
  }
  
  return false;
}

/**
 * 删除指定URL的所有批注
 * @param {string} url - 页面URL
 * @returns {Promise<void>}
 */
export async function deleteAnnotationsByUrl(url: string): Promise<void> {
  const data = await getStorageData();
  
  if (data.annotations[url]) {
    delete data.annotations[url];
    await setStorageData(data);
  }
}

/**
 * 清除所有批注数据
 * @returns {Promise<void>}
 */
export async function clearAllAnnotations(): Promise<void> {
  await setStorageData({
    annotations: {},
    version: VERSION
  });
}

/**
 * 获取批注数量统计
 * @returns {Promise<{total: number, byUrl: Record<string, number>}>} 统计信息
 */
export async function getAnnotationStats(): Promise<{
  total: number;
  byUrl: Record<string, number>;
}> {
  const data = await getStorageData();
  const byUrl: Record<string, number> = {};
  let total = 0;
  
  for (const [url, annotations] of Object.entries(data.annotations)) {
    byUrl[url] = annotations.length;
    total += annotations.length;
  }
  
  return { total, byUrl };
}
