/**
 * @file 消息协议模块
 * @description 定义跨进程通信的消息类型、接口和类型守卫
 * @module shared/messages
 */

import type { Annotation } from './types';

/**
 * 消息类型枚举
 * 定义content script、background和popup之间的所有通信类型
 */
export enum MessageType {
  GET_ANNOTATIONS = 'GET_ANNOTATIONS',
  GET_ANNOTATIONS_RESPONSE = 'GET_ANNOTATIONS_RESPONSE',
  SAVE_ANNOTATION = 'SAVE_ANNOTATION',
  SAVE_ANNOTATION_RESPONSE = 'SAVE_ANNOTATION_RESPONSE',
  DELETE_ANNOTATION = 'DELETE_ANNOTATION',
  DELETE_ANNOTATION_RESPONSE = 'DELETE_ANNOTATION_RESPONSE',
  GET_ANNOTATIONS_BY_URL = 'GET_ANNOTATIONS_BY_URL',
  GET_ANNOTATIONS_BY_URL_RESPONSE = 'GET_ANNOTATIONS_BY_URL_RESPONSE',
  EXPORT_ANNOTATIONS = 'EXPORT_ANNOTATIONS',
  EXPORT_ANNOTATIONS_RESPONSE = 'EXPORT_ANNOTATIONS_RESPONSE'
}

/**
 * 获取所有批注请求
 */
export interface GetAnnotationsMessage {
  type: MessageType.GET_ANNOTATIONS;
}

/**
 * 获取所有批注响应
 */
export interface GetAnnotationsResponseMessage {
  type: MessageType.GET_ANNOTATIONS_RESPONSE;
  payload: Annotation[];
}

/**
 * 根据URL获取批注请求
 */
export interface GetAnnotationsByUrlMessage {
  type: MessageType.GET_ANNOTATIONS_BY_URL;
  payload: {
    url: string;
  };
}

/**
 * 根据URL获取批注响应
 */
export interface GetAnnotationsByUrlResponseMessage {
  type: MessageType.GET_ANNOTATIONS_BY_URL_RESPONSE;
  payload: Annotation[];
}

/**
 * 保存批注请求
 */
export interface SaveAnnotationMessage {
  type: MessageType.SAVE_ANNOTATION;
  payload: Annotation;
}

/**
 * 保存批注响应
 */
export interface SaveAnnotationResponseMessage {
  type: MessageType.SAVE_ANNOTATION_RESPONSE;
  payload: {
    success: boolean;
    annotation: Annotation;
  };
}

/**
 * 删除批注请求
 */
export interface DeleteAnnotationMessage {
  type: MessageType.DELETE_ANNOTATION;
  payload: {
    id: string;
  };
}

/**
 * 删除批注响应
 */
export interface DeleteAnnotationResponseMessage {
  type: MessageType.DELETE_ANNOTATION_RESPONSE;
  payload: {
    success: boolean;
    id: string;
  };
}

/**
 * 导出批注请求
 */
export interface ExportAnnotationsMessage {
  type: MessageType.EXPORT_ANNOTATIONS;
}

/**
 * 导出批注响应
 */
export interface ExportAnnotationsResponseMessage {
  type: MessageType.EXPORT_ANNOTATIONS_RESPONSE;
  payload: string;
}

/**
 * 所有消息类型联合
 */
export type Message =
  | GetAnnotationsMessage
  | GetAnnotationsResponseMessage
  | GetAnnotationsByUrlMessage
  | GetAnnotationsByUrlResponseMessage
  | SaveAnnotationMessage
  | SaveAnnotationResponseMessage
  | DeleteAnnotationMessage
  | DeleteAnnotationResponseMessage
  | ExportAnnotationsMessage
  | ExportAnnotationsResponseMessage;

/**
 * 类型守卫：判断消息是否为获取批注响应
 */
export function isGetAnnotationsResponse(msg: Message): msg is GetAnnotationsResponseMessage {
  return msg.type === MessageType.GET_ANNOTATIONS_RESPONSE;
}

/**
 * 类型守卫：判断消息是否为根据URL获取批注响应
 */
export function isGetAnnotationsByUrlResponse(msg: Message): msg is GetAnnotationsByUrlResponseMessage {
  return msg.type === MessageType.GET_ANNOTATIONS_BY_URL_RESPONSE;
}

/**
 * 类型守卫：判断消息是否为保存批注响应
 */
export function isSaveAnnotationResponse(msg: Message): msg is SaveAnnotationResponseMessage {
  return msg.type === MessageType.SAVE_ANNOTATION_RESPONSE;
}

/**
 * 类型守卫：判断消息是否为删除批注响应
 */
export function isDeleteAnnotationResponse(msg: Message): msg is DeleteAnnotationResponseMessage {
  return msg.type === MessageType.DELETE_ANNOTATION_RESPONSE;
}

/**
 * 类型守卫：判断消息是否为导出批注响应
 */
export function isExportAnnotationsResponse(msg: Message): msg is ExportAnnotationsResponseMessage {
  return msg.type === MessageType.EXPORT_ANNOTATIONS_RESPONSE;
}
