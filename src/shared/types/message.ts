/**
 * @fileoverview 消息通信类型定义
 * @description 定义content script、background script和popup之间的消息类型
 */

import type { Annotation, CreateAnnotationParams, UpdateAnnotationParams } from './annotation';

/**
 * 消息类型枚举
 */
export enum MessageType {
    CREATE_ANNOTATION = 'CREATE_ANNOTATION',
    UPDATE_ANNOTATION = 'UPDATE_ANNOTATION',
    DELETE_ANNOTATION = 'DELETE_ANNOTATION',
    GET_ANNOTATIONS = 'GET_ANNOTATIONS',
    GET_ALL_ANNOTATIONS = 'GET_ALL_ANNOTATIONS',
    EXPORT_ANNOTATIONS = 'EXPORT_ANNOTATIONS',
}

/**
 * 消息基础接口
 */
interface BaseMessage<T extends MessageType> {
    type: T;
}

/**
 * 创建批注消息
 */
export interface CreateAnnotationMessage extends BaseMessage<MessageType.CREATE_ANNOTATION> {
    params: CreateAnnotationParams;
    url: string;
}

/**
 * 更新批注消息
 */
export interface UpdateAnnotationMessage extends BaseMessage<MessageType.UPDATE_ANNOTATION> {
    params: UpdateAnnotationParams;
    url: string;
}

/**
 * 删除批注消息
 */
export interface DeleteAnnotationMessage extends BaseMessage<MessageType.DELETE_ANNOTATION> {
    annotationId: string;
    url: string;
}

/**
 * 获取指定URL批注消息
 */
export interface GetAnnotationsMessage extends BaseMessage<MessageType.GET_ANNOTATIONS> {
    url: string;
}

/**
 * 获取所有批注消息
 */
export interface GetAllAnnotationsMessage extends BaseMessage<MessageType.GET_ALL_ANNOTATIONS> {}

/**
 * 导出批注消息
 */
export interface ExportAnnotationsMessage extends BaseMessage<MessageType.EXPORT_ANNOTATIONS> {
    url?: string;
}

/**
 * 消息联合类型
 */
export type Message =
    | CreateAnnotationMessage
    | UpdateAnnotationMessage
    | DeleteAnnotationMessage
    | GetAnnotationsMessage
    | GetAllAnnotationsMessage
    | ExportAnnotationsMessage;

/**
 * 消息响应基础接口
 */
export interface BaseResponse {
    success: boolean;
    error?: string;
}

/**
 * 创建批注响应
 */
export interface CreateAnnotationResponse extends BaseResponse {
    annotation?: Annotation;
}

/**
 * 更新批注响应
 */
export interface UpdateAnnotationResponse extends BaseResponse {
    annotation?: Annotation;
}

/**
 * 删除批注响应
 */
export interface DeleteAnnotationResponse extends BaseResponse {}

/**
 * 获取批注列表响应
 */
export interface GetAnnotationsResponse extends BaseResponse {
    annotations?: Annotation[];
}

/**
 * 导出批注响应
 */
export interface ExportAnnotationsResponse extends BaseResponse {
    data?: string;
}

/**
 * 消息响应联合类型
 */
export type MessageResponse =
    | CreateAnnotationResponse
    | UpdateAnnotationResponse
    | DeleteAnnotationResponse
    | GetAnnotationsResponse
    | ExportAnnotationsResponse;
