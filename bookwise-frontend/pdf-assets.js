/**
 * Serves the extra files PDF.js needs for some PDFs: picture decoders for scans, standard
 * fonts and Asian text maps. Readers only download one when a PDF they open needs it.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), 'node_modules', 'pdfjs-dist');
const FOLDERS = ['cmaps', 'iccs', 'standard_fonts', 'wasm'];
const TYPES = { '.wasm': 'application/wasm', '.js': 'text/javascript' };

const FILES = new Map(FOLDERS.flatMap((folder) => readdirSync(join(ROOT, folder))
  .filter((name) => !name.startsWith('quickjs')) // runs scripts inside PDFs, which we never do
  .map((name) => [`pdfjs/${folder}/${name}`, join(ROOT, folder, name)])));

export default function pdfAssets() {
  return {
    name: 'pdf-assets',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const file = FILES.get((request.url ?? '').split('?')[0].slice(1));
        if (!file) {
          next();
          return;
        }
        response.setHeader('Content-Type', TYPES[extname(file)] ?? 'application/octet-stream');
        response.end(readFileSync(file));
      });
    },
    generateBundle() {
      FILES.forEach((file, fileName) => this.emitFile({ type: 'asset', fileName, source: readFileSync(file) }));
    },
  };
}
