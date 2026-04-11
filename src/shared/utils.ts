/**
 * @file 工具函数模块
 * @description 通用工具函数：ID生成、URL规范化、防抖、消息发送、节点验证等
 * @module shared/utils
 */

/**
 * 生成唯一ID
 * 使用时间戳+随机数策略
 * @returns {string} 唯一标识符
 */
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * 规范化URL
 * 去除哈希和搜索参数，用于存储和匹配
 * @param {string} url - 原始URL
 * @returns {string} 规范化后的URL（仅保留origin和pathname）
 */
export function normalizeUrl(url: string): string {
  try {
    const urlObj = new URL(url);
    return `${urlObj.origin}${urlObj.pathname}`;
  } catch {
    return url;
  }
}

/**
 * 防抖函数
 * 用于优化频繁触发的事件
 * @template T - 函数类型
 * @param {T} fn - 需要防抖的函数
 * @param {number} delay - 延迟毫秒数
 * @returns {(...args: Parameters<T>) => void} 防抖后的函数
 */
export function debounce<T extends (...args: any[]) => any>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timer: number | null = null;

  return (...args: Parameters<T>) => {
    if (timer) {
      clearTimeout(timer);
    }
    timer = window.setTimeout(() => fn(...args), delay);
  };
}

/**
 * 安全地执行异步消息发送
 * @template T - 返回值类型
 * @param {unknown} message - 要发送的消息
 * @returns {Promise<T>} 消息响应结果
 */
export async function sendMessage<T>(message: unknown): Promise<T> {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(message, (response) => {
      if (chrome.runtime.lastError) {
        reject(chrome.runtime.lastError);
      } else {
        resolve(response as T);
      }
    });
  });
}

/**
 * 检查节点是否为有效文本节点
 * @param {Node} node - 待检查的DOM节点
 * @returns {node is Text} 是否为有效文本节点
 */
export function isValidTextNode(node: Node): node is Text {
  return (
    node.nodeType === Node.TEXT_NODE &&
    node.textContent !== null &&
    node.textContent.trim().length > 0
  );
}

/**
 * 检查当前选择是否有效
 * @param {Selection} selection - 文本选择对象
 * @returns {boolean} 选择是否有效
 */
export function isValidSelection(selection: Selection): boolean {
  if (selection.isCollapsed) return false;
  if (selection.rangeCount === 0) return false;

  const range = selection.getRangeAt(0);
  const text = range.toString().trim();

  if (text.length === 0) return false;
  if (!isValidTextNode(range.startContainer)) return false;
  if (!isValidTextNode(range.endContainer)) return false;
  if (range.startContainer !== range.endContainer) return false;

  return true;
}
