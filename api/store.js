import { readFile, readdir, mkdir, writeFile, realpath, stat, link, unlink } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { blankPlan, validatePlan, digest, blockers, publicPayload } from './model.js';
import { validateFacts } from '../extension/lib/owner-facts.js';

export function store(root) {
  const validId = id => { if (typeof id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || id.length > 100) throw Object.assign(new Error('Invalid listing ID'), { status: 400 }); return id; };
  const directory = id => path.join(root, 'listings', validId(id));
  const json = async file => JSON.parse(await readFile(file, 'utf8'));
  async function metadata(id) { return json(path.join(directory(id), 'metadata.json')); }
  async function revisions(id) {
    try { return (await readdir(path.join(directory(id), 'assistant-revisions'))).filter(f => /^\d{8}\.json$/.test(f)).sort(); }
    catch (e) { if (e.code === 'ENOENT') return []; throw e; }
  }
  async function get(id) {
    const m = await metadata(id);
    const files = await revisions(id);
    const revision = files.length ? await json(path.join(directory(id), 'assistant-revisions', files.at(-1))) : null;
    const plan = revision?.plan ?? blankPlan();
    const reference = m.status !== 'draft' || Boolean(m.auction?.auction_id);
    let selection = null;
    try { selection = await json(path.join(directory(id), 'photo-selection.json')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    return { id, status: m.status, reference_only: reference, metadata: m, photo_selection: selection,
      version: files.length, plan, hash: digest(plan), blockers: blockers(plan),
      reviewed: Boolean(revision?.reviewed && !blockers(plan).length), confirmed_facts: revision?.confirmed_facts ?? null, payload: publicPayload(plan) };
  }
  async function photo(id, relative) {
    validId(id);
    if (typeof relative !== 'string' || !relative.startsWith(`assets/photos/${id}/`) || relative.split(/[\\/]/).includes('..') || !/\.(jpg|jpeg|png)$/i.test(relative)) throw Object.assign(new Error('Photo outside listing'), { status: 400 });
    const base = await realpath(path.join(root, 'assets', 'photos', id));
    const file = await realpath(path.join(root, relative));
    const rel = path.relative(base, file);
    if (rel.startsWith('..') || path.isAbsolute(rel)) throw Object.assign(new Error('Photo escapes directory'), { status: 400 });
    const info = await stat(file);
    if (!info.isFile() || info.size >= 5_000_000) throw Object.assign(new Error('Photo must be below 5 MB; prepare a separate copy'), { status: 400 });
    return { file, size: info.size };
  }
  // Exclusive revision creation provides compare-and-swap, including concurrent API requests.
  async function save(id, body) {
    const current = await get(id);
    if (current.reference_only) throw Object.assign(new Error('Published/non-draft records are read-only references'), { status: 409 });
    if (body.version !== current.version) throw Object.assign(new Error('Record changed; reload before saving'), { status: 409 });
    const plan = validatePlan(body.plan);
    const confirmedFacts = validateFacts(body.confirmed_facts ?? current.confirmed_facts);
    if (typeof body.reviewed !== 'boolean') throw Object.assign(new Error('reviewed must be boolean'), { status: 400 });
    for (const f of plan.photos) await photo(id, f);
    if (body.reviewed && blockers(plan).length) throw Object.assign(new Error('Resolve review blockers before marking reviewed'), { status: 400 });
    const dir = path.join(directory(id), 'assistant-revisions');
    await mkdir(dir, { recursive: true });
    const file = path.join(dir, `${String(current.version + 1).padStart(8, '0')}.json`);
    const temp = path.join(dir, `${randomUUID()}.tmp`);
    try {
      await writeFile(temp, JSON.stringify({ schema_version: 1, event: 'local_plan_saved', at: new Date().toISOString(), plan, reviewed: body.reviewed, confirmed_facts: confirmedFacts, payload: publicPayload(plan) }, null, 2) + '\n', { flag: 'wx' });
      // Publish only a complete revision; hard-link creation cannot overwrite an existing version.
      await link(temp, file);
    } catch (e) { if (e.code === 'EEXIST') throw Object.assign(new Error('Concurrent change; reload'), { status: 409 }); throw e; }
    finally { await unlink(temp).catch(() => {}); }
    return get(id);
  }
  async function create(id) {
    const dir = directory(id);
    await mkdir(path.join(root, 'listings'), { recursive: true });
    try { await mkdir(dir); } catch (e) { if (e.code === 'EEXIST') throw Object.assign(new Error('Listing already exists'), { status: 409 }); throw e; }
    await writeFile(path.join(dir, 'metadata.json'), JSON.stringify({ schema_version: 2, id, status: 'draft', created_at: new Date().toISOString(), items: [], review_required: ['Enter owner-supplied facts and review the complete listing'], history: [{ event: 'local_record_created', at: new Date().toISOString(), event_id: randomUUID() }] }, null, 2) + '\n');
    return get(id);
  }
  async function list() {
    const dirs = await readdir(path.join(root, 'listings'), { withFileTypes: true });
    const result = [];
    for (const d of dirs.filter(d => d.isDirectory())) {
      try { const m = await metadata(d.name); result.push({ id: d.name, status: m.status, title: m.record_type === 'unpublished_workflow_test' ? `TEST DRAFT — ${m.items?.[0]?.name ?? d.name}` : m.draft_on_platform?.title ?? m.items?.[0]?.name ?? d.name }); }
      catch (e) { if (e.code !== 'ENOENT') throw e; }
    }
    return result;
  }
  return { get, save, create, list, photo };
}
