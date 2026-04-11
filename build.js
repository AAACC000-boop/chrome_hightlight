const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');

const distDir = path.join(__dirname, 'dist');

async function build() {
    if (fs.existsSync(distDir)) {
        fs.rmSync(distDir, { recursive: true });
    }
    fs.mkdirSync(distDir, { recursive: true });

    console.log('Building background script...');
    await esbuild.build({
        entryPoints: ['src/background/index.ts'],
        bundle: true,
        outfile: 'dist/background.js',
        format: 'iife',
        platform: 'browser',
        target: ['chrome110'],
        minify: false,
        sourcemap: true,
    });

    console.log('Building content script...');
    await esbuild.build({
        entryPoints: ['src/content/index.ts'],
        bundle: true,
        outfile: 'dist/content.js',
        format: 'iife',
        platform: 'browser',
        target: ['chrome110'],
        minify: false,
        sourcemap: true,
    });

    console.log('Building popup script...');
    await esbuild.build({
        entryPoints: ['src/popup/index.ts'],
        bundle: true,
        outfile: 'dist/popup.js',
        format: 'iife',
        platform: 'browser',
        target: ['chrome110'],
        minify: false,
        sourcemap: true,
    });

    console.log('Copying static files...');
    const copyOperations = [
        { from: 'public/manifest.json', to: 'manifest.json' },
        { from: 'src/content/content.css', to: 'content.css' },
        { from: 'src/popup/popup.html', to: 'popup.html' },
        { from: 'src/popup/popup.css', to: 'popup.css' },
    ];

    copyOperations.forEach(({ from, to }) => {
        const sourcePath = path.join(__dirname, from);
        const targetPath = path.join(distDir, to);
        
        if (fs.existsSync(sourcePath)) {
            fs.copyFileSync(sourcePath, targetPath);
            console.log(`Copied: ${from} -> ${to}`);
        }
    });

    const iconsDir = path.join(distDir, 'icons');
    if (!fs.existsSync(iconsDir)) {
        fs.mkdirSync(iconsDir, { recursive: true });
    }

    const createSimplePng = (size) => {
        const header = Buffer.from([
            0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
        ]);
        
        const createChunk = (type, data) => {
            const typeBuffer = Buffer.from(type);
            const length = Buffer.alloc(4);
            length.writeUInt32BE(data.length, 0);
            
            const crcData = Buffer.concat([typeBuffer, data]);
            let crc = 0xFFFFFFFF;
            for (let i = 0; i < crcData.length; i++) {
                crc ^= crcData[i];
                for (let j = 0; j < 8; j++) {
                    crc = (crc >>> 1) ^ (crc & 1 ? 0xEDB88320 : 0);
                }
            }
            crc = ~crc >>> 0;
            const crcBuffer = Buffer.alloc(4);
            crcBuffer.writeUInt32BE(crc, 0);
            
            return Buffer.concat([length, typeBuffer, data, crcBuffer]);
        };
        
        const ihdrData = Buffer.alloc(13);
        ihdrData.writeUInt32BE(size, 0);
        ihdrData.writeUInt32BE(size, 4);
        ihdrData.writeUInt8(8, 8);
        ihdrData.writeUInt8(6, 9);
        ihdrData.writeUInt8(0, 10);
        ihdrData.writeUInt8(0, 11);
        ihdrData.writeUInt8(0, 12);
        
        const ihdr = createChunk('IHDR', ihdrData);
        
        const zlib = require('zlib');
        const rawData = Buffer.alloc((size * 4 + 1) * size);
        
        for (let y = 0; y < size; y++) {
            const rowStart = y * (size * 4 + 1);
            rawData[rowStart] = 0;
            for (let x = 0; x < size; x++) {
                const pixelStart = rowStart + 1 + x * 4;
                const cx = size / 2;
                const cy = size / 2;
                const r = size / 2 - 2;
                const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
                
                if (dist <= r) {
                    rawData[pixelStart] = 102;
                    rawData[pixelStart + 1] = 126;
                    rawData[pixelStart + 2] = 234;
                    rawData[pixelStart + 3] = 255;
                } else {
                    rawData[pixelStart] = 0;
                    rawData[pixelStart + 1] = 0;
                    rawData[pixelStart + 2] = 0;
                    rawData[pixelStart + 3] = 0;
                }
            }
        }
        
        const compressed = zlib.deflateSync(rawData);
        const idat = createChunk('IDAT', compressed);
        
        const iend = createChunk('IEND', Buffer.alloc(0));
        
        return Buffer.concat([header, ihdr, idat, iend]);
    };

    const iconSizes = [16, 48, 128];
    iconSizes.forEach(size => {
        const iconPath = path.join(iconsDir, `icon${size}.png`);
        const pngData = createSimplePng(size);
        fs.writeFileSync(iconPath, pngData);
        console.log(`Created: icon${size}.png`);
    });

    console.log('Build completed successfully!');
}

build().catch((error) => {
    console.error('Build failed:', error);
    process.exit(1);
});
