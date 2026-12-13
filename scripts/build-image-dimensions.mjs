/**
 * Generate the intrinsic-size lookup used by `SafeImage`.
 *
 * Every image on disk is measured once here and written to
 * `src/data/imageDimensions.js` as a path → { width, height } map. The
 * landing page then hands that map to `SafeImage`, which reserves the right
 * box before the file arrives — so the page does not shift as images load.
 *
 * The WebP container stores its size in one of three chunk types, so the
 * header is parsed directly rather than going through an image library.
 *
 * Usage: node scripts/build-image-dimensions.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '..');
const publicDir = path.join(repoRoot, 'public');
const outputFile = path.join(repoRoot, 'src', 'data', 'imageDimensions.js');

/** Read the intrinsic pixel size of a WebP from its container header. */
function readWebpSize(buffer) {
    if (buffer.length < 30) return null;
    if (buffer.toString('ascii', 0, 4) !== 'RIFF') return null;
    if (buffer.toString('ascii', 8, 12) !== 'WEBP') return null;

    const fourCC = buffer.toString('ascii', 12, 16);

    if (fourCC === 'VP8 ') {
        // Lossy: 16-bit dimensions after the start code and frame signature.
        return {
            width: buffer.readUInt16LE(26) & 0x3fff,
            height: buffer.readUInt16LE(28) & 0x3fff,
        };
    }

    if (fourCC === 'VP8L') {
        // Lossless: 14 bits of width then 14 bits of height.
        const bits = buffer.readUInt32LE(21);
        return {
            width: (bits & 0x3fff) + 1,
            height: ((bits >> 14) & 0x3fff) + 1,
        };
    }

    if (fourCC === 'VP8X') {
        // Extended: 24-bit canvas size, stored minus one.
        return {
            width: (buffer.readUIntLE(24, 3) & 0xffffff) + 1,
            height: (buffer.readUIntLE(27, 3) & 0xffffff) + 1,
        };
    }

    return null;
}

/** Read the intrinsic pixel size of a PNG from its IHDR chunk. */
function readPngSize(buffer) {
    if (buffer.length < 24) return null;
    if (buffer.readUInt32BE(0) !== 0x89504e47) return null;
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

/** Read the intrinsic pixel size of a JPEG from its SOF marker. */
function readJpegSize(buffer) {
    if (buffer.length < 4 || buffer.readUInt16BE(0) !== 0xffd8) return null;

    let offset = 2;
    while (offset + 9 < buffer.length) {
        if (buffer[offset] !== 0xff) {
            offset += 1;
            continue;
        }
        const marker = buffer[offset + 1];
        // SOF0-SOF15, skipping the non-frame markers in that range.
        if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
            return {
                height: buffer.readUInt16BE(offset + 5),
                width: buffer.readUInt16BE(offset + 7),
            };
        }
        const segmentLength = buffer.readUInt16BE(offset + 2);
        offset += 2 + segmentLength;
    }
    return null;
}

function readSize(filePath) {
    const buffer = fs.readFileSync(filePath);
    const extension = path.extname(filePath).toLowerCase();

    if (extension === '.webp') return readWebpSize(buffer);
    if (extension === '.png') return readPngSize(buffer);
    if (extension === '.jpg' || extension === '.jpeg') return readJpegSize(buffer);
    return null;
}

/** Walk the public folder and collect every image that has a readable size. */
function collectImages(directory, results = []) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
        const fullPath = path.join(directory, entry.name);
        if (entry.isDirectory()) {
            collectImages(fullPath, results);
            continue;
        }
        const size = readSize(fullPath);
        if (size) {
            /*
             * The application refers to public assets as `/public/...`, so the
             * map is keyed the same way. Both the raw `/public/...` form and
             * the bare `/...` form are written so the lookup matches
             * whichever a call site uses.
             */
            const relative = path.relative(publicDir, fullPath).split(path.sep).join('/');
            results.push({ path: `/public/${relative}`, barePath: `/${relative}`, ...size });
        }
    }
    return results;
}

const images = collectImages(publicDir).sort((a, b) => a.path.localeCompare(b.path));

const entries = images
    .flatMap((image) => [
        `    '${image.path}': { width: ${image.width}, height: ${image.height} },`,
        `    '${image.barePath}': { width: ${image.width}, height: ${image.height} },`,
    ])
    .join('\n');

const source = `/**
 * Intrinsic pixel dimensions for the images in \`public/\`.
 *
 * GENERATED FILE — do not edit by hand.
 * Regenerate with: node scripts/build-image-dimensions.mjs
 *
 * The landing page uses this to reserve the correct box for an image before
 * it loads, which keeps the layout from shifting as photographs arrive.
 */

export const IMAGE_DIMENSIONS = {
${entries}
};

/**
 * Look up the intrinsic size of an image by its public path.
 *
 * Query strings are ignored, so a URL such as
 * \`/public/images/places/dist-sylhet.webp?photoContext=district\` still
 * resolves to the underlying file's dimensions.
 */
export function getImageDimensions(src) {
    if (!src) return null;
    const path = src.split('?')[0].split('#')[0];
    return IMAGE_DIMENSIONS[path] || null;
}
`;

fs.mkdirSync(path.dirname(outputFile), { recursive: true });
fs.writeFileSync(outputFile, source, 'utf8');

console.log(`Wrote ${images.length} image dimensions to src/data/imageDimensions.js`);
