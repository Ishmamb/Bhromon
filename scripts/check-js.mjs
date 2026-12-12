import { readdirSync, readFileSync } from 'node:fs';
import { join, extname } from 'node:path';
import { transformSync } from 'esbuild';

function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const file = join(dir, entry.name);
    return entry.isDirectory() ? sourceFiles(file) : /\.(js|jsx|mjs)$/.test(file) ? [file] : [];
  });
}

const files = [
  'server.js', 'vite.config.js', 'prisma.config.js',
  ...['src', 'server', 'tests', 'scripts'].flatMap(sourceFiles),
];
for (const file of files) {
  transformSync(readFileSync(file, 'utf8'), {
    loader: extname(file) === '.jsx' ? 'jsx' : 'js',
    sourcefile: file,
    jsx: 'automatic',
    logLevel: 'error',
  });
}
console.log(`Checked JavaScript syntax in ${files.length} files.`);
