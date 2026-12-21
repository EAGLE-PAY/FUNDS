import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import {defineConfig, type Plugin} from 'vite';

function copyRuntimeAssetsPlugin(): Plugin {
  return {
    name: 'copy-runtime-assets-apk',
    closeBundle() {
      const srcAssets = path.resolve(import.meta.dirname, 'assets');
      const destAssets = path.resolve(import.meta.dirname, 'dist-apk', 'assets');
      if (fs.existsSync(srcAssets)) {
        fs.mkdirSync(destAssets, {recursive: true});
        fs.cpSync(srcAssets, destAssets, {recursive: true});
      }
      const apkAssetsDir = path.resolve(import.meta.dirname, 'dist-apk', 'assets');
      if (fs.existsSync(apkAssetsDir)) {
        for (const f of fs.readdirSync(apkAssetsDir)) {
          if (/^manifest-.*\.webmanifest$/i.test(f)) {
            fs.rmSync(path.join(apkAssetsDir, f), {force: true});
          }
        }
      }
      for (const htmlFile of ['index.html', 'dashboard.html']) {
        const htmlPath = path.resolve(import.meta.dirname, 'dist-apk', htmlFile);
        if (fs.existsSync(htmlPath)) {
          const content = fs.readFileSync(htmlPath, 'utf8');
          const updated = content.replace(/href="\.\/assets\/manifest-[^"]+\.webmanifest"/g, 'href="./manifest.webmanifest"');
          if (updated !== content) {
            fs.writeFileSync(htmlPath, updated, 'utf8');
          }
        }
      }
      for (const webOnlyFile of ['_redirects', '_headers']) {
        const target = path.resolve(import.meta.dirname, 'dist-apk', webOnlyFile);
        if (fs.existsSync(target)) {
          fs.rmSync(target, {force: true});
        }
      }
    },
  };
}

export default defineConfig(() => ({
  base: './',
  plugins: [react(), tailwindcss(), copyRuntimeAssetsPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, '.'),
    },
  },
  build: {
    outDir: 'dist-apk',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: path.resolve(import.meta.dirname, 'index.html'),
        dashboard: path.resolve(import.meta.dirname, 'dashboard.html'),
      },
    },
  },
}));
