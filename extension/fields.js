// Observations from the handoff, checked afresh against the open page on every preview.
// Category, catalog, shipping and closing settings require manual review in version 1.
export const FIELDS = [
  { key: 'title', selector: '#fleaTitleForm', tag: 'INPUT', type: 'text' },
  { key: 'description_html', selector: 'textarea[name="Description_plain_work"]', tag: 'TEXTAREA' },
  { key: 'condition_label', selector: 'select[name="istatus"]', tag: 'SELECT', label: true },
  { key: 'opening_price_jpy', selector: '#auc_StartPrice_auction', tag: 'INPUT', type: 'number' }
];

// Self-contained: Chrome serializes this function into the active tab's isolated world.
export async function operateForm({ action, fields, payload, expected, fixture = false, captureErrors = false }) {
  try {
  const url = new URL(location.href);
  const localFixture = fixture && url.origin === 'http://127.0.0.1:17390' && url.pathname === '/fixture.html';
  // Do not run on public auctions, auction-edit pages, confirmations, or arbitrary hosts.
  if (!localFixture && !(url.origin === 'https://auctions.yahoo.co.jp' && ['/sell/jp/show/submit', '/jp/show/submit'].includes(url.pathname))) throw new Error('Open the new-listing form; this page is not supported');
  if (url.searchParams.has('aID') || url.searchParams.has('auctionID')) throw new Error('Existing auction targets are blocked');
  if (!['preview', 'fill', 'preview-clear', 'clear'].includes(action)) throw new Error('Unknown operation');
  const clearing = action === 'preview-clear' || action === 'clear';
  const nodes = [];
  const rows = fields.map(field => {
    const matches = document.querySelectorAll(field.selector);
    if (matches.length !== 1) throw new Error(`Missing or ambiguous field: ${field.key}. Reinspect the page mapping.`);
    const node = matches[0];
    if (node.tagName !== field.tag || node.disabled || node.readOnly || !node.getClientRects().length) throw new Error(`Field unavailable: ${field.key}. Select HTML description mode if needed.`);
    if (node.tagName === 'INPUT' && !['text', 'number'].includes(node.type)) throw new Error(`Unexpected input type: ${field.key}`);
    if (!clearing && node.tagName === 'INPUT' && node.maxLength > 0 && String(payload[field.key]).length > node.maxLength) throw new Error(`Field too long: ${field.key}`);
    let after = clearing ? '' : String(payload[field.key] ?? '');
    if (!clearing && !after) throw new Error(`Empty field: ${field.key}`);
    if (field.label && !clearing) {
      const options = [...node.options].filter(o => o.textContent.trim() === after && !o.disabled);
      if (options.length !== 1) throw new Error(`Condition option not recognized: ${after}`);
      after = options[0].value;
    }
    nodes.push(node);
    return { key: field.key, before: node.value, after, display: clearing ? '(empty)' : String(payload[field.key]) };
  });
  if (action === 'preview' || action === 'preview-clear') return { url: location.href, rows };
  // Chrome's serialization may reorder object keys. Compare field values, not key insertion order.
  if (!expected || expected.url !== location.href || !Array.isArray(expected.rows) || expected.rows.length !== rows.length || rows.some((row, i) => ['key', 'before', 'after', 'display'].some(k => expected.rows[i]?.[k] !== row[k]))) throw new Error('Form changed since preview; preview again');
  // Preflight all fields before the first write. No clicks, submit calls, or key presses.
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    if (!node.isConnected) throw new Error('Form rerendered; inspect partial changes and preview again');
    const prototype = node.tagName === 'SELECT' ? HTMLSelectElement.prototype : node.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, 'value').set.call(node, rows[i].after);
    node.dispatchEvent(new Event('input', { bubbles: true }));
    node.dispatchEvent(new Event('change', { bubbles: true }));
  }
  await new Promise(resolve => setTimeout(resolve, 250));
  const verified = fields.map((f, i) => {
    const matches = document.querySelectorAll(f.selector);
    return { key: f.key, matched: matches.length === 1 && matches[0].value === rows[i].after };
  });
  if (verified.some(v => !v.matched)) throw new Error('Form did not retain all values; inspect partial changes and preview again');
  return { verified, message: clearing ? 'Four Yahoo fields cleared and verified. Photos and other settings were not changed. Nothing saved or submitted.' : 'Four fields filled and verified. Upload photos, check all remaining settings, and save the draft manually. Publication requires separate owner approval.' };
  } catch (error) {
    // Chrome does not consistently propagate exceptions in InjectionResult. Return a structured error.
    if (captureErrors) return { error: error.message };
    throw error;
  }
}
