/**
 * @fileoverview 高亮渲染器
 * @description 负责在页面上渲染和管理高亮元素
 */

import type { Annotation, HighlightColor } from '../shared/types';
import { HIGHLIGHT_COLORS, HIGHLIGHT_CLASS_NAME, HIGHLIGHT_DATA_ID } from '../shared/constants';
import { AnchorUtils } from './anchorUtils';

/**
 * 高亮渲染器类
 * 负责创建、更新和删除页面上的高亮元素
 */
export class HighlightRenderer {
    private static instance: HighlightRenderer | null = null;
    private annotations: Map<string, Annotation> = new Map();
    private highlightElements: Map<string, HTMLElement[]> = new Map();

    private constructor() {}

    /**
     * 获取单例实例
     * @returns HighlightRenderer实例
     */
    public static getInstance(): HighlightRenderer {
        if (!this.instance) {
            this.instance = new HighlightRenderer();
        }
        return this.instance;
    }

    /**
     * 渲染批注高亮
     * @param annotation 批注对象
     * @returns 是否渲染成功
     */
    public render(annotation: Annotation): boolean {
        if (this.annotations.has(annotation.id)) {
            return true;
        }

        const range = AnchorUtils.findRange(annotation.anchor);
        if (!range) {
            return false;
        }

        try {
            const elements = this.highlightRange(range, annotation.id, annotation.color);
            this.annotations.set(annotation.id, annotation);
            this.highlightElements.set(annotation.id, elements);
            return true;
        } catch {
            return false;
        }
    }

    /**
     * 批量渲染批注高亮
     * @param annotations 批注列表
     * @returns 成功渲染的数量
     */
    public renderAll(annotations: Annotation[]): number {
        let successCount = 0;
        for (const annotation of annotations) {
            if (this.render(annotation)) {
                successCount++;
            }
        }
        return successCount;
    }

    /**
     * 更新高亮颜色
     * @param annotationId 批注ID
     * @param color 新颜色
     */
    public updateColor(annotationId: string, color: HighlightColor): void {
        const elements = this.highlightElements.get(annotationId);
        if (!elements) {
            return;
        }

        const colorConfig = HIGHLIGHT_COLORS[color];
        elements.forEach(element => {
            element.style.backgroundColor = colorConfig.background;
            element.style.borderBottom = `2px solid ${colorConfig.border}`;
        });

        const annotation = this.annotations.get(annotationId);
        if (annotation) {
            annotation.color = color;
        }
    }

    /**
     * 移除高亮
     * @param annotationId 批注ID
     */
    public remove(annotationId: string): void {
        const elements = this.highlightElements.get(annotationId);
        if (!elements) {
            return;
        }

        elements.forEach(element => {
            const parent = element.parentNode;
            if (parent) {
                while (element.firstChild) {
                    parent.insertBefore(element.firstChild, element);
                }
                parent.removeChild(element);
            }
        });

        this.annotations.delete(annotationId);
        this.highlightElements.delete(annotationId);
    }

    /**
     * 获取指定位置的高亮批注ID
     * @param element DOM元素
     * @returns 批注ID或null
     */
    public getAnnotationIdAt(element: Element): string | null {
        const highlightElement = element.closest(`.${HIGHLIGHT_CLASS_NAME}`);
        if (highlightElement) {
            return highlightElement.getAttribute(HIGHLIGHT_DATA_ID);
        }
        return null;
    }

    /**
     * 获取所有已渲染的批注
     * @returns 批注列表
     */
    public getRenderedAnnotations(): Annotation[] {
        return Array.from(this.annotations.values());
    }

    /**
     * 高亮指定范围
     * @param range 文本范围
     * @param annotationId 批注ID
     * @param color 高亮颜色
     * @returns 创建的高亮元素数组
     */
    private highlightRange(
        range: Range,
        annotationId: string,
        color: HighlightColor
    ): HTMLElement[] {
        const colorConfig = HIGHLIGHT_COLORS[color];
        const elements: HTMLElement[] = [];

        const fragment = range.extractContents();
        const spans: HTMLElement[] = [];

        const processNode = (node: Node): void => {
            if (node.nodeType === Node.TEXT_NODE) {
                const span = document.createElement('span');
                span.className = HIGHLIGHT_CLASS_NAME;
                span.setAttribute(HIGHLIGHT_DATA_ID, annotationId);
                span.style.backgroundColor = colorConfig.background;
                span.style.borderBottom = `2px solid ${colorConfig.border}`;
                span.style.cursor = 'pointer';
                span.style.transition = 'background-color 0.2s';
                
                span.addEventListener('mouseenter', () => {
                    span.style.backgroundColor = colorConfig.background.replace('0.4', '0.6');
                });
                span.addEventListener('mouseleave', () => {
                    span.style.backgroundColor = colorConfig.background;
                });
                
                span.appendChild(node.cloneNode(true));
                spans.push(span);
            } else if (node.nodeType === Node.ELEMENT_NODE) {
                const element = node as Element;
                const newElement = element.cloneNode(false) as Element;
                
                element.childNodes.forEach(child => {
                    processNode(child);
                });
                
                if (spans.length > 0) {
                    const lastSpan = spans[spans.length - 1];
                    if (lastSpan.contains(newElement) || newElement.contains(lastSpan)) {
                        return;
                    }
                }
            }
        };

        fragment.childNodes.forEach(node => processNode(node));

        if (spans.length === 0) {
            const span = document.createElement('span');
            span.className = HIGHLIGHT_CLASS_NAME;
            span.setAttribute(HIGHLIGHT_DATA_ID, annotationId);
            span.style.backgroundColor = colorConfig.background;
            span.style.borderBottom = `2px solid ${colorConfig.border}`;
            span.style.cursor = 'pointer';
            span.style.transition = 'background-color 0.2s';
            span.appendChild(fragment);
            spans.push(span);
        }

        spans.forEach(span => {
            range.insertNode(span);
            elements.push(span);
        });

        return elements;
    }

    /**
     * 清除所有高亮
     */
    public clearAll(): void {
        this.annotations.forEach((_, id) => this.remove(id));
    }
}
