# Proposed Android companion and ChatGPT workflow

Status: Android design proposal, December 1, 2026. No Android application, APK or mobile form adapter has been implemented. Desktop extension 0.4.0 implements a reusable ChatGPT prompt and portable JSON import that creates a new listing automatically, without draft/revision/photo IDs. Review/fill text first and upload photos manually afterward. The desktop also provides Japanese conversation, protected owner facts and repair-request prompts; reuse these before designing the mobile interface. The strict existing-record exchange remains advanced. Reuse this simpler contract for a future phone app; see [the import contract](chatgpt-import.md). Shared data-only JavaScript helpers are in `extension/lib/`; no OpenAI API integration is required.

## Intended experience

An owner uses an Android phone to photograph equipment, discuss it in the normal ChatGPT app, and bring a copyable JSON listing plan back into the companion app. The companion validates and previews that plan, assists with the Yahoo listing form, and stops at an unpublished draft. This workflow is intended to work with the free ChatGPT tier without requiring an OpenAI API key.

1. Create an item in the companion app and select local photographs in order.
2. Enter known owner-supplied facts, defects, accessories and settings. Unknown values stay null.
3. Tap **Copy ChatGPT brief**. Generate a complete handoff from the item, a stable photo-ID manifest, the output schema and disclosure rules. Include a draft ID and revision so replies cannot attach to the wrong item.
4. Open normal ChatGPT, paste the brief, and attach selected photos when useful. The owner discusses questions and approves wording there. The app does not silently read chats, automate the ChatGPT account, or depend on cross-chat memory.
5. Ask ChatGPT to return one compact JSON object, then paste it into the companion or select its UTF-8 `.json` file. Aim below 16 KiB in both UTF-8 and UTF-16 for copying; app/keyboard limits may be lower. Keep photos out of JSON. Never rely on a universal Android clipboard maximum or omit defects to fit it.
6. Validate schema, draft ID/revision, photo IDs, price/settings and unresolved tasks. Display any errors; reject executable content and unsupported fields. Do not execute code or arbitrary HTML from the reply.
7. Review Japanese text, matching English, defects, ordered photo thumbnails, price and shipping/closing intentions. Missing facts or unresolved claims block filling. Save the reviewed local plan.
8. Open Yahoo inside the companion's browser, sign in, inspect a field-by-field change plan, and explicitly fill the supported fields. Upload selected photos and verify their order. Save an unpublished draft after review; publication is always a separate owner action.
9. Preserve local revisions and record platform outcomes only from explicit user actions or verification.

The [handoff template](templates/handoff-to-chatgpt.md) is a draft of the conversation contract. It is not an instruction file that ChatGPT automatically discovers. The generated brief must be pasted or attached in each relevant chat.

## Free ChatGPT and API boundary

ChatGPT Free supports image/file uploads with usage limits. The manual copy/paste exchange does not invoke the OpenAI API. Any later direct in-app model integration would need its own API access and billing; ChatGPT access is not an API authentication mechanism. Avoid hard-coding model names or free-tier quotas in the app because they change. Sources: [Free Tier FAQ](https://help.openai.com/en/articles/9275245-chatgpt-free-tier-faq), [ChatGPT/API billing](https://help.openai.com/en/articles/9039756-managing-billing-for-chatgpt-and-the-api-platform).

For an initial version, copying the complete brief and manually pasting the reply is sufficient. Android share-sheet integration can be added after testing the installed ChatGPT app's behavior; do not assume a supported programmatic conversation or reply API.

## Android implementation direction

The proposed first prototype is a small native Android shell with local storage, native photo selection and an embedded WebView for the Yahoo form. Reuse the JavaScript plan validation/rendering concepts and port the form adapter only after inspecting the actual mobile page. Standard Chrome for Android does not run the current desktop extension. Sources: [Chromium extension support](https://groups.google.com/a/chromium.org/g/chromium-extensions/c/tCUm3kceybk), [Android WebView](https://developer.android.com/reference/android/webkit/WebView), [WebView file selection](https://developer.android.com/reference/android/webkit/WebChromeClient).

The WebView can run an app-controlled, explicitly invoked form-fill script. It cannot use that mechanism to control a separate Chrome tab or the native Yahoo app. A plain web/PWA wrapper cannot freely fill another website's cross-origin form. Keep ChatGPT as a separate normal app for the conversational step.

Use native controls for import/review/fill actions. Do not expose a broad `addJavascriptInterface` bridge to Yahoo or arbitrary websites. Treat imported JSON and web content as untrusted input; permit navigation only to inspected listing/authentication destinations and invoke only fixed application-owned scripts. Follow [Android's WebView guidance](https://developer.android.com/develop/ui/views/layout/webapps/webview).

The app should work independently of a desktop: local item storage, local photos, no public server and no LAN bridge required. A phone's loopback address refers to the phone, not the existing desktop API. The desktop importer resolves revision-scoped photo IDs into repository paths; Android needs its own storage adapter resolving selected phone files. A phone's arbitrary paths/IDs are not accepted by the desktop importer. Keep photo bytes out of JSON and support file/content-URI transfer alongside paste.

## First feasibility milestone

Before building the polished import/editor flow, verify on the target phone:

- Yahoo sign-in, redirects and any passkey/2FA flow work in the proposed app browser.
- The listing page exposes fields that an explicit script can fill and verify.
- Native photo selection/upload works, preserves originals and allows order verification.
- A distinctly named test draft can be saved and reopened with its descriptions, photos and other supported settings intact.
- Nothing publishes automatically; the existing auction remains untouched.

Yahoo authentication and embedded-browser compatibility have not been tested on Android. If they do not work, revisit the browser integration instead of promising unattended filling or weakening login protections. A desktop-assisted variant using the existing extension remains an alternative, but it requires the desktop and explicit secure transport design.

## Existing desktop lessons to carry forward

- The desktop extension currently fills and verifies four fields only: title, HTML description, condition and opening price. Full shipping/category/photo/draft-save automation is future work.
- Normalize Windows/Unix line endings before rendering HTML. Escape supplied text.
- Compare preview values semantically; Chrome may reorder serialized object keys. Return actionable injected-script errors.
- Set category/catalog first and verify the dependent brand. Wait for all photo uploads to finish before navigation or saving.
- Number photo copies but still verify the visible final order.
- Yahoo normalizes saved HTML and may remove language attributes. Compare retained wording after reopening.
- Yahoo warns that closing date/time are not saved in drafts. Require fresh selection and review before publication.

## Shared import contract

Use a versioned envelope containing `draft_id`, `draft_revision`, a listing plan and ordered `photo_ids`. A mobile adapter resolves those IDs into local files and maps the reviewed settings to the inspected page. AI-proposed photo order and facts remain subject to human review. Nulls and unresolved review tasks are first-class states, not permission to guess.

Keep the envelope separate from Yahoo selectors and the internal saved-plan schema. Desktop rejection tests and disposable form fixtures now cover the shared runtime validators. Reuse them on Android and add device tests for clipboard, file sharing and mobile storage. Never let a copied JSON object authorize publication, change login credentials or request arbitrary browser actions.
