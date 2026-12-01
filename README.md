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

## Prepare and fill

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

## Files and API

- `api/`: Node HTTP server, plan validation, file storage and public payload rendering.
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

The first command runs the API/model tests. The second starts an editor fixture at `http://127.0.0.1:17390/popup.html` and form checks at `http://127.0.0.1:17390/fixture.html`. Click **Run form safety checks**. The editor fixture uses a Chrome API stand-in and disposable records; it does not prove unpacked-extension installation or Chrome injection. Ctrl+C stops both fixture servers and cleans up their temporary records.

QA performed on December 1, 2026: seven API/model tests and eleven local browser form checks passed. Actual owner-loaded Chrome extension pairing, preview, fill and four-field verification passed on Yahoo. Ten approved numbered photo copies were uploaded through browser controls and visually verified; the separate test draft was saved and reopened with bilingual text, photos, category/product/brand, condition, price and shipping intact. No auction was published. The existing Sigma auction and original record remain untouched.

The live test caught and fixed Chrome object-key reordering during preview serialization, Windows description line endings, and missing injected-error messages. The test record is `sigma-100-300-f4-draft-test-20261201`; it is workflow evidence, not additional inventory for sale.
