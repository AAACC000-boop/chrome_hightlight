/**
 * @fileoverview 锚点工具
 * @description 提供文本位置锚点的生成和匹配功能
 */

import type { TextAnchor } from '../shared/types';
import { CONTEXT_LENGTH } from '../shared/constants';

/**
 * 锚点工具类
 * 负责生成文本位置锚点和在页面变化后重新定位文本
 */
export class AnchorUtils {
    /**
     * 生成文本内容的简单哈希值
     * @param text 文本内容
     * @returns 哈希字符串
     */
    private static simpleHash(text: string): string {
        let hash = 0;
        for (let i = 0; i < text.length; i++) {
            const char = text.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return Math.abs(hash).toString(36);
    }

    /**
     * 获取元素的XPath路径
     * @param element DOM元素
     * @returns XPath路径字符串
     */
    private static getXPath(element: Element): string {
        if (element.id) {
            return `//*[@id="${element.id}"]`;
        }

        const parts: string[] = [];
        let current: Element | null = element;

        while (current && current.nodeType === Node.ELEMENT_NODE) {
            let index = 1;
            let sibling: Element | null = current.previousElementSibling;
            
            while (sibling) {
                if (sibling.tagName === current.tagName) {
                    index++;
                }
                sibling = sibling.previousElementSibling;
            }

            const tagName = current.tagName.toLowerCase();
            const indexPart = index > 1 ? `[${index}]` : '';
            parts.unshift(`${tagName}${indexPart}`);
            
            current = current.parentElement;
        }

        return '/' + parts.join('/');
    }

    /**
     * 根据XPath路径获取元素
     * @param xpath XPath路径
     * @returns DOM元素或null
     */
    private static getElementByXPath(xpath: string): Element | null {
        const result = document.evaluate(
            xpath,
            document,
            null,
            XPathResult.FIRST_ORDERED_NODE_TYPE,
            null
        );
        return result.singleNodeValue as Element | null;
    }

    /**
     * 获取文本节点的前后上下文
     * @param textNode 文本节点
     * @param startOffset 起始偏移
     * @param endOffset 结束偏移
     * @returns 上下文信息
     */
    private static getContext(
        textNode: Text,
        startOffset: number,
        endOffset: number
    ): { contextBefore: string; contextAfter: string } {
        const fullText = textNode.textContent || '';
        const contextBefore = fullText.substring(Math.max(0, startOffset - CONTEXT_LENGTH), startOffset);
        const contextAfter = fullText.substring(endOffset, Math.min(fullText.length, endOffset + CONTEXT_LENGTH));
        
        return { contextBefore, contextAfter };
    }

    /**
     * 从Selection创建锚点信息
     * @param selection 用户选区
     * @returns 锚点信息，如果无法创建则返回null
     */
    public static createAnchor(selection: Selection): TextAnchor | null {
        if (selection.rangeCount === 0) {
            return null;
        }

        const range = selection.getRangeAt(0);
        const startContainer = range.startContainer;
        const endContainer = range.endContainer;

        if (startContainer.nodeType !== Node.TEXT_NODE || endContainer.nodeType !== Node.TEXT_NODE) {
            return null;
        }

        const startTextNode = startContainer as Text;
        const endTextNode = endContainer as Text;

        if (startTextNode !== endTextNode) {
            return null;
        }

        const text = range.toString();
        if (!text.trim()) {
            return null;
        }

        const parentElement = startTextNode.parentElement;
        if (!parentElement) {
            return null;
        }

        const { contextBefore, contextAfter } = this.getContext(
            startTextNode,
            range.startOffset,
            range.endOffset
        );

        return {
            startOffset: range.startOffset,
            endOffset: range.endOffset,
            textHash: this.simpleHash(text),
            parentXPath: this.getXPath(parentElement),
            contextBefore,
            contextAfter,
            textContent: startTextNode.textContent || '',
        };
    }

    /**
     * 根据锚点信息查找文本范围
     * @param anchor 锚点信息
     * @returns 找到的Range对象，如果未找到则返回null
     */
    public static findRange(anchor: TextAnchor): Range | null {
        const parentElement = this.getElementByXPath(anchor.parentXPath);
        if (!parentElement) {
            return this.fuzzyMatch(anchor);
        }

        const textNodes = this.getTextNodes(parentElement);
        
        for (const textNode of textNodes) {
            const range = this.tryMatch(textNode, anchor);
            if (range) {
                return range;
            }
        }

        return this.fuzzyMatch(anchor);
    }

    /**
     * 获取元素下的所有文本节点
     * @param element DOM元素
     * @returns 文本节点数组
     */
    private static getTextNodes(element: Element): Text[] {
        const textNodes: Text[] = [];
        const walker = document.createTreeWalker(
            element,
            NodeFilter.SHOW_TEXT,
            null
        );

        let node: Text | null;
        while ((node = walker.nextNode() as Text | null)) {
            if (node.textContent && node.textContent.trim()) {
                textNodes.push(node);
            }
        }

        return textNodes;
    }

    /**
     * 尝试在文本节点中匹配锚点
     * @param textNode 文本节点
     * @param anchor 锚点信息
     * @returns 匹配到的Range或null
     */
    private static tryMatch(textNode: Text, anchor: TextAnchor): Range | null {
        const text = textNode.textContent || '';
        
        if (text !== anchor.textContent) {
            return null;
        }

        const extractedText = text.substring(anchor.startOffset, anchor.endOffset);
        const hash = this.simpleHash(extractedText);
        
        if (hash !== anchor.textHash) {
            return null;
        }

        try {
            const range = document.createRange();
            range.setStart(textNode, anchor.startOffset);
            range.setEnd(textNode, anchor.endOffset);
            return range;
        } catch {
            return null;
        }
    }

    /**
     * 模糊匹配锚点
     * 当精确匹配失败时，尝试通过上下文进行模糊匹配
     * @param anchor 锚点信息
     * @returns 匹配到的Range或null
     */
    private static fuzzyMatch(anchor: TextAnchor): Range | null {
        const allTextNodes = this.getTextNodes(document.body);
        
        for (const textNode of allTextNodes) {
            const text = textNode.textContent || '';
            
            const searchText = anchor.contextBefore + 
                text.substring(
                    Math.max(0, text.indexOf(anchor.contextBefore) + anchor.contextBefore.length),
                    text.length
                );
            
            let searchIndex = text.indexOf(anchor.contextBefore);
            if (searchIndex === -1 && anchor.contextBefore) {
                continue;
            }

            const startFromContext = searchIndex >= 0 ? searchIndex + anchor.contextBefore.length : 0;
            const possibleText = text.substring(startFromContext);
            
            if (possibleText.includes(anchor.contextAfter) || !anchor.contextAfter) {
                const targetText = anchor.textContent.substring(
                    anchor.startOffset,
                    anchor.endOffset
                );
                
                let targetIndex = text.indexOf(targetText, startFromContext);
                if (targetIndex === -1) {
                    continue;
                }

                try {
                    const range = document.createRange();
                    range.setStart(textNode, targetIndex);
                    range.setEnd(textNode, targetIndex + targetText.length);
                    return range;
                } catch {
                    continue;
                }
            }
        }

        return null;
    }
}
