/**
 * Dev helper: verify every image path referenced by the landing content
 * exists on disk. Usage: node scripts/check-landing-assets.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const content = fs.readFileSync('src/data/landingContent.js', 'utf8');
const paths = [...content.matchAll(/'(\/public\/[^']+)'/g)].map((m) => m[1]);

/*
 * Brand assets are referenced directly from components rather than from the
 * content module, so they are collected separately. Both forms live under
 * the repo's public/ directory: `/public/...` and `/brand/...`.
 */
const componentDir = path.join('src', 'components', 'landing');
const componentFiles = fs
    .readdirSync(componentDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.jsx'))
    .map((entry) => path.join(componentDir, entry.name));

for (const file of componentFiles) {
    const source = fs.readFileSync(file, 'utf8');
    for (const match of source.matchAll(/src="(\/(?:public|brand)\/[^"]+)"/g)) {
        paths.push(match[1]);
    }
}

/*
 * The district boundary set is imported by the map component. It is code
 * rather than an asset, but the map cannot render without it, so it is
 * checked here as well.
 */
const districtData = path.join('src', 'data', 'bdDistricts.js');
if (!fs.existsSync(districtData)) {
    console.log(`MISSING: ${districtData}`);
    console.log('  Regenerate with: node scripts/build-bd-districts.mjs --refresh');
    process.exitCode = 1;
}

const missing = [];
for (const urlPath of [...new Set(paths)]) {
    // The app serves /public from the repo's public/ directory, so the
    // on-disk path is the URL path without its leading slash.
    // `/public/x` is stored as `public/x`; `/brand/x` is stored under the
    // served root as `public/brand/x`.
    const diskPath = urlPath.startsWith('/public/')
        ? urlPath.replace(/^\//, '')
        : path.join('public', urlPath.replace(/^\//, ''));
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
