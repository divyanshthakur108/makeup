/** Read-mostly Atlas check: connects with .env.atlas.local, lists collections/indexes. Prints no credentials. */
import dotenv from 'dotenv';
import path from 'node:path';

const file = path.resolve(process.cwd(), '.env.atlas.local');
const r = dotenv.config({ path: file, override: true, quiet: true });
const uri = r.parsed?.MONGODB_URI?.trim();
if (!uri) { console.error('MONGODB_URI is empty in .env.atlas.local'); process.exit(1); }
process.env.MONGODB_URI = uri;
process.env.NODE_ENV = 'production';
process.env.JWT_SECRET ??= 'x'.repeat(40); // not used here; satisfies the env schema

const { default: mongoose } = await import('mongoose');
await import('../models/index.js').catch(() => undefined);
const mask = (u: string) => u.replace(/\/\/[^@]*@/, '//***:***@');
try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  const db = mongoose.connection.db!;
  console.log('connected to', mask(uri).replace(/\?.*/, ''), '| database:', db.databaseName);
  console.log('ping:', JSON.stringify(await db.command({ ping: 1 })));
  if (process.argv.includes('--sync')) {
    for (const m of Object.values(mongoose.models)) await m.syncIndexes();
    console.log('indexes synced for', Object.keys(mongoose.models).length, 'models');
  }
  const cols = await db.listCollections().toArray();
  console.log('collections:', cols.length);
  for (const c of cols) { const ix = await db.collection(c.name).indexes(); console.log(` - ${c.name}: ${await db.collection(c.name).estimatedDocumentCount()} docs, indexes: ${ix.map((i) => i.name).join(', ')}`); }
  console.log('models defined:', Object.keys(mongoose.models).join(', '));
} catch (e) {
  console.error('FAILED:', e instanceof Error ? e.message.replace(/\/\/[^@\s]*@/g, '//***@') : e);
  process.exitCode = 1;
} finally { await mongoose.disconnect(); }
