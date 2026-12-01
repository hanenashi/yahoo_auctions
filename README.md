# Yahoo Auctions local listing assistant

Local inventory records, Japanese/English listing plans, ordered photo copies, and a Chrome form helper for upcoming photography listings. The API talks only to local files. The extension works only when explicitly invoked; it has no background worker, scraping, polling, Yahoo API calls, or publication action.

Source, sample listing records and metadata-stripped photo copies are public with the owner's permission. Runtime credentials, device-import provenance and untouched originals stay local. See [publication/privacy boundaries](docs/publication.md).

## Start

Requires Node.js 22 or newer (developed with Node 24). No package installation or runtime dependencies are needed.

```powershell
Set-Location C:\GIT\yahoo_auctions
npm start
```

On a fresh clone, run `npm run photos:restore` once to populate the sample records' local photo paths from `assets/public-photos/`. It copies the sanitized public images and never overwrites an existing local original. The sample test record is demonstration/history data, not another item for sale.

Leave the terminal open. It prints a pairing token and listens at `http://127.0.0.1:17389`. The token persists in ignored `.local/api-token`; keep it private. Stop with Ctrl+C. There is no automatic startup.

In Chrome, open `chrome://extensions`, enable Developer mode, choose **Load unpacked**, and select `C:\GIT\yahoo_auctions\extension`. Open its popup, expand **API connection**, paste the token, and connect. The owner loaded this extension on December 1, 2026; its actual preview/fill path was tested successfully on a separate Sigma test draft.

Permissions: temporary access to the active tab, script injection, local extension storage, and access to the loopback API. It does not need file-URL access. The token is stored locally in Chrome extension storage. The permission design follows Chrome's [activeTab](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab) and [scripting](https://developer.chrome.com/docs/extensions/reference/api/scripting) documentation.

## ChatGPT to Yahoo: normal workflow

Version 0.5.0 makes the main workflow Japanese-first. Start with **ChatGPTに相談する → 相談文をコピー**, discuss the item in Japanese (English remains selectable), ask **JSONを返して**, paste the reply, then **回答を確認する → この内容で新しく準備する**. Review the four fields before explicitly filling Yahoo. [日本語の使い方](docs/user-guide.ja.md).

Optional owner-confirmed facts protect model name, condition, price, accessories and defects. The prompt carries these facts. Import shows each AI-proposed difference separately; condition/price keep the confirmed values unless that specific change is selected. Model/accessory/defect evidence is retained separately, and both descriptions require human comparison with it. This is not automatic semantic verification of prose. AI-generated values are never promoted to owner-confirmed facts automatically. Snapshots persist with local revisions.

If import fails, the helper supplies a Japanese **修正依頼をコピー** prompt instead of requiring JSON edits. It asks ChatGPT to repair format without changing facts or inventing missing text. Long exchanges have file downloads; the original reply is omitted from the copy prompt only when a separate original-answer attachment is explicitly required. Nothing is transmitted to ChatGPT automatically.

After updating, restart the API and reload/reopen the unpacked extension, preserving unsaved edits first. **別の商品を準備する** clears the current starter facts and unsaved inputs for another item while preserving saved records and photos.

Version 0.3.0 removes draft IDs, revisions and photo IDs from the normal workflow. After updating, restart the API and reload the unpacked extension. Setup/pairing is unchanged.

1. Click **ChatGPTに相談する**, then **相談文をコピー**. Paste into normal ChatGPT, discuss your item and show it photographs. Ask **Return JSON** when ready.
2. Paste the reply into **ChatGPTの回答** at the top of the helper, or choose its UTF-8 JSON file. Click **回答を確認する**, inspect the text, then **この内容で新しく準備する**. The helper creates and saves a new local listing automatically, unreviewed; it never overwrites another listing.
3. Review the Japanese and English text, condition and price. Tick **商品名・日英の説明・状態・価格を確認しました。写真と残りの設定はヤフオクで追加・確認します。**. If you edited anything, save first and tick the box afterward.
4. Open Yahoo's new-listing form, choose category/catalog and **HTMLタグ入力**. Open the helper while that tab is active, preview the four fields, then explicitly fill.
5. Add photos on Yahoo manually, check their order and captions, and set shipping, closing and all remaining settings. Review and save the Yahoo draft manually. Publication remains a separate owner action.

Older version-1 ChatGPT replies also work in this top panel: their draft identity and photo IDs are discarded when creating the new listing, with a visible notice and a photo-caption review task. You do not need to edit the JSON. The advanced importer below still requires matching identity because it updates an existing saved draft.

The starter prompt also has a file download. JSON replies can be pasted raw or as one complete JSON code block. Copy the code block rather than rich formatted text; incomplete/invalid JSON is rejected without changing records. The suggested clipboard budget remains 16 KiB in both UTF-8 and UTF-16, with a 120 KiB file-import limit. See [the import contract](docs/chatgpt-import.md).

## Advanced local plan and photos

1. Create a new listing ID in the helper, such as `pentax-camera-kit`. Unknown prices and settings start empty; Sigma settings are never copied automatically.
2. Enter owner-supplied facts, Japanese public text and a matching English translation. Keep internal review tasks in their separate field. Disclose defects in both languages; distinguish owner reports from verified observations. Human review establishes factual accuracy and translation consistency.
3. Put original photos under `assets/photos/<listing-id>/`. Enter up to 10 repository-relative photo paths in upload order. Use separately prepared upload copies when a file is 5 MB or larger; originals remain untouched. The helper validates paths and size but does not resize photos.
4. Choose price, condition, shipping and intended closing settings. Clear resolved review tasks, check the review checkbox, and **Save local revision**. Save before closing the popup: unsaved edits disappear when Chrome closes it.
5. Download each numbered photo link. Upload those copies on Yahoo and visually check the order; filename ordering alone is not proof.
6. Open Yahoo's [new-listing form](https://auctions.yahoo.co.jp/sell/jp/show/submit). Select **HTMLタグ入力** for the description. Set category/catalog and check dependent fields.
7. Click the extension icon while that Yahoo tab is active. **Preview changes on current tab** shows every before/after value for title, escaped bilingual HTML, condition, and opening price. It also shows shipping, closing settings and photo order for manual comparison.
8. After reviewing the preview, click **Fill the four previewed fields**. The helper rechecks the plan, tab, URL, selectors and old values, writes the four fields, then verifies retained values. A form mismatch aborts the operation; a site override can leave partial changes, which must be inspected before retrying.
9. Set shipping, closing time, relists, returns and every other auction setting manually. Check the exact description and photo order. Save the Yahoo draft manually using its own draft-save control. Publication remains a separate owner-approved action.

Version 1 does not automate photo upload, category/catalog selection, shipping/closing controls, draft saving, publication, or capture of auction results. Closing time is a local intention in JST; Yahoo offers an hourly range and chooses the final minute. Yahoo warns that closing date/time are not retained when reopening a draft; set them again before any future publication. Verify all actual settings manually.

The existing Sigma record remains a read-only historical reference because it was published by the owner. Its local active status reflects the verification recorded on December 1, 2026, and does not imply ongoing monitoring. Legacy draft snapshots and review flags remain historical evidence. The helper never imports internal Markdown notes into public text or treats prior publication as approval for another auction.

## Advanced import and reset controls

For a text-only test without photos: leave **I reviewed this complete local plan** unchecked, **Save local revision**, then check **商品名・日英の説明・状態・価格を確認しました。写真と残りの設定はヤフオクで追加・確認します。** under Review and fill. Preview and explicitly fill as usual. Title, both descriptions, condition and price must be complete. The preview lists unfinished photos/settings/review tasks; the plan stays unreviewed. This temporary option resets on edits, saves, reloads and reopening. It never saves or publishes on Yahoo.

For a fresh test, **Clear extension editor** empties the unsaved editor, imported JSON and approval. Saved revisions and photo files remain intact; **Reload selected record** restores the saved plan. You may paste/import a reply for the same saved revision immediately after clearing; further manual editor changes require saving first. Saving the blank plan creates a new revision, so old replies then become stale.

Under **Clear Yahoo fields for a fresh test**, click **Preview clearing Yahoo fields**, review the values, then **Clear the four previewed Yahoo fields**. This empties title, HTML description, condition and opening price only. It rechecks the active tab and unchanged form values and verifies the result. Photos, other settings and local records remain intact; no draft save or submission occurs. Select HTML description mode first. Clear and fill previews cannot be used interchangeably.

The version-1 bound exchange remains under **Saved listings and advanced tools → ChatGPT brief & JSON import** for editing an existing record.

1. Save the selected draft with known facts and selected photo paths. It can remain incomplete and unreviewed.
2. Expand **ChatGPT brief & JSON import**, then **Prepare ChatGPT brief**. Review it, copy it into ChatGPT or download the handoff `.md` to attach. Add missing item facts in the conversation; attach photographs separately.
3. Discuss the listing and ask **Return JSON**. Paste the complete reply (raw JSON or one JSON code block), or choose its UTF-8 `.json` file.
4. Click **Validate & preview JSON** and inspect every change. **Load preview into editor** clears human approval and leaves the changes unsaved.
5. Review both languages, defects, photo order and settings. Resolve review tasks, check the review box and save before using the existing preview/fill controls.

Replies must match the saved draft ID/revision; generate a fresh brief after saving another revision. Photo IDs map only to that revision's selected files. Review briefs before sharing: owner-entered text may itself contain private information.

The suggested clipboard target is **16 KiB in both UTF-8 and UTF-16**, with live size counters. This is a conservative application budget, not a guaranteed Android clipboard limit; keyboards and apps may have lower limits. Longer briefs have `.md` downloads and replies can use `.json` files up to **120 KiB**. Photo bytes stay outside JSON. See [the import contract](docs/chatgpt-import.md). The Android app is still a proposal.

## Files and API

- `api/`: Node HTTP server and file storage. Shared plan validation/rendering and ChatGPT exchange helpers live in `extension/lib/`.
- `extension/`: unpacked Manifest V3 Chrome helper. Field mapping is isolated in `fields.js`.
- `listings/<id>/metadata.json`: inventory facts and historical metadata, preserved when plans change.
- `listings/<id>/assistant-revisions/00000001.json`: complete immutable local plan revisions, timestamps, review state, and exact public payloads. These are local planning events, never proof of Yahoo saving/publication.
- `listings/<id>/photo-selection.json`: historical photo selection evidence, retained unchanged.
- `assets/photos/<id>/`: originals and separately prepared copies, ignored by Git.
- `assets/public-photos/`: metadata-stripped publication copies and a SHA-256 manifest. These retain the original compressed image data and any ICC color profile.
- `test/`: API tests and local browser fixtures that use disposable records.

See [the API contract](docs/api.md), [the roadmap](docs/roadmap.md), and [the proposed Android/ChatGPT workflow](docs/android-workflow.md). The source repository is public; running it does not send inventory or credentials to a server. The Android app is a proposal, not an implemented feature.

## Checks

```powershell
npm test
npm run test:fixture
```

The first command runs twenty-four API/model/import tests, including clipboard byte budgets, JSON rejection and lossless Japanese HTTP input. The second starts an editor fixture at `http://127.0.0.1:17390/popup.html` and form checks at `http://127.0.0.1:17390/fixture.html`. Click **Run form safety checks**. Use the top panel to test new-listing import. Expand advanced tools and select `test-camera` to try bound import; `/reply.json` provides a reply for the fixture's current saved revision. The editor fixture uses a Chrome API stand-in and disposable records; it does not prove unpacked-extension installation or Chrome injection. Ctrl+C stops both fixture servers and cleans up their temporary records.

QA performed on December 1, 2026: seven API/model tests and eleven local browser form checks passed. Actual owner-loaded Chrome extension pairing, preview, fill and four-field verification passed on Yahoo. Ten approved numbered photo copies were uploaded through browser controls and visually verified; the separate test draft was saved and reopened with bilingual text, photos, category/product/brand, condition, price and shipping intact. No auction was published. The existing Sigma auction and original record remain untouched.

The live test caught and fixed Chrome object-key reordering during preview serialization, Windows description line endings, and missing injected-error messages. The test record is `sigma-100-300-f4-draft-test-20261201`; it is workflow evidence, not additional inventory for sale.

The v0.5 popup offers a saved English / 日本語 interface switch and a compact three-step workflow. “Copy ChatGPT prompt” generates and copies in one click. Prompt options and confirmed facts, long-answer file import, saved records and reset tools are expandable. The review editor appears after import or selecting an editable draft; open the English translation before confirming both descriptions. Interface switching keeps unsaved input and the original listing language.
