import http from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { timingSafeEqual, randomBytes } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { store } from './store.js';
import { previewReply, portableReply } from '../extension/lib/chatgpt.js';

export function createServer({ root, token, port = 17389 }) {
  const records = store(root);
  return http.createServer(async (req, res) => {
    const reply = (status, body) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(JSON.stringify(body)); };
    try {
      if (req.headers.host !== `127.0.0.1:${port}`) return reply(403, { error: 'Invalid Host' });
      const origin = req.headers.origin;
      if (origin && !/^chrome-extension:\/\/[a-p]{32}$/.test(origin)) return reply(403, { error: 'Only the local extension may access the API' });
      if (origin) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin'); }
      if (req.method === 'OPTIONS') {
        res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
        res.writeHead(204); return res.end();
      }
      const supplied = Buffer.from(req.headers.authorization ?? '');
      const expected = Buffer.from(`Bearer ${token}`);
      if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return reply(401, { error: 'Pair using the token printed by npm start' });
      const url = new URL(req.url, `http://127.0.0.1:${port}`);
      const parts = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
      async function body() {
        if (!req.headers['content-type']?.startsWith('application/json')) throw Object.assign(new Error('Expected JSON'), { status: 415 });
        const chunks = []; let size = 0;
        for await (const chunk of req) { size += chunk.length; if (size > 256000) throw Object.assign(new Error('Request too large'), { status: 413 }); chunks.push(chunk); }
        try { const data = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)); const parsed = JSON.parse(data); if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error(); return parsed; }
        catch { throw Object.assign(new Error('Expected a JSON object'), { status: 400 }); }
      }
      if (parts.length === 2 && parts[0] === 'api' && parts[1] === 'imports' && req.method === 'POST') {
        const input = await body();
        if (!Object.hasOwn(input, 'text') || Object.keys(input).some(key => !['text', 'confirmed_facts', 'accepted_changes', 'facts_reviewed'].includes(key))) return reply(400, { error: 'Unexpected import fields' });
        if (input.facts_reviewed !== undefined && typeof input.facts_reviewed !== 'boolean') return reply(400, { error: '確認欄をもう一度確認してください。' });
        const imported = portableReply(input.text, input); // Validate BEFORE creating any files.
        if (imported.facts_review_required && input.facts_reviewed !== true) return reply(400, { error: '本文の日本語と英語に確認済み情報が正しく残っていることを確認してください。' });
        const id = `listing-${Date.now()}-${randomBytes(6).toString('hex')}`;
        await records.create(id);
        return reply(201, { record: await records.save(id, { version: 0, plan: imported.plan, reviewed: false, confirmed_facts: imported.confirmed_facts }), warnings: imported.warnings });
      }
      if (parts.length === 2 && parts[0] === 'api' && parts[1] === 'listings') {
        if (req.method === 'GET') return reply(200, await records.list());
        if (req.method === 'POST') return reply(201, await records.create((await body()).id));
      }
      if (parts[0] === 'api' && parts[1] === 'listings' && parts[2]) {
        const id = parts[2];
        if (parts.length === 3 && req.method === 'GET') return reply(200, await records.get(id));
        if (parts.length === 4 && parts[3] === 'plan' && req.method === 'PUT') return reply(200, await records.save(id, await body()));
        if (parts.length === 4 && parts[3] === 'import-preview' && req.method === 'POST') {
          const input = await body();
          if (Object.keys(input).length !== 1 || !Object.hasOwn(input, 'text')) return reply(400, { error: 'Expected only a text field containing the ChatGPT JSON reply' });
          const preview = previewReply(await records.get(id), input.text);
          for (const file of preview.plan.photos) await records.photo(id, file);
          return reply(200, preview); // Validation and preview only: never writes or approves a record.
        }
        if (parts.length === 4 && parts[3] === 'photo' && req.method === 'GET') {
          const record = await records.get(id);
          const file = url.searchParams.get('file');
          if (!record.plan.photos.includes(file)) return reply(400, { error: 'Photo must be in saved plan' });
          const p = await records.photo(id, file);
          res.writeHead(200, { 'Content-Type': /\.png$/i.test(p.file) ? 'image/png' : 'image/jpeg', 'Cache-Control': 'no-store' });
          return res.end(await readFile(p.file));
        }
      }
      reply(404, { error: 'Unknown endpoint' });
    } catch (e) { reply(e.status ?? (e.code === 'ENOENT' ? 404 : 500), { error: e.status || e.code === 'ENOENT' ? e.message : 'Local API error; inspect repository files' }); }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const config = path.join(root, '.local');
  await mkdir(config, { recursive: true });
  const tokenPath = path.join(config, 'api-token');
  let token;
  try { token = (await readFile(tokenPath, 'utf8')).trim(); }
  catch (e) { if (e.code !== 'ENOENT') throw e; token = randomBytes(32).toString('hex'); await writeFile(tokenPath, token + '\n', { flag: 'wx' }); }
  const server = createServer({ root, token });
  server.on('error', e => { console.error(e.message); process.exitCode = 1; });
  server.listen(17389, '127.0.0.1', () => console.log(`Local API: http://127.0.0.1:17389\nPairing token: ${token}\nKeep this process open. No Yahoo requests or background sync.`));
}
