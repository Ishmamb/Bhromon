/**
 * Read the intrinsic pixel dimensions of a WebP file.
 *
 * System.Drawing cannot decode WebP, so this parses the container header
 * directly. WebP stores its size in one of three chunk types:
 *
 *   VP8  (lossy)      — a 10-byte frame header with the size at offset 26
 *   VP8L (lossless)   — 14-bit width/height packed after the signature
 *   VP8X (extended)   — a 24-bit canvas width/height minus one
 *
 * Usage: node scripts/webp-size.mjs <file.webp> [more files…]
 *        node scripts/webp-size.mjs --json <file.webp> [more files…]
 */

import fs from 'node:fs';

function readWebpSize(buffer) {
    if (buffer.length < 30) return null;
    if (buffer.toString('ascii', 0, 4) !== 'RIFF') return null;
    if (buffer.toString('ascii', 8, 12) !== 'WEBP') return null;

    const fourCC = buffer.toString('ascii', 12, 16);

    if (fourCC === 'VP8 ') {
        // Lossy: the frame tag starts at byte 20, and the 16-bit dimensions
        // live at bytes 26 and 28 after the 3-byte start code and the frame
        // signature.
        return {
            width: buffer.readUInt16LE(26) & 0x3fff,
            height: buffer.readUInt16LE(28) & 0x3fff,
        };
    }

    if (fourCC === 'VP8L') {
        // Lossless: 14 bits of width then 14 bits of height, little endian,
        // starting after the 0x2f signature byte.
        const bits = buffer.readUInt32LE(21);
        return {
            width: (bits & 0x3fff) + 1,
            height: ((bits >> 14) & 0x3fff) + 1,
        };
    }

    if (fourCC === 'VP8X') {
        // Extended: 24-bit little endian width/height, stored minus one.
        return {
            width: (buffer.readUIntLE(24, 3) & 0xffffff) + 1,
            height: (buffer.readUIntLE(27, 3) & 0xffffff) + 1,
        };
    }

    return null;
}

const args = process.argv.slice(2);
const asJson = args[0] === '--json';
const paths = asJson ? args.slice(1) : args;

const results = {};

for (const path of paths) {
    const size = readWebpSize(fs.readFileSync(path));
    if (size) results[path] = size;
    else console.error(`could not read: ${path}`);
}

if (asJson) {
    console.log(JSON.stringify(results, null, 2));
} else {
    for (const [path, size] of Object.entries(results)) {
        console.log(`${path}\t${size.width}x${size.height}`);
    }
}
