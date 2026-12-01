# ChatGPT JSON exchange

## Normal workflow — extension 0.4.0

The primary popup and conversation are Japanese-first. [日本語の使い方](user-guide.ja.md) describes the current labels and normal flow; English conversation remains an option. The optional **確認済みの情報を固定する** panel captures only owner-confirmed model, condition, price, accessories and defects. It is included in the generated self-contained prompt.

The reply may propose structured `item_name`, `accessories` and `defects` in addition to the public fields. Import displays individual differences; confirmed price/condition remain in force by default. Each accepted change needs its own checkbox. The owner must also confirm that both descriptions and effective values match the retained facts. Model/accessory/defect snapshots are preserved separately; code does not determine whether every prose statement is accurate or consistent. Unknown/unreviewed AI proposals do not become owner facts automatically.

Malformed replies reveal **修正依頼をコピー**: a Japanese repair request with the error, required schema and confirmed facts. It requests format repair without changing facts, omitting defects or guessing truncated content. The original reply is included only when the whole prompt fits the copy budget. Otherwise a separate original-answer attachment is explicitly required and provided as a download. Oversized prompts have Markdown downloads and copying is disabled above the conservative budget. No repair or data transmission is performed automatically.

Use **ChatGPTと出品文を作る** at the top of the popup. **ChatGPTに相談する → 相談文をコピー** supplies a reusable conversation prompt. Discuss facts and attach photographs in normal ChatGPT; ask **Return JSON** when ready. No OpenAI API key is used.

Paste the complete JSON reply or choose its UTF-8 file, click **回答を確認する**, inspect the content, then **この内容で新しく準備する**. This creates a fresh local draft with an internally generated ID and saves the imported plan unreviewed. It never updates the selected/previous listing. There is no need to create a record, enter photo paths, align IDs or edit revision numbers.

The minimal portable reply is:

```json
{"schema_version":2,"listing":{"title":"","description_ja":"","description_en":"","condition_label":null,"opening_price_jpy":null,"review_required":[]}}
```

The five public fields are required. Optional `review_required`, `shipping` and `closing` use the existing plan types, with defaults of no review tasks and null settings. Unknown keys/approval flags/scripts/raw photo paths fail validation. Public text is escaped, never executed. Unknown condition/price remain null until the owner supplies them; the text review cannot enable filling until all four form fields are complete.

Review the prepared text, condition and price, then check **商品名・日英の説明・状態・価格を確認しました。写真と残りの設定はヤフオクで追加・確認します。**. Preview and explicitly fill Yahoo's four fields. Upload photos and check order/captions, category, shipping, closing and remaining settings on Yahoo manually. Save the Yahoo draft manually; nothing publishes automatically. Full local-plan approval remains separate, and unresolved questions stay visible.

Existing version-1 replies work in this top panel too. Their draft ID/revision and photo IDs are discarded, shown as a notice, rather than matched against a record or resolved to images. Descriptions/settings are retained; a caption review task is added when photo IDs were supplied. This migration only creates NEW listings. The advanced importer retains strict identity checks for edits to existing records.

Authenticated `POST /api/imports` receives `{ "text": "<reply>" }` plus optional owner-confirmed facts, explicit accepted conflict keys and a mandatory prose-review acknowledgement when facts are protected. It validates before creating files, then creates a unique draft and immutable unreviewed revision, including canonical fact snapshots. It returns `{ record, warnings }`. Repeated successful imports create separate listings. A malformed reply creates no record. Clipboard/file limits below still apply. See [the API contract](api.md).

## Advanced existing-record exchange — version 1

The earlier bound workflow remains under **Saved listings and advanced tools → ChatGPT brief & JSON import**. It edits an existing selected draft, using its ID/revision/photo manifest. Prefer the top panel for the simpler photos-later workflow.

Records with protected owner facts cannot use this older bound importer; use the comparison flow above. This prevents bypassing confirmed-value protection. Direct owner edits remain possible in the editor, with a new local revision on save.

## Workflow and identity

Save a local draft first, including any known facts in the public text/review tasks and chosen photo paths. **Prepare ChatGPT brief** exports the current plan, draft ID/revision, disclosure instructions and photo IDs. It does not export metadata/history, pairing credentials, absolute paths or photo bytes. Owner-entered text and photo filenames still need review before sharing. Supply additional facts and attach photographs separately in the chat.

The generated brief is the authoritative template for that saved revision. Ask **Return JSON** after discussion. Import raw JSON or a single complete JSON code block, with no surrounding prose. The [conversation template](templates/handoff-to-chatgpt.md) documents the envelope. Every specified field is required; unknown values are null. Unsupported/extra keys are rejected, including approval or publication commands.

`draft_id` and integer `draft_revision` must match the selected saved draft. `photo-01`, `photo-02`, etc. refer only to its saved photo order; the importer resolves them to existing allowed local files. They are revision-scoped, not permanent global image IDs. Unknown, repeated, URL or raw-path IDs fail. Generate a new brief after saving another revision. A published reference cannot receive an import.

**Validate & preview JSON** calls authenticated `POST /api/listings/<id>/import-preview` with `{ "text": "<reply>" }`. It returns the mapped plan, field changes, blockers, source hash, draft identity, size counters and `reviewed: false`. It writes no revision. **Load preview into editor** rechecks the saved revision/hash and unchanged reply, then clears review and marks the editor unsaved. Review the facts, translations and photo order; resolve blockers, explicitly check review and save before filling. Schema validation cannot establish factual accuracy or correct translation.

Descriptions remain plain text and are escaped for the Yahoo HTML field. Text that resembles code/HTML is never executed. No reply can publish, request arbitrary browser operations, upload photos or change credentials.

## Clipboard and file transport

- Aim below **16 KiB measured in both UTF-8 and UTF-16**. Japanese text often needs three UTF-8 bytes per character; emoji may use multiple UTF-16 code units. The popup reports character count and both byte sizes. Brief copying is disabled above this suggested budget; download `.md` instead.
- This is an application target, not a universal Android maximum. The Android Binder buffer is shared and its documented 1 MB size does not promise a safe clipboard payload. Keyboards, source/destination apps and device versions may impose smaller limits. Test the actual phone/app round trip. Sources: [Android transaction limits](https://developer.android.com/reference/android/os/TransactionTooLargeException), [copy/paste guidance](https://developer.android.com/develop/ui/views/touch-and-input/copy-paste).
- Replies above the copy budget can still import as a UTF-8 `.json` file, up to **120 KiB**. The same parser validates pasted and file content; incomplete/truncated JSON fails without changing the editor. Optional UTF-8 BOM and one JSON code fence are accepted. Invalid UTF-8 files are rejected.
- Download links offer the handoff `.md` and compact reply-template `.json`. If the chat can provide files, request a complete `.json` attachment; otherwise save the entire code block as UTF-8 JSON. Never drop defect disclosures merely to reduce transfer size. Keep images/base64 outside JSON.
- A future native Android implementation should support file selection/share content URIs for large transfers rather than clipboard-only import. See [ClipData.Item](https://developer.android.com/reference/android/content/ClipData.Item). The desktop extension does not run in standard Android Chrome.

## Retrying an import

To test the four fields before choosing photos, save the imported plan with full review unchecked. Under Review and fill, check **I checked the four fields for a text-only test**, then preview and explicitly fill. Title, both descriptions, condition and price remain required. Unfinished photos/settings/review tasks stay visible and the plan remains unreviewed. The option is local to this popup and resets on edits, save, reload or reopening; JSON cannot enable it. It does not save or publish on Yahoo.

**Clear extension editor** empties the unsaved editor, JSON and approval while retaining saved revisions and original photos. You can immediately paste and validate a reply for the same saved revision, then load it for a fresh review. Manual edits after clearing require saving first. **Reload selected record** restores the saved plan. Saving a blank editor creates a new revision and makes earlier replies stale.

To reset Yahoo separately, expand **Clear Yahoo fields for a fresh test** and preview the four values to be emptied, then explicitly clear them. This touches only title, HTML description, condition and opening price on the supported new-listing page, with tab/value rechecks and post-write verification. Select HTML description mode first. Photos, other settings, saved drafts and local records remain intact.

## Verification results

`npm test` covers raw/fenced/truncated JSON, unknown fields, wrong/stale identity, photo IDs, clearing review, literal HTML rendering, Japanese/emoji byte budgets, brief privacy, read-only references and API preview without writes. An HTTP regression splits a Japanese UTF-8 character across request chunks to verify lossless decoding.

Sixteen automated tests and fifteen browser form checks pass. Disposable popup fixtures verified brief generation, malformed reply errors, change preview without editor changes, loading into the editor clearing review/fill, unreviewed save, JSON file selection/import, stale-revision rejection, editor clear/reload and clear/reimport. Form checks include non-mutating clear preview, stale-clear rejection, clearing a condition selector without an empty option and no submission/save clicks. Console checks found no relevant runtime errors during these flows.

The owner tried ChatGPT-generated JSON in the installed Chrome popup and saved local Sigma test revision 3. That is a local review event, not evidence of a new Yahoo draft save. Android transport and actual Yahoo clearing remain device/live checks. No live Yahoo form was cleared during fixture testing.
