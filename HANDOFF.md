# Handoff: Yahoo Auctions listing assistant

Prepared 2026-12-01 (Asia/Tokyo).

## Simplified bilingual popup — v0.5.0

The popup now has a persistent English / 日本語 interface selector, initially based on the browser language. UI language changes preserve unsaved editor text, pasted JSON, owner facts, accepted proposals and review state. Condition option labels translate while explicit underlying Japanese values stay unchanged. User listing prose, stored titles, JSON and protocol identifiers are excluded from UI translation. ChatGPT conversation language is separate, defaults to the saved UI language on reopening, and remains under prompt options.

The existing visual style is retained. The primary screen shows two ChatGPT steps, a one-click generate-and-copy prompt action, and a readable import preview. The third review step appears for editable drafts; advanced records, identity-bound import, file transfer, full-plan settings, English translation editor and reset controls use collapsible sections. English translation review is still required by the text-review acknowledgement. No review or stale-preview guards were relaxed. The local fixture serves the new `extension/lib/i18n.js` module. Reload the unpacked extension for the UI update; no API restart is needed for this UI-only change.

All 24 Node tests pass. IAB checks on disposable fixture records verified both UI languages, preference persistence on reload, one-click prompt copying, readable import and editable draft creation, unchanged Japanese condition values when saving from English, unsaved text and review-checkbox preservation, protected proposal choices surviving language changes, and English malformed-answer recovery. Screenshots checked hierarchy, spacing, copy, button visibility and wrapping in the existing popup design. Console checks were clean. Actual Chrome injection and Android/device layouts were not exercised for this UI update; no live Yahoo fields were changed. The temporary fixture server and tabs were closed.

## Japanese conversation, owner facts and repair requests — v0.4.0

The owner approved implementing the three priorities from the mobile concept before Android development. The main desktop popup is now Japanese-first, with Japanese conversation by default and an English option. See `docs/user-guide.ja.md`. The generated self-contained prompt carries optional owner-confirmed model, condition, price, accessory and defect facts; it never sends anything to ChatGPT automatically. No Android app has been built.

`extension/lib/owner-facts.js` validates separate canonical fact snapshots. The simple import path compares AI proposals, holds confirmed condition/price by default, and requires an explicit checkbox for each accepted difference. Owner model/accessory/defect evidence is retained separately; human review of both descriptions against those facts is mandatory when protected facts exist. Code does not establish semantic consistency of prose. Unreviewed AI proposals never become owner-confirmed facts automatically. The API independently enforces the fact-review acknowledgement and allowed conflict choices before creating a record. Canonical facts persist alongside plan revisions. Direct owner edits to previously protected price/condition update those snapshots on explicit save; an advanced bound import is rejected for a record with protected facts so it cannot bypass the normal comparison flow.

Malformed replies show a Japanese explanation and **修正依頼をコピー**, including expected structure, confirmed facts and the original reply when it fits the conservative copy budget. Longer originals are provided as a separate text-file attachment, explicitly requested in the repair prompt; no truncation or guessed repair. Oversized prompts have Markdown downloads. Repairs require manually returning to ChatGPT. The final Japanese publication message is **自動で出品されることはありません**.

Browser fixtures verified Japanese prompt generation, malformed JSON recovery, separate changes for all protected fields, default locked price/condition, explicit acceptance of price only, mandatory prose review, persisted defect/model facts, photos-later text preview and fresh-item reset. Twenty-four Node tests pass, including server enforcement and long repair/file fallback. No live Yahoo form was changed for these features. Restart the loopback API and reload/reopen the unpacked extension after preserving unsaved edits. Existing sections below are historical.

## Simplified normal workflow — version 0.3.0

The owner requested a workflow their wife can use without debugging JSON IDs: Get ChatGPT prompt → discuss item/show photos in normal ChatGPT → Return JSON → paste in top panel → Check reply → Use as a new listing → review four fields → preview/fill Yahoo → upload photos/set other controls manually.

The top **Start with ChatGPT** panel is independent of the selected record, including read-only references. Shared `portableBrief`, `portableTemplate` and `portableReply` use schema version 2 with no draft/revision/photo IDs. Authenticated POST `/api/imports` validates first, creates an internally named new local draft, and saves its plan unreviewed. Older version-1 replies are accepted here as new content: discard their draft/revision/photo mappings, show a notice, retain descriptions and add a caption review task when needed. Never substitute existing Sigma photos. No existing listing is overwritten.

The visible text review checkbox permits the four saved, complete fields to be previewed/filled without photos. It resets on edits/save/reload and never records full-plan approval. Shipping/closing intentions, local photos, complete-plan review and the strict existing-record importer remain under advanced controls. Full-plan validation is unchanged. The generated prompt asks ChatGPT not to invent facts or numbered photo captions; photos are attached to ChatGPT and uploaded to Yahoo separately.

Twenty Node tests cover portable replies, unknown fields, migration of older replies, no writes for malformed input and separate unreviewed records on repeated import. Browser fixtures verified prompt generation, schema-2 paste/check/new record/review without photos, older-ID/photo replies, and invalid JSON errors. No live Yahoo fields were changed for this feature. Restart the API and reload/reopen the unpacked extension to use v0.3.0; preserve unsaved edits first. Older sections below document historical versions.

## Text-only test fill — 2026-12-01

Owner authorized four-field testing without photos. Save the plan with complete-plan review unchecked, then explicitly select **I checked the four fields for a text-only test** under Review and fill. Shared `textFillBlockers` requires title, JA/EN descriptions, condition and positive price; full-plan blockers remain unchanged. The transient popup-only option permits preview/fill against an unchanged saved draft despite unfinished photos, settings and review tasks. It is never imported from JSON or persisted as full approval, and resets on edits/save/reload/reopening. Preview displays unfinished tasks and mode. Normal reviewed-plan validation and publication boundaries remain. No API restart is required for this option; reopen the popup after preserving unsaved changes.

## Current state for the next chat

Desktop extension/API version 0.2.0 includes manual ChatGPT JSON exchange, file fallback, fresh human review and both reset controls. Read README and `docs/chatgpt-import.md` first; historical implementation notes below are retained as history. The original published Sigma record remains read-only.

The owner saved ChatGPT-authored text as local test revision 3 (`sigma-100-300-f4-draft-test-20261201`). Revision-2 example replies/prompts are now stale; generate a fresh brief from the selected saved record. This revision records local review only and does not establish another Yahoo draft save, upload or publication. Sixteen automated tests and fifteen browser form checks pass. Editor clear/reload and clear/reimport also passed in disposable browser fixtures. Actual Yahoo clear remains an owner-triggered check; Android is still a proposal.

This update is prepared for the owner's explicitly requested public push. Credentials, private provenance, untouched originals and infrastructure audit material stay ignored. The running loopback API is local only. Reopen the popup to load current assets; preserve unsaved edits first. Reload the unpacked extension if Chrome retains older assets.

## Reset controls — 2026-12-01

Owner requested both editor and Yahoo-form clearing. **Clear extension editor** empties the unsaved plan/JSON and clears approval, retaining all stored history and photo files. Reload restores the saved plan. The freshly cleared editor permits reimport against the same saved revision; subsequent manual edits require saving first. Saving a blank plan increments the revision and invalidates old replies. **Preview clearing Yahoo fields** and **Clear the four previewed Yahoo fields** clear only title/HTML description/condition/price on supported new-listing pages. Active-tab, stale-value and post-write checks remain; no photos, submission or saved drafts are touched. Fixture coverage now includes clear preview, stale-clear rejection, clearing a select without an empty option and no submit/save clicks. Sixteen Node tests and fifteen browser form checks pass; actual Yahoo clearing remains an owner-triggered check.

## ChatGPT JSON import implemented — 2026-12-01

Follow-up screenshot exposed Yahoo's alternate new-listing path `/jp/show/submit?category=0`. The form guard now accepts that exact path and `/sell/jp/show/submit` on the HTTPS Yahoo origin, retaining existing-auction and field preflight checks. A regression test covers both routes and rejects other origins, ports, confirmations and auction-ID targets. Sixteen automated tests and eleven browser form checks pass. Chrome popup intrinsic width is now explicitly 520px to prevent its viewport sizing collapsing the editor into a narrow strip. Reopen the popup to load the fix; preserve unsaved editor changes first. Actual Yahoo preview on this alternate path remains an owner check after reopening; select category and HTML description mode first.

Extension/API version 0.2.0 adds **ChatGPT brief & JSON import**. Save a local draft first; generate a bound brief, discuss it in normal ChatGPT and ask Return JSON. Paste raw JSON or one complete code block, or select a UTF-8 `.json` file. Validate/preview, explicitly load into the unsaved editor, review and save. Loading always clears review; no AI reply approves or fills anything automatically.

- Shared browser/Node helpers: `extension/lib/plan.js` and `extension/lib/chatgpt.js`. `api/model.js` re-exports validation/rendering and retains Node hashing. Authenticated POST `import-preview` validates but never saves. UTF-8 request bodies are decoded only after collecting chunks.
- Replies require exact versioned fields, matching saved draft ID/revision and unique supplied photo IDs. Those IDs map to that revision's selected local paths. Unsupported fields, arbitrary paths, stale identities and published references fail. Preview includes changes, blockers and source hash; applying rechecks freshness.
- Suggested clipboard budget: 16 KiB in both UTF-8 and UTF-16, not a guaranteed Android limit. Live counters and longer `.md` brief / `.json` reply file transfers avoid relying on the clipboard. Import maximum 120 KiB. Images stay outside JSON. See `docs/chatgpt-import.md` and README.
- Fifteen automated tests pass, including malformed/truncated JSON, wrong/stale identity, photo IDs, review, byte budgets, brief privacy and HTTP UTF-8 chunk boundaries. Disposable browser fixtures verified brief generation, paste/fence/file import, preview without editor changes, load clearing review/fill, unreviewed save and stale reply rejection. No live Yahoo form was changed for this feature. Android and actual updated Chrome packaging remain device checks.
- Restart the local API and reload the unpacked Chrome extension after updating. No new extension permissions. Android remains a proposal requiring a storage adapter and on-device Yahoo feasibility work; earlier statements below that desktop import is unimplemented are superseded by this section.

## Public source and Android proposal — 2026-12-01

The owner authorized updating the documentation and pushing this repository publicly, including listing records and auction photographs. This authorizes source publication only; existing auction-publication approval rules still apply.

- `docs/android-workflow.md` describes the proposed phone-only Android companion: local items/photos, copy a generated brief into normal ChatGPT, paste versioned JSON back, validate and review, then explicitly fill/save an unpublished Yahoo draft. No Android app or mobile import endpoint has been built.
- `docs/templates/handoff-to-chatgpt.md` is the proposed conversation/output contract. It must be supplied to ChatGPT; it is not automatically discovered or remembered. Mobile photo IDs require a storage adapter and are not accepted by the current desktop API.
- First mobile milestone: prove Yahoo login, fields, photo upload/order and draft save/reopen on the target Android device. Standard Android Chrome does not run the desktop extension. A native WebView shell is proposed, subject to actual Yahoo authentication compatibility.
- `docs/publication.md` documents public/private boundaries. Raw device-import provenance, private runtime credentials/configuration and untouched originals remain ignored. Other repositories were consulted only to identify private references and were not copied into this project.
- `assets/public-photos/` contains separate metadata-stripped JPEG copies plus a checksum manifest. `scripts/prepare-public-photos.py` preserves compressed image data and ICC profiles; local originals are unchanged. `npm run photos:restore` populates sample local paths after cloning without overwriting existing files.
- Public commits use the owner's GitHub noreply identity. Review the actual staged files before publishing; do not force-add ignored local material. Source publication does not expose or deploy the loopback API.

## Live extension test completed — 2026-12-01

The owner loaded `extension/` in Chrome and explicitly requested a new test draft using the existing Sigma information. The real extension was paired to the local API and successfully previewed, filled and verified title, bilingual HTML description, condition and JPY 40,000 price on Yahoo's new-listing form.

- Separate local test record: `listings/sigma-100-300-f4-draft-test-20261201/`. It is workflow evidence, not additional equipment for sale. Its title begins `【テスト下書き】`.
- Connected browser controls selected the same Pentax autofocus lens category and matching Sigma catalog product, confirmed the brand as シグマ, uploaded ten numbered photo copies, visually verified their order, and saved the unpublished draft. Yahoo confirmed `下書きを保存しました`; draft count increased from one to two, preserving the prior Sigma draft.
- The test draft was explicitly reopened from Yahoo's saved-draft list after reloading. Both descriptions, ten photos, catalog/brand, condition, price, Hokkaido origin, seller-paid 宅急便（EAZY） and 3–7-day dispatch persisted. It remains unpublished; neither the existing Sigma auction nor the original local record was modified.
- Yahoo explicitly warns closing date/time are NOT saved in drafts. The test selected December 4, 14時台 before saving; reopening displayed defaults (December 4, 15時台). Do not interpret the local intended closing time as a persisted setting or an approved publication time.
- Yahoo normalized the saved description to uppercase DIV/BR/HR tags and removed lang attributes. Wording, aperture/dust/fungus/finish disclosures and both sample mappings remained. `platform-description.html` archives that observed normalized HTML; revision 2 retains the exact requested payload.
- Live testing caught and fixed object-key order changes in Chrome's injected-script result serialization, CRLF/CR description normalization, and missing injected-script error messages. Seven API/model tests and eleven browser form checks pass. Actual Chrome preview/fill/verification also passed.
- Verification event: `events/2026-12-01-draft-test-verified.json` inside the test record. Temporary fixture server/tabs were closed. The API was left running for the installed helper; its token remains in ignored `.local/api-token` and Chrome extension storage. The verified unpublished Yahoo draft was left open.

The earlier implementation notes below are preserved as historical context; their statements that live injection remained untested are superseded by this section. No publication, remote, commit, push or deployment occurred.

## Implementation update — 2026-12-01

The original handoff below is preserved as planning history. A first local API/Chrome helper now exists; read `README.md` and `docs/api.md` for current setup and behavior.

- Run `npm start` with Node 22+; no dependencies to install. The authenticated API binds to `127.0.0.1:17389`, stores its token in ignored `.local/api-token`, and works only with local files.
- Load `extension/` manually as an unpacked Chrome extension and pair using the printed token. This has not yet been installed or tested as an actual Chrome extension.
- Create new local draft records; edit dedicated Japanese/English public text, condition, price, shipping/closing intentions, ordered photo paths and review tasks in the popup. Save immutable local revisions with exact escaped public HTML payloads.
- The Sigma record is a read-only reference. Its metadata, drafts, selection, history and originals were not modified. No fresh auction-status check was performed.
- Download numbered photo copies. Upload and visually verify order manually. No resizing is implemented.
- Preview and explicitly fill title, HTML description, condition and opening price only. The form must be the new-listing page; use HTML description mode. Shipping, closing, category/catalog, photo upload and Yahoo draft saving remain manual. No publication code exists.
- Field mapping is separate in `extension/fields.js`. The new-listing URL and four selectors were re-inspected on Yahoo read-only; no data was entered or saved there. Hidden description in normal mode is correctly rejected.
- `npm test`: six API/model tests passed. `npm run test:fixture`: disposable popup fixture create/edit/review/save/reload and photo-link generation passed through connected browser controls; nine form safety checks passed. No relevant console errors/warnings. Browser fixtures use a Chrome API stand-in and do not prove actual extension injection.
- Temporary QA browser tabs and servers were closed. No remote, push, deployment or commit was made. The repository was already entirely untracked before development.

Next practical check: manually load the unpacked extension, pair with the local API, and test its actual injection path on an upcoming explicitly reviewed new draft. Preserve the live Sigma auction and stop before publication.

## Next chat objective

Build a reusable local assistant for preparing and partially filling Yahoo Auctions listings for the owner's photography equipment. The user says all upcoming listings will follow the workflow established here and has more photo equipment to sell. They requested this handoff before starting a new chat; no dashboard or custom extension has been implemented yet.

Work in `C:\GIT\yahoo_auctions`. This is the actual repository; the previous chat's original working directory elsewhere under Documents is not the project. Read `AGENTS.md` and `README.md` first.

## Agreed workflow and boundaries

1. Owner supplies item facts, condition, accessories and photographs.
2. Maintain structured local inventory and an append-only listing history.
3. Prepare Japanese listing text, with a matching English translation underneath. Disclose defects consistently in both languages; distinguish owner reports from verified observations.
4. Select and order up to 10 auction photos with owner review. Retain originals; generate separate upload copies when required.
5. Preview the exact text, photos, condition, price and shipping settings before filling.
6. Fill the browser form and save an unpublished draft. Stop before publishing/submitting for the owner's review and explicit approval. Permission to fill or save a draft does not authorize publication.
7. After the owner publishes, record the auction URL/ID and verified final settings locally. Later record bids/outcomes/sale/shipping manually when requested.

No scraping, scheduled monitoring, live syncing, automatic imports, remote Git, pushes or deployment. A user-requested one-time browser check of their listing was used here; it is not authorization for background collection. The published Sigma auction is a reference, not a target for development writes.

Seller-paid shipping was approved for the Sigma listing. Treat future listings' shipping, prices, dates and condition as reviewable choices, rather than silently copying all settings from the first item.

## Proposed implementation direction

The prior chat discussed these two cooperating parts; the stack and exact architecture are still open:

- A local web dashboard over the repository records: inventory list, listing editor, condition/review checklist, Japanese and English description preview, ordered photo picker, upload preparation, and listing history.
- A small Chrome form helper or extension: take the selected listing, preview a field-by-field change plan, fill text/settings, upload photos in the intended order, verify the resulting form and stop before publishing. Capture the published URL/final settings only on explicit request.

Existing Codex browser controls already worked. A custom extension's value is a reusable, deterministic workflow and fewer repetitive interactions, rather than access the agent currently lacks. Decide whether a local export/import payload is sufficient for the first version before introducing a local API bridge. No Yahoo private API or supported seller API integration has been investigated or promised.

Suggested first implementation slice: read the existing records, normalize a reusable schema, build the local review/editor and ordered upload export, then implement one explicitly triggered form-fill path. Keep browser field mapping separate from inventory data and test against a local fixture before using a real auction form. Re-inspect the actual page before relying on stored selectors.

## Current repository contents

- `listings/sigma-100-300-f4-pentax-kit/metadata.json`: item facts, condition, pricing, sample mappings, auction details, draft snapshot, history and publication history.
- `draft.ja.md` and `draft.en.md` within that folder: working description drafts. The local Japanese draft contains internal review notes; do not send the entire Markdown file as the public description.
- `photo-import.json`: imported photo paths/checksums and source information.
- `photo-selection.json`: approved 10-photo order and actual upload paths.
- `assets/photos/sigma-100-300-f4-pentax-kit/item/`: 16 original phone photographs.
- `assets/photos/sigma-100-300-f4-pentax-kit/heron/`: 2 original sample photographs.
- `assets/photos/sigma-100-300-f4-pentax-kit/upload/`: smaller heron JPEG upload copies.
- Contact sheets and glass-review previews in the photo directory.
- `docs/roadmap.md`: initial small roadmap.

Images are ignored by Git by default; metadata and Markdown remain trackable. This is a local initialized Git repository. No commit, remote or push was made in this chat. Inspect actual Git status before changing it.

## Live Sigma reference listing

- URL: https://auctions.yahoo.co.jp/jp/auction/u1254469928
- Owner published it; agent only filled/saved the draft and subsequently verified publication.
- Verified active on 2026-12-01; recheck only when needed, since status may change.
- Title: SIGMA APO 100-300mm F4 EX IF ペンタックスK用 2x EXテレコン付
- Items: Pentax K mount Sigma APO 100-300mm F4 EX IF and Sigma APO TELE CONVERTER 2x EX.
- Opening price: JPY 40,000 (initially provisional, then verified live).
- Start: 2026-12-01 14:56 JST (minute precision as displayed).
- Scheduled end: 2026-12-04 14:15 JST; automatic extension enabled, so this is not a guaranteed final end time.
- Final owner-selected condition: `やや傷や汚れあり`. The agent originally chose `傷や汚れあり`; owner changed it, and the final selection was preserved.
- Seller-paid / free to buyer; おてがる配送宅急便; Hokkaido origin; dispatch in 3–7 days.
- 10 photos, Japanese first and English below. Both versions contain the aperture note.
- Live page also displayed early end allowed and returns not accepted.

Condition disclosures: professional maintenance approximately four years earlier; small dust and one faint peripheral fungus spot visible under strong light; owner observed no impact in actual shooting, without guaranteeing no optical effect. Finish peeling on the rear two barrel sections exposes shiny metal; surface is not sticky. Zoom/focus operate smoothly, and owner specifically added that aperture movement is smooth without sticking. TC reported pristine. UV protector, caps, cases, tripod collar and hood included.

Do not assert AF performance yet: owner reported normal-light AF works perfectly on K-5 II and almost always on K-1, but whether this included the 2x TC was never clarified. Public text omitted that AF claim.

## Approved photo order

Paths below are within `assets/photos/sigma-100-300-f4-pentax-kit/`:

| Order | File | Purpose |
| --- | --- | --- |
| 1 | item/PXL_20261201_041241817.jpg | Full kit, cover |
| 2 | item/PXL_20261201_042143171.jpg | Lens side / tripod collar |
| 3 | item/PXL_20261201_042154793.jpg | Peeling finish close-up |
| 4 | item/PXL_20261201_041514567.jpg | Front glass |
| 5 | item/PXL_20261201_041923476.jpg | Glass under strong light |
| 6 | item/PXL_20261201_042107291.jpg | Rear glass / mount |
| 7 | item/PXL_20261201_042323400.MACRO_FOCUS.jpg | TC exterior |
| 8 | item/PXL_20261201_042311487.jpg | TC glass / mount |
| 9 | upload/IMGP5383_oka.jpg | K-1 + Sigma alone; right-facing heron |
| 10 | upload/IMGP5356_oka.jpg | K-1 + Sigma + 2x TC; left-facing heron |

The heron images were originally referred to as 6285 and 6282 in an earlier conversation, but the supplied local files have the names above. Both local files identify K-1 in EXIF. TC configuration comes from the owner's report and matching bird direction, not EXIF proof. Exclude reference 6237: it was another lens (Pentax DA 55-300 on K-5 II).

The faint fungus could not be confidently identified from the photos alone; retain the owner's written disclosure.

## Browser and upload lessons from this session

- Chrome was available through the existing ChatGPT browser extension. Upload initially required the owner to enable `Allow access to file URLs` under the extension's Details at `chrome://extensions`. Owner enabled it, and upload succeeded. Do not change permissions silently. Re-discover browser/tab IDs in a new chat; cached IDs are not durable.
- Use supported browser tools and their current documentation. The connected browser API exposed a file chooser flow (`waitForEvent('filechooser')`, click upload control, `chooser.setFiles(absolutePaths)`).
- Observed Yahoo limit: 10 photos, rejecting files at or above 5 MB. Both heron originals were over the limit. Separate copies were resized to 2002 x 3000, saved at JPEG quality 94, and ended up approximately 2.26 MB and 1.81 MB. Originals were preserved.
- Uploading a list of files did not preserve the requested order: the form initially arranged them by filename. Thumbnail drag operations swapped slots; the final order was visually checked. Design the helper to explicitly verify order, or export numbered upload copies and still verify.
- Initial bulk upload used `#selectFileMultiple`. Once photos existed, clicking that hidden input did not open a chooser; the visible remaining-slot plus control worked.
- Observed form fields: `#fleaTitleForm`, `select[name="istatus"]`, `textarea[name="Description_plain_work"]` in HTML mode, `#auc_StartPrice_auction`, `#auc_shipping_who`, `#ClosingYMD`, `#ClosingTime`, and `#draft_save`. These are observations, not a stable contract.
- The description supported basic HTML. Use only public description content; exclude internal review notes. The HTML textarea was used to preserve Japanese and append English. The rich editor's immediate accessibility snapshot sometimes omitted the new English text, while the HTML source retained it; the final published page confirmed both languages.
- Category: 家電、AV、カメラ > カメラ、光学機器 > レンズ > 一眼カメラ用（オートフォーカス） > ペンタックス. Matching catalog item: SIGMA シグマ APO 100-300mm F4 EX IF ペンタックス用. A stale incorrect brand initially appeared; clearing/reselecting the product corrected it to シグマ. Verify dependent fields after selecting catalog products.
- Saving an existing same-title draft prompted `上書きする`. Saving then displayed `下書きを保存しました`. Saving a draft is separate from publication. The owner completed publication independently.

## Data cleanup to include in future implementation

The skeleton intentionally has no formal JSON schema yet. Metadata accumulated historical draft snapshots and separate `history` / `publication_history` arrays. Some `review_required` entries and draft fields still describe pre-publication tasks; `auction` and `status: active` describe the verified live state. Normalize current state versus historical snapshots without deleting history. The approval flags describe the absence of agent publication authorization, not a claim that the owner never published.

Local draft wording is not a byte-for-byte archive of the live HTML. Introduce a dedicated reviewed public description artifact (Japanese + English) and retain an exact final payload in future runs. Do not auto-render internal notes into listings.

## Suggested new chat prompt

Read `C:\GIT\yahoo_auctions\HANDOFF.md` and `AGENTS.md`. Build the reusable local Yahoo Auctions inventory/listing review dashboard and a practical, explicitly triggered Chrome form helper described there. All my upcoming photography listings will use this workflow. Start from the existing Sigma record, preserve the live auction and originals, keep everything local, and stop before any auction publication.
