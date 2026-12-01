# Public repository and private local data

The owner explicitly authorized publication of this project's code, listing records and auction photographs on December 1, 2026. Publishing the source does not deploy the API, expose a desktop service, publish another auction, or authorize future automatic uploads.

## Published

- Source, tests, documentation and the Android workflow proposal.
- Owner-approved Sigma auction information, bilingual drafts, historical metadata, photo selections and the separately identified unpublished workflow-test record.
- Separate JPEG copies under `assets/public-photos/`, with EXIF, XMP, IPTC, JPEG comments, non-JFIF/non-ICC application segments and trailing data removed. This removes metadata such as GPS, device serials and author fields without re-encoding the pixels. Standard JFIF and ICC color profiles are retained.
- A manifest of public-copy paths, sizes and SHA-256 hashes.

## Kept local and ignored

- `.local/`: API pairing token, temporary preparation/audit scripts and private audit evidence.
- `.env*` except explicitly sanitized examples; credentials, keys, certificates, cookie/session files, browser captures and machine-specific configuration.
- `listings/**/photo-import.json`: raw import provenance that may contain device identifiers and private source paths.
- `assets/photos/`: untouched originals and working upload copies. Public copies live in a separate directory so originals never need to be modified to publish safely.
- Private infrastructure notes, network configuration, addresses and host identifiers. Other local repositories are not copied into this project.
- Android signing material, `local.properties`, local SDK state and generated APK/AAB files.

Gitignore rules do not remove a secret that has already been committed. Inspect the actual staged diff and paths before each push, including generated files. Never force-add ignored credentials or import provenance. New auction photos need their own visual/privacy review; stripping metadata does not remove private information visible inside an image.

## Photo commands

```powershell
# Prepare separate publication copies from local originals; Python 3, no third-party packages.
python scripts/prepare-public-photos.py

# After cloning, restore sanitized sample copies to expected local paths without overwriting files.
npm run photos:restore
```

Local provenance hashes apply to the untouched originals. Public metadata-stripped copies have different file hashes; their manifest records the new hashes. Camera/sample configuration recorded in listing metadata remains owner-reported or previously verified evidence, not something established by the stripped copies' EXIF.

The public-copy preparation script does not publish anything. Run the privacy review, stage only intended paths, inspect the staged contents and then push only when authorized.
