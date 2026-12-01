# Listing conversation handoff template — proposed mobile workflow

This template describes a future mobile import format, not a payload accepted by the current desktop API. The companion will replace placeholders with facts from the selected item. Paste the generated brief into a normal ChatGPT conversation; attach photographs if desired.

---

Help me prepare a Yahoo Auctions Japan listing for my used photography equipment.

Draft identity (return unchanged):
- draft_id: `<generated item ID>`
- draft_revision: `<generated revision number>`

Owner-supplied facts:
`<item names, exact models and mount, condition, known defects, maintenance, operation, included accessories and provenance of claims>`

Chosen settings, if known:
`<condition choice, opening price in JPY, shipping payer/method/origin/dispatch, intended closing date and hour; leave unknowns null>`

Available local photos:
`<stable photo IDs, the owner's labels, known sample configurations and exclusions; no device IDs, absolute phone paths or photo bytes>`

Please discuss missing information with me before producing the final reply. Do not infer maintenance, included accessories, performance, or shipping terms from silence. Photograph-based observations are not proof of operation or an absence of optical defects. Distinguish my reports from verified observations. An observation of no shooting impact must never become a guarantee of no optical impact. Ask about relevant camera/teleconverter configurations before asserting autofocus performance.

Prepare a natural Japanese description and a matching English translation below it. Disclose all known defects consistently. Keep internal questions out of public descriptions; put unresolved claims in `review_required`. Suggest a photo order using only supplied IDs, up to ten photos. Do not invent IDs or change the draft identity.

When I say **Return JSON**, return one JSON object in a single code block, without JavaScript, executable instructions or embedded HTML. Use null for unknown settings. A listing plan never authorizes publication.

Proposed reply shape:

```json
{
  "schema_version": 1,
  "draft_id": "<unchanged item ID>",
  "draft_revision": 1,
  "listing": {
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
    "photo_ids": [],
    "review_required": []
  }
}
```

Use the actual supplied draft revision instead of the example `1`. Valid shipping payer values are `seller`, `buyer`, or null. Prices are positive whole JPY amounts or null. Dates/times are intended JST settings, not proof of platform persistence. The companion app will validate this reply and require my separate review before filling any form.
