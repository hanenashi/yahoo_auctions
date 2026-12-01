# ChatGPT JSON exchange — version 1

Implemented in desktop extension 0.2.0. No model API, account automation or Android app is involved. The owner manually shares a generated brief with normal ChatGPT and brings its reply back.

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

**Clear extension editor** empties the unsaved editor, JSON and approval while retaining saved revisions and original photos. You can immediately paste and validate a reply for the same saved revision, then load it for a fresh review. Manual edits after clearing require saving first. **Reload selected record** restores the saved plan. Saving a blank editor creates a new revision and makes earlier replies stale.

To reset Yahoo separately, expand **Clear Yahoo fields for a fresh test** and preview the four values to be emptied, then explicitly clear them. This touches only title, HTML description, condition and opening price on the supported new-listing page, with tab/value rechecks and post-write verification. Select HTML description mode first. Photos, other settings, saved drafts and local records remain intact.

## Verification results

`npm test` covers raw/fenced/truncated JSON, unknown fields, wrong/stale identity, photo IDs, clearing review, literal HTML rendering, Japanese/emoji byte budgets, brief privacy, read-only references and API preview without writes. An HTTP regression splits a Japanese UTF-8 character across request chunks to verify lossless decoding.

Sixteen automated tests and fifteen browser form checks pass. Disposable popup fixtures verified brief generation, malformed reply errors, change preview without editor changes, loading into the editor clearing review/fill, unreviewed save, JSON file selection/import, stale-revision rejection, editor clear/reload and clear/reimport. Form checks include non-mutating clear preview, stale-clear rejection, clearing a condition selector without an empty option and no submission/save clicks. Console checks found no relevant runtime errors during these flows.

The owner tried ChatGPT-generated JSON in the installed Chrome popup and saved local Sigma test revision 3. That is a local review event, not evidence of a new Yahoo draft save. Android transport and actual Yahoo clearing remain device/live checks. No live Yahoo form was cleared during fixture testing.
