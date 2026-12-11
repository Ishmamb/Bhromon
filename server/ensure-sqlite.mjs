// Create an empty SQLite file if needed, without truncating an existing database.
// Prisma's db push then initializes or upgrades the schema.
import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
const url = process.env.DATABASE_URL || 'file:./bhromon.sqlite';
if (url.startsWith('file:') && !url.includes(':memory:')) {
  const filename = decodeURIComponent(url.slice(5).split('?')[0]);
  const file = path.resolve('prisma', filename);
  fs.mkdirSync(path.dirname(file), {recursive:true});
  fs.closeSync(fs.openSync(file, 'a'));
}
