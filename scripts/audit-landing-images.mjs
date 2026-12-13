/**
 * Audit the landing-page image usage.
 *
 * For every `SafeImage` call site it reports the loading strategy and
 * whether the browser will be able to reserve the right box before the file
 * arrives — either because the call site declares `width`/`height`
 * explicitly, or because `SafeImage` can look the size up in the generated
 * `src/data/imageDimensions.js` map.
 *
 * Usage: node scripts/audit-landing-images.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..');
const landingDir = path.join(repoRoot, 'src/components/landing');
const dataDir = path.join(repoRoot, 'src/data');
const contentFile = path.join(dataDir, 'landingContent.js');

const files = fs
    .readdirSync(landingDir)
    .filter((name) => name.endsWith('.jsx'))
    .sort();

/** Load the generated path → size map so lookups can be resolved offline. */
function loadDimensions() {
    const dimensionsFile = path.join(dataDir, 'imageDimensions.js');
    if (!fs.existsSync(dimensionsFile)) {
        console.error(
            'src/data/imageDimensions.js is missing. Run: node scripts/build-image-dimensions.mjs'
        );
        process.exit(1);
    }
    const source = fs.readFileSync(dimensionsFile, 'utf8');
    const map = new Map();
    const pattern = /'([^']+)':\s*\{\s*width:\s*(\d+),\s*height:\s*(\d+)\s*\}/g;
    let match;
    while ((match = pattern.exec(source)) !== null) {
        map.set(match[1], { width: Number(match[2]), height: Number(match[3]) });
    }
    return map;
}

const dimensions = loadDimensions();

/**
 * Collect every image path referenced by the landing content data, so a
 * call site that renders `item.image` can still be checked.
 */
function loadContentPaths() {
    const paths = new Set();
    if (!fs.existsSync(contentFile)) return paths;
    const source = fs.readFileSync(contentFile, 'utf8');
    const pattern = /'(\/public\/[^']+\.(?:webp|png|jpe?g))'/gi;
    let match;
    while ((match = pattern.exec(source)) !== null) {
        paths.add(match[1]);
    }
    return paths;
}

const contentPaths = loadContentPaths();

let totalCallSites = 0;
let withDimensions = 0;
let unresolvable = 0;
const problems = [];

for (const file of files) {
    const source = fs.readFileSync(path.join(landingDir, file), 'utf8');
    const results = [];

    let cursor = 0;
    for (;;) {
        const start = source.indexOf('<SafeImage', cursor);
        if (start === -1) break;
        const end = source.indexOf('/>', start);
        if (end === -1) break;
        const chunk = source.slice(start, end + 2);

        const hasWidth = /\bwidth=/.test(chunk);
        const hasHeight = /\bheight=/.test(chunk);
        const loading = (chunk.match(/loading="([^"]+)"/) || [])[1] || 'lazy';

        /*
         * The src may be a literal path, or an expression over the landing
         * content data (`item.image`). A literal is resolved directly; an
         * expression is resolved by checking that every image the content
         * data references is present in the dimensions map.
         */
        const literalSrc = (chunk.match(/\bsrc="([^"]+)"/) || [])[1] || null;
        const isExpression = /\bsrc=\{\{?\s*\w/.test(chunk);

        const measured = literalSrc
            ? dimensions.get(literalSrc.split('?')[0].split('#')[0])
            : isExpression
                ? { resolved: [...contentPaths].every((p) => dimensions.has(p.split('?')[0])) }
                : null;

        const resolved = (hasWidth && hasHeight) || Boolean(measured);

        results.push({
            resolved,
            explicit: hasWidth && hasHeight,
            loading,
            line: source.slice(0, start).split('\n').length,
        });

        totalCallSites += 1;
        if (resolved) withDimensions += 1;
        else {
            unresolvable += 1;
            problems.push(`${file}:${results.at(-1).line}`);
        }

        cursor = start + 10;
    }

    if (results.length) {
        const described = results
            .map((r) => `${r.resolved ? (r.explicit ? 'dims' : 'auto-dims') : 'NO-DIMS'}/${r.loading}`)
            .join(', ');
        console.log(`${file.padEnd(26)} ${results.length} call site(s): ${described}`);
    }
}

console.log('');
console.log(`Total SafeImage call sites:   ${totalCallSites}`);
console.log(`With reserved dimensions:      ${withDimensions}`);
console.log(`Without reserved dimensions:   ${unresolvable}`);
if (problems.length) {
    console.log('');
    console.log('Call sites that cannot reserve space:');
    problems.forEach((entry) => console.log(`  ${entry}`));
}
