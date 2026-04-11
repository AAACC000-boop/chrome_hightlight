/**
 * @fileoverview 构建配置
 * @description 定义构建输出的目录结构
 */

export const buildConfig = {
    outputDir: 'dist',
    copyFiles: [
        { from: 'public/manifest.json', to: 'manifest.json' },
        { from: 'src/content/content.css', to: 'content/content.css' },
        { from: 'src/popup/popup.html', to: 'popup/popup.html' },
        { from: 'src/popup/popup.css', to: 'popup/popup.css' },
    ],
};
