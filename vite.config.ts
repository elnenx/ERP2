import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {buildSync} from 'esbuild';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }

          // Keep a clean 3-file standalone build (index.html, style.css, app.js) in standalone/
          const distAssetsDir = path.resolve(distDir, 'assets');
          if (fs.existsSync(distAssetsDir)) {
            const files = fs.readdirSync(distAssetsDir);
            const jsFile = files.find((f) => f.endsWith('.js'));
            const cssFile = files.find((f) => f.endsWith('.css'));
            if (jsFile && cssFile) {
              const outDir = path.resolve(__dirname, 'standalone');
              fs.rmSync(outDir, {recursive: true, force: true});
              fs.mkdirSync(outDir, {recursive: true});

              buildSync({
                entryPoints: [path.resolve(distAssetsDir, jsFile)],
                bundle: true,
                format: 'iife',
                minify: true,
                target: ['es2020'],
                outfile: path.resolve(outDir, 'app.js'),
              });

              fs.copyFileSync(
                path.resolve(distAssetsDir, cssFile),
                path.resolve(outDir, 'style.css'),
              );

              const standaloneHtml = `<!doctype html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>ضفاف الخليج ERP — نظام إدارة التطوير العقاري</title>
    <meta name="description" content="نظام تخطيط موارد المؤسسات العقارية لشركة ضفاف الخليج بتصميم Apple حديث وتجربة مستخدم سلسة مع صلاحيات الأدوار السبعة." />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans+Arabic:wght@300;400;500;600;700&display=swap"
      rel="stylesheet"
    />
    <link rel="stylesheet" href="./style.css" />
  </head>
  <body class="bg-[#F5F5F7] text-[#1D1D1F] dark:bg-[#000000] dark:text-[#F5F5F7] antialiased selection:bg-[#0071E3]/15 selection:text-[#0071E3]">
    <div id="root"></div>
    <script defer src="./app.js"></script>
  </body>
</html>
`;
              fs.writeFileSync(path.resolve(outDir, 'index.html'), standaloneHtml, 'utf8');
            }
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
