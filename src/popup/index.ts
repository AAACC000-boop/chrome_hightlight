/**
 * @fileoverview Popup主控制器
 * @description 管理popup界面，展示批注列表和导出功能
 */

import type { Annotation } from '../shared/types';
import { HIGHLIGHT_COLORS } from '../shared/constants';
import { PopupMessageClient } from './messageClient';

/**
 * Popup控制器类
 */
class PopupController {
    private annotations: Annotation[] = [];
    private currentTabUrl: string | null = null;

    /**
     * 初始化popup
     */
    public async init(): Promise<void> {
        await this.getCurrentTabUrl();
        await this.loadAnnotations();
        this.render();
        this.bindEvents();
    }

    /**
     * 获取当前标签页URL
     */
    private async getCurrentTabUrl(): Promise<void> {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (tab && tab.url) {
                this.currentTabUrl = tab.url;
            }
        } catch (error) {
            console.error('Failed to get current tab URL:', error);
        }
    }

    /**
     * 加载批注数据
     */
    private async loadAnnotations(): Promise<void> {
        try {
            if (this.currentTabUrl) {
                this.annotations = await PopupMessageClient.getAnnotations(this.currentTabUrl);
            }
        } catch (error) {
            console.error('Failed to load annotations:', error);
            this.annotations = [];
        }
    }

    /**
     * 渲染界面
     */
    private render(): void {
        const container = document.getElementById('annotation-list');
        if (!container) return;

        if (this.annotations.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <p>当前页面暂无批注</p>
                    <p class="hint">选中文本后可添加高亮批注</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.annotations.map(annotation => this.renderAnnotationItem(annotation)).join('');
    }

    /**
     * 渲染单个批注项
     * @param annotation 批注对象
     * @returns HTML字符串
     */
    private renderAnnotationItem(annotation: Annotation): string {
        const colorConfig = HIGHLIGHT_COLORS[annotation.color];
        const date = new Date(annotation.createdAt).toLocaleString('zh-CN');
        const notePreview = annotation.note 
            ? `<div class="note-preview">${this.escapeHtml(annotation.note)}</div>` 
            : '';

        return `
            <div class="annotation-item" data-id="${annotation.id}">
                <div class="color-indicator" style="background-color: ${colorConfig.background}; border: 2px solid ${colorConfig.border}"></div>
                <div class="annotation-content">
                    <div class="annotation-text">${this.escapeHtml(annotation.text)}</div>
                    ${notePreview}
                    <div class="annotation-meta">
                        <span class="annotation-date">${date}</span>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * 转义HTML特殊字符
     * @param text 原始文本
     * @returns 转义后的文本
     */
    private escapeHtml(text: string): string {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * 绑定事件监听器
     */
    private bindEvents(): void {
        const exportBtn = document.getElementById('export-btn');
        if (exportBtn) {
            exportBtn.addEventListener('click', () => this.handleExport());
        }

        const exportAllBtn = document.getElementById('export-all-btn');
        if (exportAllBtn) {
            exportAllBtn.addEventListener('click', () => this.handleExportAll());
        }
    }

    /**
     * 处理导出当前页面批注
     */
    private async handleExport(): Promise<void> {
        if (!this.currentTabUrl) {
            alert('无法获取当前页面URL');
            return;
        }

        try {
            const data = await PopupMessageClient.exportAnnotations(this.currentTabUrl);
            this.downloadJson(data, `annotations-${this.getDateString()}.json`);
        } catch (error) {
            console.error('Failed to export annotations:', error);
            alert('导出失败');
        }
    }

    /**
     * 处理导出所有批注
     */
    private async handleExportAll(): Promise<void> {
        try {
            const data = await PopupMessageClient.exportAnnotations();
            this.downloadJson(data, `all-annotations-${this.getDateString()}.json`);
        } catch (error) {
            console.error('Failed to export all annotations:', error);
            alert('导出失败');
        }
    }

    /**
     * 获取日期字符串
     * @returns 格式化的日期字符串
     */
    private getDateString(): string {
        const now = new Date();
        return `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    }

    /**
     * 下载JSON文件
     * @param data JSON字符串
     * @param filename 文件名
     */
    private downloadJson(data: string, filename: string): void {
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
    }
}

const controller = new PopupController();
controller.init();
