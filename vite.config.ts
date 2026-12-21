import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

const rootDir = import.meta.dirname;
const adminDirEntry = path.resolve(rootDir, 'admin/index.html');
const adminRootEntry = path.resolve(rootDir, 'admin.html');

function copyRuntimeAssetsPlugin(): Plugin {
  return {
    name: 'copy-runtime-assets-web',
    closeBundle() {
      const pairs = [
        [path.resolve(rootDir, 'assets'), path.resolve(rootDir, 'dist', 'assets')],
        [path.resolve(rootDir, 'admin', 'assets'), path.resolve(rootDir, 'dist', 'admin', 'assets')],
      ];
      for (const [src, dest] of pairs) {
        if (fs.existsSync(src)) {
          fs.mkdirSync(dest, {recursive: true});
          fs.cpSync(src, dest, {recursive: true});
        }
      }
      const distAssetsDir = path.resolve(rootDir, 'dist', 'assets');
      if (fs.existsSync(distAssetsDir)) {
        for (const f of fs.readdirSync(distAssetsDir)) {
          if (/^manifest-.*\.webmanifest$/i.test(f)) {
            fs.rmSync(path.join(distAssetsDir, f), {force: true});
          }
        }
      }
      for (const htmlFile of ['index.html', 'dashboard.html']) {
        const htmlPath = path.resolve(rootDir, 'dist', htmlFile);
        if (fs.existsSync(htmlPath)) {
          const content = fs.readFileSync(htmlPath, 'utf8');
          const updated = content.replace(/href="\.\/assets\/manifest-[^"]+\.webmanifest"/g, 'href="./manifest.webmanifest"');
          if (updated !== content) {
            fs.writeFileSync(htmlPath, updated, 'utf8');
          }
        }
      }
      const nojekyllTargets = [
        path.resolve(rootDir, 'dist', '.nojekyll'),
        path.resolve(rootDir, 'dist', 'admin', '.nojekyll'),
      ];
      for (const target of nojekyllTargets) {
        fs.mkdirSync(path.dirname(target), {recursive: true});
        if (!fs.existsSync(target)) {
          fs.writeFileSync(target, '');
        }
      }
    },
  };
}

export default defineConfig(() => {
  const input: Record<string, string> = {
    main: path.resolve(rootDir, 'index.html'),
    dashboard: path.resolve(rootDir, 'dashboard.html'),
  };
  if (fs.existsSync(adminDirEntry)) {
    input.admin = adminDirEntry;
  } else if (fs.existsSync(adminRootEntry)) {
    input.admin = adminRootEntry;
  }

  return {
    base: './',
    plugins: [react(), tailwindcss(), copyRuntimeAssetsPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(rootDir, '.'),
      },
    },
    build: {
      rollupOptions: {
        input,
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
