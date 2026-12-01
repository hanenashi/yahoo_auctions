import { validatePlan, blockers, CONDITIONS } from './plan.js';

// These are application transport budgets, not promises about a particular Android keyboard.
export const CLIPBOARD_BUDGET = 16 * 1024;
export const MAX_IMPORT_BYTES = 120 * 1024;
export function textSize(text) {
  const utf8 = new TextEncoder().encode(text).length, utf16 = text.length * 2;
  return { utf8, utf16, characters: [...text].length, clipboardRecommended: Math.max(utf8, utf16) <= CLIPBOARD_BUDGET };
}
const fail = (message, status = 400) => { throw Object.assign(new Error(message), { status }); };
function exactKeys(value, keys, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length !== keys.length || keys.some(key => !Object.hasOwn(value, key))) fail(`Unexpected or missing ${label} fields`);
}
export function photoManifest(record) {
  return record.plan.photos.map((file, index) => ({ id: `photo-${String(index + 1).padStart(2, '0')}`, file,
    filename: file.split('/').at(-1) }));
}
export function replyTemplate(record) {
  const { schema_version, photos, ...listing } = structuredClone(record.plan);
  return { schema_version: 1, draft_id: record.id, draft_revision: record.version,
    listing: { ...listing, photo_ids: photoManifest(record).map(photo => photo.id) } };
}
export function parseReply(text) {
  if (typeof text !== 'string' || !text.trim()) fail('Paste a complete JSON reply or choose a .json file');
  if (textSize(text).utf8 > MAX_IMPORT_BYTES) fail('Reply exceeds the 120 KiB import limit. Remove embedded photos and shorten the listing text.', 413);
  let input = text.replace(/^\uFEFF/, '').trim();
  if (input.startsWith('```')) {
    const fence = /^```(?:json)?\s*\r?\n([\s\S]*?)\r?\n```$/i.exec(input);
    if (!fence) fail('Use one complete JSON code block with no surrounding explanation');
    input = fence[1];
  }
  try { return JSON.parse(input); }
  catch { fail('Invalid or incomplete JSON. Copy the entire JSON block, or import a .json file if the clipboard truncated it.'); }
}
export function previewReply(record, text) {
  if (record.reference_only) fail('Published/non-draft references cannot receive imports', 409);
  const reply = parseReply(text);
  exactKeys(reply, ['schema_version', 'draft_id', 'draft_revision', 'listing'], 'reply');
  if (reply.schema_version !== 1) fail('Unsupported reply schema_version');
  if (reply.draft_id !== record.id) fail('Reply belongs to a different draft. Select the correct record or generate a new brief.', 409);
  if (!Number.isSafeInteger(reply.draft_revision) || reply.draft_revision !== record.version) fail('Reply is for an older/different revision. Generate a new brief from the saved record.', 409);
  const fields = ['title', 'description_ja', 'description_en', 'condition_label', 'opening_price_jpy', 'shipping', 'closing', 'review_required', 'photo_ids'];
  exactKeys(reply.listing, fields, 'listing');
  const ids = reply.listing.photo_ids;
  if (!Array.isArray(ids) || ids.length > 10 || ids.some(id => typeof id !== 'string') || new Set(ids).size !== ids.length) fail('Use up to 10 unique supplied photo_ids');
  const manifest = photoManifest(record);
  const photos = ids.map(id => {
    const photo = manifest.find(photo => photo.id === id);
    if (!photo) fail(`Unknown photo ID: ${id}. Only photos in the generated brief may be used.`);
    return photo.file;
  });
  const { photo_ids, ...data } = reply.listing;
  const plan = validatePlan({ schema_version: 1, ...data, photos });
  const changes = Object.keys(plan).filter(key => key !== 'schema_version' && JSON.stringify(plan[key]) !== JSON.stringify(record.plan[key]))
    .map(field => ({ field, before: record.plan[field], after: plan[field] }));
  return { draft_id: record.id, draft_revision: record.version, source_hash: record.hash, plan, changes,
    blockers: blockers(plan), reviewed: false, size: textSize(text) };
}
export function makeBrief(record) {
  if (record.reference_only) fail('Create/select a local draft before generating a brief', 409);
  const photos = photoManifest(record).map(({ id, filename }) => ({ id, filename }));
  return `# Yahoo Auctions listing handoff\n\nHelp me prepare a Japanese listing and matching English translation for my photography equipment. This is a conversation brief, not permission to fill or publish.\n\nDiscuss missing facts with me before the final reply. Use only my supplied facts; do not invent condition, maintenance, accessories, performance, prices or shipping terms. Distinguish owner reports from observations. Disclose defects consistently in both languages. No observed shooting impact is not a guarantee of no optical impact. Confirm camera/teleconverter configuration before making an AF claim. Keep unresolved claims in review_required, not the public descriptions. Unknown settings stay null.\n\nDraft: ${record.id}\nSaved revision: ${record.version} (return unchanged)\n\nPhoto IDs in current order (files stay in the listing app; attach photos to this chat separately if needed):\n${JSON.stringify(photos)}\n\nCurrent plan and REQUIRED final reply structure:\n${JSON.stringify(replyTemplate(record))}\n\nWhen I say Return JSON, return one compact JSON object, optionally in one json code block, using exactly the structure above. Do not add approval, publication, file paths, URLs, image/base64 data, executable code or extra keys. photo_ids may contain only IDs listed above, in my reviewed order. Shipping payer: seller, buyer or null. Condition: ${CONDITIONS.join(' / ')} or null. Opening price: positive whole JPY or null. Closing intentions: YYYY-MM-DD and HH:mm in JST, or null; Yahoo does not retain closing date/time in drafts. Descriptions are plain text, at most 30000 UTF-16 code units each; title at most 65.\n\nKeep the reply concise: aim below 16 KiB in both UTF-8 and UTF-16. This is a conservative transfer target, not a guaranteed Android clipboard limit. Never include photo bytes or repeat the manifest in the reply. For a longer reply, provide a .json file if your chat tools support it; otherwise save the complete code block as a UTF-8 .json file for import. Do not shorten or omit defect disclosures to meet a clipboard budget.\n`;
}
