/**
 * Dev helper: inspect the bundled photo credits CSV.
 * Usage: node scripts/inspect-credits.mjs [filter]
 */
import fs from 'node:fs';

function parseCsvLine(line) {
    const out = [];
    let cur = '';
    let quoted = false;
    for (const ch of line) {
        if (ch === '"') {
            quoted = !quoted;
            cur += ch;
            continue;
        }
        if (ch === ',' && !quoted) {
            out.push(cur);
            cur = '';
            continue;
        }
        cur += ch;
    }
    out.push(cur);
    return out;
}

const lines = fs.readFileSync('public/photo-credits.csv', 'utf8').split(/\r?\n/);
const rows = lines.slice(1).filter(Boolean).map((line) => {
    const c = parseCsvLine(line);
    return {
        id: c[0],
        place: c[1],
        kind: c[2],
        district: c[3],
        status: c[4],
        imageUrl: c[6],
        sourceFilename: c[7],
        author: c[8],
        license: c[9],
        licenseUrl: c[10],
        source: c[11],
    };
});

const filter = process.argv[2]?.toLowerCase();
const matched = filter
    ? rows.filter((r) => `${r.place} ${r.district} ${r.id}`.toLowerCase().includes(filter))
    : rows;

console.log(`total rows: ${rows.length} | matched: ${matched.length}`);
for (const r of matched) {
    console.log(`${r.id} | ${r.place} | ${r.district} | ${r.imageUrl} | ${r.sourceFilename} | ${r.author} | ${r.license}`);
}
