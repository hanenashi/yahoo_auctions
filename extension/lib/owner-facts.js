import { CONDITIONS } from './plan.js';

export const FACT_LABELS = { item_name: '商品名・型番', condition_label: '商品の状態', opening_price_jpy: '開始価格', accessories: '付属品', defects: '傷・不具合・制限事項' };
export const emptyFacts = () => ({ item_name: null, condition_label: null, opening_price_jpy: null, accessories: null, defects: null });
const fail = message => { throw Object.assign(new Error(message), { status: 400 }); };
export function validateFacts(value = null) {
  if (value === null) return emptyFacts();
  const keys = Object.keys(emptyFacts());
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length !== keys.length || keys.some(key => !Object.hasOwn(value, key))) fail('確認済み情報の形式が正しくありません。');
  const f = structuredClone(value);
  if (f.item_name !== null && (typeof f.item_name !== 'string' || !f.item_name.trim() || f.item_name.length > 300)) fail('商品名・型番を300文字以内で入力してください。');
  if (f.condition_label !== null && !CONDITIONS.includes(f.condition_label)) fail('商品の状態を選択肢から選んでください。');
  if (f.opening_price_jpy !== null && (!Number.isSafeInteger(f.opening_price_jpy) || f.opening_price_jpy < 1)) fail('開始価格は1円以上の整数にしてください。');
  for (const key of ['accessories', 'defects']) if (f[key] !== null && (!Array.isArray(f[key]) || f[key].length > 30 || f[key].some(v => typeof v !== 'string' || !v.trim() || v.length > 500))) fail(`${FACT_LABELS[key]}は1行500文字以内、30行以内で入力してください。`);
  return f;
}
export function protectFacts(plan, proposedFacts, confirmedFacts, acceptedChanges = []) {
  const confirmed = validateFacts(confirmedFacts), proposed = validateFacts(proposedFacts);
  const conflicts = Object.keys(confirmed).filter(key => confirmed[key] !== null && proposed[key] !== null && JSON.stringify(confirmed[key]) !== JSON.stringify(proposed[key]))
    .map(key => ({ key, label: FACT_LABELS[key], confirmed: confirmed[key], proposed: proposed[key] }));
  if (!Array.isArray(acceptedChanges) || new Set(acceptedChanges).size !== acceptedChanges.length || acceptedChanges.some(key => !conflicts.some(c => c.key === key))) fail('変更の確認状態が古くなりました。回答をもう一度確認してください。');
  const effective = Object.fromEntries(Object.keys(confirmed).map(key => [key, confirmed[key] === null ? null : acceptedChanges.includes(key) ? proposed[key] : confirmed[key]]));
  const checkedPlan = structuredClone(plan);
  for (const key of ['condition_label', 'opening_price_jpy']) if (confirmed[key] !== null) checkedPlan[key] = effective[key];
  return { plan: checkedPlan, confirmed_facts: effective, conflicts,
    facts_review_required: Object.values(confirmed).some(value => value !== null),
    unreported: Object.keys(confirmed).filter(key => confirmed[key] !== null && proposed[key] === null) };
}
