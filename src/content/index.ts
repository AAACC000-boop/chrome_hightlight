/**
 * @file Content入口
 * @description Content Script 入口文件，初始化主控制器
 * @module content
 */

import './styles.css';
import { controller } from './controller';

/**
 * 初始化Content Script
 */
function init(): void {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      controller.init();
    });
  } else {
    controller.init();
  }
}

init();
