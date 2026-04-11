/**
 * @fileoverview 操作条组件
 * @description 提供文本选择后的操作界面
 */

import type { HighlightColor } from '../shared/types';
import { HIGHLIGHT_COLORS, TOOLBAR_CLASS_NAME, DEFAULT_HIGHLIGHT_COLOR } from '../shared/constants';

/**
 * 操作条回调函数类型
 */
export interface ToolbarCallbacks {
    /** 高亮回调 */
    onHighlight: (color: HighlightColor) => void;
    /** 添加备注回调 */
    onAddNote: () => void;
    /** 删除批注回调 */
    onDelete: () => void;
}

/**
 * 操作条类
 * 显示在选中文本旁边，提供高亮、备注、删除等操作
 */
export class Toolbar {
    private element: HTMLElement | null = null;
    private callbacks: ToolbarCallbacks | null = null;
    private isNoteMode: boolean = false;
    private currentAnnotationId: string | null = null;

    /**
     * 创建操作条元素
     */
    private createElement(): void {
        this.element = document.createElement('div');
        this.element.className = TOOLBAR_CLASS_NAME;
        this.element.style.cssText = `
            position: absolute;
            z-index: 10000;
            background: white;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
            padding: 8px;
            display: flex;
            gap: 8px;
            align-items: center;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            font-size: 14px;
        `;

        this.createColorButtons();
        this.createActionButtons();
        
        document.body.appendChild(this.element);
    }

    /**
     * 创建颜色选择按钮
     */
    private createColorButtons(): void {
        if (!this.element) return;

        const colorContainer = document.createElement('div');
        colorContainer.style.cssText = `
            display: flex;
            gap: 4px;
            padding-right: 8px;
            border-right: 1px solid #e0e0e0;
        `;

        const colors: HighlightColor[] = ['yellow', 'green', 'blue', 'pink', 'orange'];
        
        colors.forEach(color => {
            const button = document.createElement('button');
            const colorConfig = HIGHLIGHT_COLORS[color];
            button.style.cssText = `
                width: 24px;
                height: 24px;
                border-radius: 4px;
                border: 2px solid ${colorConfig.border};
                background-color: ${colorConfig.background};
                cursor: pointer;
                transition: transform 0.2s;
            `;
            
            button.addEventListener('mouseenter', () => {
                button.style.transform = 'scale(1.1)';
            });
            button.addEventListener('mouseleave', () => {
                button.style.transform = 'scale(1)';
            });
            button.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (this.callbacks?.onHighlight) {
                    this.callbacks.onHighlight(color);
                }
                this.hide();
            });
            
            colorContainer.appendChild(button);
        });

        this.element.appendChild(colorContainer);
    }

    /**
     * 创建操作按钮
     */
    private createActionButtons(): void {
        if (!this.element) return;

        const noteButton = document.createElement('button');
        noteButton.textContent = '备注';
        noteButton.style.cssText = `
            padding: 4px 12px;
            border: 1px solid #ddd;
            border-radius: 4px;
            background: white;
            cursor: pointer;
            font-size: 13px;
            transition: background-color 0.2s;
        `;
        noteButton.addEventListener('mouseenter', () => {
            noteButton.style.backgroundColor = '#f5f5f5';
        });
        noteButton.addEventListener('mouseleave', () => {
            noteButton.style.backgroundColor = 'white';
        });
        noteButton.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (this.callbacks?.onAddNote) {
                this.callbacks.onAddNote();
            }
        });

        this.element.appendChild(noteButton);

        if (this.currentAnnotationId) {
            const deleteButton = document.createElement('button');
            deleteButton.textContent = '删除';
            deleteButton.style.cssText = `
                padding: 4px 12px;
                border: 1px solid #ff4444;
                border-radius: 4px;
                background: white;
                color: #ff4444;
                cursor: pointer;
                font-size: 13px;
                transition: background-color 0.2s;
            `;
            deleteButton.addEventListener('mouseenter', () => {
                deleteButton.style.backgroundColor = '#fff0f0';
            });
            deleteButton.addEventListener('mouseleave', () => {
                deleteButton.style.backgroundColor = 'white';
            });
            deleteButton.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (this.callbacks?.onDelete) {
                    this.callbacks.onDelete();
                }
                this.hide();
            });

            this.element.appendChild(deleteButton);
        }
    }

    /**
     * 显示操作条
     * @param x 横坐标
     * @param y 纵坐标
     * @param callbacks 回调函数
     * @param annotationId 已有批注ID（如果是编辑模式）
     */
    public show(
        x: number,
        y: number,
        callbacks: ToolbarCallbacks,
        annotationId?: string
    ): void {
        this.hide();
        
        this.currentAnnotationId = annotationId || null;
        this.callbacks = callbacks;
        this.createElement();

        if (!this.element) return;

        const rect = this.element.getBoundingClientRect();
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;

        let left = x;
        let top = y + 10;

        if (left + rect.width > viewportWidth - 10) {
            left = viewportWidth - rect.width - 10;
        }
        if (left < 10) {
            left = 10;
        }

        if (top + rect.height > viewportHeight - 10) {
            top = y - rect.height - 10;
        }

        this.element.style.left = `${left}px`;
        this.element.style.top = `${top}px`;
    }

    /**
     * 隐藏操作条
     */
    public hide(): void {
        if (this.element) {
            this.element.remove();
            this.element = null;
        }
        this.callbacks = null;
        this.currentAnnotationId = null;
        this.isNoteMode = false;
    }

    /**
     * 检查操作条是否可见
     * @returns 是否可见
     */
    public isVisible(): boolean {
        return this.element !== null;
    }
}

/**
 * 备注对话框类
 * 用于添加或编辑批注备注
 */
export class NoteDialog {
    private element: HTMLElement | null = null;
    private textarea: HTMLTextAreaElement | null = null;
    private onSave: ((note: string) => void) | null = null;

    /**
     * 显示备注对话框
     * @param x 横坐标
     * @param y 纵坐标
     * @param initialNote 初始备注内容
     * @param onSave 保存回调
     */
    public show(x: number, y: number, initialNote: string, onSave: (note: string) => void): void {
        this.hide();
        this.onSave = onSave;

        this.element = document.createElement('div');
        this.element.style.cssText = `
            position: absolute;
            z-index: 10001;
            background: white;
            border-radius: 8px;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
            padding: 16px;
            width: 300px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        `;

        const title = document.createElement('div');
        title.textContent = '添加备注';
        title.style.cssText = `
            font-size: 14px;
            font-weight: 600;
            margin-bottom: 12px;
            color: #333;
        `;
        this.element.appendChild(title);

        this.textarea = document.createElement('textarea');
        this.textarea.value = initialNote;
        this.textarea.style.cssText = `
            width: 100%;
            height: 80px;
            border: 1px solid #ddd;
            border-radius: 4px;
            padding: 8px;
            font-size: 13px;
            resize: none;
            box-sizing: border-box;
            font-family: inherit;
        `;
        this.element.appendChild(this.textarea);

        const buttonContainer = document.createElement('div');
        buttonContainer.style.cssText = `
            display: flex;
            justify-content: flex-end;
            gap: 8px;
            margin-top: 12px;
        `;

        const cancelButton = document.createElement('button');
        cancelButton.textContent = '取消';
        cancelButton.style.cssText = `
            padding: 6px 16px;
            border: 1px solid #ddd;
            border-radius: 4px;
            background: white;
            cursor: pointer;
            font-size: 13px;
        `;
        cancelButton.addEventListener('click', () => this.hide());

        const saveButton = document.createElement('button');
        saveButton.textContent = '保存';
        saveButton.style.cssText = `
            padding: 6px 16px;
            border: none;
            border-radius: 4px;
            background: #4285f4;
            color: white;
            cursor: pointer;
            font-size: 13px;
        `;
        saveButton.addEventListener('click', () => {
            if (this.onSave && this.textarea) {
                this.onSave(this.textarea.value);
            }
            this.hide();
        });

        buttonContainer.appendChild(cancelButton);
        buttonContainer.appendChild(saveButton);
        this.element.appendChild(buttonContainer);

        document.body.appendChild(this.element);

        const rect = this.element.getBoundingClientRect();
        let left = x;
        let top = y;

        if (left + rect.width > window.innerWidth - 10) {
            left = window.innerWidth - rect.width - 10;
        }
        if (top + rect.height > window.innerHeight - 10) {
            top = window.innerHeight - rect.height - 10;
        }

        this.element.style.left = `${left}px`;
        this.element.style.top = `${top}px`;

        this.textarea.focus();
    }

    /**
     * 隐藏对话框
     */
    public hide(): void {
        if (this.element) {
            this.element.remove();
            this.element = null;
        }
        this.textarea = null;
        this.onSave = null;
    }
}
