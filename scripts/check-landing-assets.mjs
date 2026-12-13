/**
 * Dev helper: verify every image path referenced by the landing content
 * exists on disk. Usage: node scripts/check-landing-assets.mjs
 */
import fs from 'node:fs';

const source = fs.readFileSync('src/data/landingContent.js', 'utf8');
const paths = [...source.matchAll(/'(\/public\/[^']+)'/g)].map((m) => m[1]);

const missing = [];
for (const urlPath of [...new Set(paths)]) {
    // The app serves /public from the repo's public/ directory, so the
    // on-disk path is the URL path without its leading slash.
    const diskPath = urlPath.replace(/^\/public\//, 'public/');
    if (!fs.existsSync(diskPath)) missing.push(`${urlPath}  (disk: ${diskPath})`);
}

console.log(`referenced paths: ${new Set(paths).size}`);
if (missing.length) {
    console.log(`MISSING (${missing.length}):`);
    missing.forEach((p) => console.log(`  ${p}`));
    process.exitCode = 1;
}
else {
    console.log('all referenced assets exist on disk');
}
