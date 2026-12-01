# Roadmap

## Implemented locally

- Japanese-first conversation and primary controls, owner-confirmed fact snapshots with per-change review, and Japanese repair requests with copy/file fallback. Prose consistency still requires human review. [日本語ガイド](user-guide.ja.md).

- Normal ChatGPT workflow: get a reusable prompt, discuss/photos in ChatGPT, paste portable JSON, check and create a new local listing automatically, review four fields and fill; upload photos manually on Yahoo. No draft/revision/photo IDs to manage. Older replies are accepted as new listings with their identity/photo mappings discarded.

- Authenticated loopback Node API with reusable public-plan validation.
- Published Sigma record preserved as a read-only reference; legacy facts and history unchanged.
- Chrome popup editor for bilingual public text, condition, provisional settings, ordered photo paths and unresolved review tasks.
- Complete immutable plan revisions with exact public payload snapshots and review state.
- Explicit form preview, four-field fill and post-fill verification; no publication capability.
- Numbered photo downloads, size/path checks, API tests and a disposable local browser fixture.
- Generated ChatGPT brief, compact versioned JSON replies, draft/revision/photo-ID validation, change preview and fresh human review. UTF-8/UTF-16 clipboard size guidance and `.md`/`.json` file alternatives.
- Clear the unsaved extension editor and retry JSON import; reload restores the saved plan. Separately preview and clear Yahoo's four supported fields with stale-form protection.

## Next increments

The [Android companion plan](android-workflow.md) describes a proposed phone-only workflow. The [ChatGPT import contract](chatgpt-import.md) is implemented on desktop. First prove Yahoo authentication, form filling, photo upload and unpublished draft save/reopen on the target Android device; then adapt the shared JSON validation/review flow to native storage and file sharing. No Android application is implemented yet.

1. Actual owner-loaded extension pairing, preview and fill have passed on a separate Sigma test draft. Continue checking Yahoo selectors afresh before using them for upcoming equipment.
2. Add visual photo thumbnails, reordering and separate upload-copy preparation; verify order after upload.
3. Extend field mapping to category, catalog, shipping and closing controls incrementally, after fixture coverage and a fresh inspection of the actual form. Keep a visible before/after plan.
4. Consider explicitly triggered photo upload and unpublished draft saving. Require independent verification of photo order and clear draft-save confirmation; never add automatic publication.
5. Add a separate desktop-sized local dashboard if useful as inventory grows.
6. Add manual auction/publication/outcome events with supplied URLs and verified settings. Preserve historical snapshots and distinguish local planning from platform state.

No scraping, polling, live sync, private Yahoo API or deployment is included. The owner authorized this public source repository and sanitized sample photos. Future listings require their own facts, reviews and price/shipping choices; publishing code is not permission to publish auctions or private runtime data.
