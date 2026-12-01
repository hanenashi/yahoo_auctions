# Local API contract (version 1)

Base: `http://127.0.0.1:17389`. All data routes require `Authorization: Bearer <pairing-token>`. JSON writes require `Content-Type: application/json`. The server binds only to IPv4 loopback, requires an exact Host header, rejects web-page origins, allows Chrome extension origins with token authentication, and limits JSON bodies to 256 KB. CORS preflights expose no data. Requests without an Origin are accepted for local CLI clients with the token.

| Method | Path | Behavior |
| --- | --- | --- |
| GET | `/api/listings` | Local IDs, statuses and reference titles |
| POST | `/api/imports` | Accept `{ "text": "<ChatGPT reply>" }`, validate portable content first, then create/save a fresh unreviewed local listing with an internal generated ID; return `{ record, warnings }` |
| POST | `/api/listings` | Create an empty local draft with `{ "id": "camera-kit" }` |
| GET | `/api/listings/<id>` | Metadata, historical photo selection, current plan, revision, hash, blockers, reviewed flag, exact public payload |
| PUT | `/api/listings/<id>/plan` | Save `{ "version": 0, "plan": { ... }, "reviewed": false }` as the next immutable revision |
| POST | `/api/listings/<id>/import-preview` | Validate `{ "text": "<complete ChatGPT JSON reply>" }` against the saved draft; return changes, mapped plan and blockers without saving |
| GET | `/api/listings/<id>/photo?file=<encoded-repository-path>` | Return a selected saved-plan photo, below 5,000,000 bytes |

Response errors use `{ "error": "message" }`: 400 invalid input, 401 missing/wrong token, 403 origin/Host rejection, 404 missing resource, 409 existing ID/read-only reference/stale revision, 413 oversized request, 415 wrong content type. Revision saves publish a complete file atomically using exclusive hard-link creation; conflicting requests cannot overwrite one another. Temporary `.tmp` files from an interrupted write are ignored. This implementation expects a local filesystem supporting hard links, such as NTFS.

## Plan example

### Owner-confirmed facts (extension 0.4.0)

`POST /api/imports` also accepts optional `confirmed_facts`, `accepted_changes` and `facts_reviewed` alongside `text`. These are owner/UI inputs, never keys accepted inside AI reply JSON. `confirmed_facts` has exactly `item_name` (string/null), `condition_label` (valid Japanese condition/null), `opening_price_jpy` (positive integer/null), `accessories` and `defects` (arrays of nonempty strings/null). Null means unconfirmed; empty arrays mean confirmed none. Strings and array sizes are bounded by `extension/lib/owner-facts.js`.

The importer compares structured AI proposals with owner facts. Confirmed price/condition override proposals unless that particular conflict key appears once in `accepted_changes`. Only actual conflict keys are accepted. Other canonical facts are likewise retained unless their specific proposal is accepted; public prose is not rewritten or semantically certified. When any owner fact is supplied, `facts_reviewed: true` is mandatory before record creation, acknowledging a human comparison of both descriptions and effective values. Changing a proposed decision resets the UI acknowledgement.

Portable version-2 listing objects may now include optional `item_name`, `accessories` and `defects` proposals. These are stripped from the public-plan schema and handled as separate fact evidence. AI proposals never become canonical owner facts automatically. Records return `confirmed_facts` (null for old records without a snapshot); new revisions preserve it. An explicit PUT may supply an updated validated snapshot, and omitting it preserves the previous one. The popup's direct owner save updates previously protected price/condition to the owner's entered values.

The advanced bound import endpoint rejects records with any canonical owner facts, directing the owner through the top-panel comparison/new-listing flow rather than allowing a bypass. All publication/read-only, authentication and origin checks remain unchanged. Historical revisions are not rewritten.

### Public plan

```json
{
  "schema_version": 1,
  "title": "",
  "description_ja": "",
  "description_en": "",
  "condition_label": null,
  "opening_price_jpy": null,
  "shipping": {
    "payer": null,
    "method": null,
    "origin": null,
    "dispatch_days": null
  },
  "closing": { "date": null, "time": null },
  "photos": [],
  "review_required": []
}
```

`extension/lib/plan.js` defines and enforces the shared schema; `api/model.js` re-exports it for Node clients. All top-level fields are required and unknown top-level keys are rejected. Public text must be strings; title limit is 65 JavaScript UTF-16 code units, description limit 30,000 per language. A price is a positive safe integer in JPY or null. Condition must match one of the six Japanese options in the editor. Shipping payer is `seller`, `buyer` or null. Other shipping values are strings of up to 200 characters or null. Closing date is valid `YYYY-MM-DD` and time is `HH:mm`, interpreted as intended JST settings. These are reviewed manually against Yahoo's allowed dates and hour ranges.

Photo paths are unique, ordered, repository-relative JPG/JPEG/PNG paths under `assets/photos/<id>/`; traversal and resolved escapes from that listing photo directory are rejected. Files must exist and be below 5 MB to save a selected-photo plan. No resizing or original-file writes occur. Review tasks are nonempty strings.

Marking `reviewed: true` requires all public fields, shipping/closing choices and at least one photo, with no unresolved review tasks. It records review for filling only. It never authorizes publication. A new revision has its own review state, and browser edits clear the checkbox. Preview/fill rechecks revision and SHA-256 plan hash. Completeness checks do not prove the truth of claims or quality of translations.

Descriptions are escaped as plain text with normalized line endings, Japanese first and English below. Arbitrary supplied HTML is displayed literally. Only these dedicated fields feed the public payload; Markdown drafts, metadata notes and review tasks never render into it. Yahoo may normalize HTML tags and remove language attributes when saving; the retained platform description must be checked after reopening. Yahoo also warns that closing date/time are not saved in drafts, so those plan fields remain intentions requiring fresh manual selection.

Records whose status is not `draft`, or that carry an auction ID, are read-only through this API. Existing metadata is not migrated or rewritten; new records use inventory schema version 2, while the separate reusable plan has schema version 1. Historical events remain intact. There is no endpoint to change an auction, delete history, submit a form, query Yahoo, or record an unverified sale.
