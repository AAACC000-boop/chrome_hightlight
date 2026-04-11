/**
 * @fileoverview Content Script主控制器
 * @description 协调各个组件，处理用户交互和批注恢复
 */

import type { Annotation, HighlightColor } from '../shared/types';
import { DEFAULT_HIGHLIGHT_COLOR } from '../shared/constants';
import { MessageClient } from './messageClient';
import { AnchorUtils } from './anchorUtils';
import { HighlightRenderer } from './highlightRenderer';
import { Toolbar, NoteDialog } from './toolbar';

/**
 * 主控制器类
 * 负责初始化各个组件并协调它们的工作
 */
class ContentController {
    private renderer: HighlightRenderer;
    private toolbar: Toolbar;
    private noteDialog: NoteDialog;
    private currentSelection: Selection | null = null;
    private currentAnnotationId: string | null = null;
    private url: string;

    /**
     * 构造函数
     */
    constructor() {
        this.renderer = HighlightRenderer.getInstance();
        this.toolbar = new Toolbar();
        this.noteDialog = new NoteDialog();
        this.url = window.location.href;
    }

    /**
     * 初始化控制器
     */
    public async init(): Promise<void> {
        await this.loadAnnotations();
        this.bindEvents();
        console.log('Highlight Annotation content script initialized');
    }

    /**
     * 加载并恢复当前页面的批注
     */
    private async loadAnnotations(): Promise<void> {
        try {
            const annotations = await MessageClient.getAnnotations(this.url);
            const successCount = this.renderer.renderAll(annotations);
            console.log(`Restored ${successCount}/${annotations.length} annotations`);
        } catch (error) {
            console.error('Failed to load annotations:', error);
        }
    }

    /**
     * 绑定事件监听器
     */
    private bindEvents(): void {
        document.addEventListener('mouseup', this.handleMouseUp.bind(this));
        document.addEventListener('mousedown', this.handleMouseDown.bind(this));
        document.addEventListener('click', this.handleClick.bind(this));
        document.addEventListener('keydown', this.handleKeyDown.bind(this));
    }

    /**
     * 处理鼠标抬起事件
     * @param event 鼠标事件
     */
    private handleMouseUp(event: MouseEvent): void {
        if (event.button !== 0) {
            return;
        }

        setTimeout(() => {
            const selection = window.getSelection();
            if (!selection || selection.isCollapsed || !selection.toString().trim()) {
                return;
            }

            this.currentSelection = selection;
            this.currentAnnotationId = null;
            
            const range = selection.getRangeAt(0);
            const rect = range.getBoundingClientRect();
            
            this.toolbar.show(
                rect.left + window.scrollX,
                rect.bottom + window.scrollY,
                {
                    onHighlight: (color) => this.handleHighlight(color),
                    onAddNote: () => this.handleAddNote(),
                    onDelete: () => this.handleDelete(),
                }
            );
        }, 10);
    }

    /**
     * 处理鼠标按下事件
     * @param event 鼠标事件
     */
    private handleMouseDown(event: MouseEvent): void {
        const target = event.target as Element;
        
        if (this.toolbar.isVisible() && !this.toolbar.isVisible()) {
            this.toolbar.hide();
        }

        const annotationId = this.renderer.getAnnotationIdAt(target);
        if (annotationId) {
            this.currentAnnotationId = annotationId;
        }
    }

    /**
     * 处理点击事件
     * @param event 鼠标事件
     */
    private handleClick(event: MouseEvent): void {
        const target = event.target as Element;
        const annotationId = this.renderer.getAnnotationIdAt(target);
        
        if (annotationId) {
            event.preventDefault();
            event.stopPropagation();
            
            this.currentAnnotationId = annotationId;
            
            const rect = target.getBoundingClientRect();
            this.toolbar.show(
                rect.left + window.scrollX,
                rect.bottom + window.scrollY,
                {
                    onHighlight: (color) => this.handleUpdateColor(color),
                    onAddNote: () => this.handleEditNote(),
                    onDelete: () => this.handleDelete(),
                },
                annotationId
            );
        }
    }

    /**
     * 处理键盘事件
     * @param event 键盘事件
     */
    private handleKeyDown(event: KeyboardEvent): void {
        if (event.key === 'Escape') {
            this.toolbar.hide();
            this.noteDialog.hide();
        }
    }

    /**
     * 处理高亮操作
     * @param color 高亮颜色
     */
    private async handleHighlight(color: HighlightColor): Promise<void> {
        if (!this.currentSelection) {
            return;
        }

        const anchor = AnchorUtils.createAnchor(this.currentSelection);
        if (!anchor) {
            return;
        }

        const text = this.currentSelection.toString();

        try {
            const annotation = await MessageClient.createAnnotation(this.url, {
                text,
                anchor,
                color,
            });

            this.renderer.render(annotation);
            this.currentSelection.removeAllRanges();
            this.currentSelection = null;
        } catch (error) {
            console.error('Failed to create annotation:', error);
        }
    }

    /**
     * 处理添加备注操作
     */
    private handleAddNote(): void {
        if (!this.currentSelection) {
            return;
        }

        const rect = this.currentSelection.getRangeAt(0).getBoundingClientRect();
        
        this.noteDialog.show(
            rect.left + window.scrollX,
            rect.bottom + window.scrollY,
            '',
            async (note: string) => {
                const anchor = AnchorUtils.createAnchor(this.currentSelection!);
                if (!anchor) {
                    return;
                }

                const text = this.currentSelection!.toString();

                try {
                    const annotation = await MessageClient.createAnnotation(this.url, {
                        text,
                        anchor,
                        color: DEFAULT_HIGHLIGHT_COLOR,
                        note,
                    });

                    this.renderer.render(annotation);
                    this.currentSelection!.removeAllRanges();
                    this.currentSelection = null;
                } catch (error) {
                    console.error('Failed to create annotation with note:', error);
                }
            }
        );
    }

    /**
     * 处理更新颜色操作
     * @param color 新颜色
     */
    private async handleUpdateColor(color: HighlightColor): Promise<void> {
        if (!this.currentAnnotationId) {
            return;
        }

        try {
            await MessageClient.updateAnnotation(this.url, {
                id: this.currentAnnotationId,
                color,
            });

            this.renderer.updateColor(this.currentAnnotationId, color);
        } catch (error) {
            console.error('Failed to update annotation color:', error);
        }
    }

    /**
     * 处理编辑备注操作
     */
    private handleEditNote(): void {
        if (!this.currentAnnotationId) {
            return;
        }

        const annotations = this.renderer.getRenderedAnnotations();
        const annotation = annotations.find(a => a.id === this.currentAnnotationId);
        
        if (!annotation) {
            return;
        }

        const highlightElements = document.querySelectorAll(
            `[data-annotation-id="${this.currentAnnotationId}"]`
        );
        
        if (highlightElements.length === 0) {
            return;
        }

        const rect = highlightElements[0].getBoundingClientRect();
        
        this.noteDialog.show(
            rect.left + window.scrollX,
            rect.bottom + window.scrollY,
            annotation.note,
            async (note: string) => {
                try {
                    await MessageClient.updateAnnotation(this.url, {
                        id: this.currentAnnotationId!,
                        note,
                    });
                } catch (error) {
                    console.error('Failed to update annotation note:', error);
                }
            }
        );
    }

    /**
     * 处理删除操作
     */
    private async handleDelete(): Promise<void> {
        if (!this.currentAnnotationId) {
            return;
        }

        try {
            await MessageClient.deleteAnnotation(this.url, this.currentAnnotationId);
            this.renderer.remove(this.currentAnnotationId);
            this.currentAnnotationId = null;
        } catch (error) {
            console.error('Failed to delete annotation:', error);
        }
    }
}

const controller = new ContentController();
controller.init();
