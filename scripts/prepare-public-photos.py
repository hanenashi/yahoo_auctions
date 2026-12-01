"""Make JPEG publication copies without EXIF/XMP/IPTC/comments or pixel re-encoding.

Originals stay under assets/photos (gitignored). Only assets/public-photos is public.
Python 3 standard library; no image processing dependency is required.
"""
from pathlib import Path
import hashlib
import json

ROOT = Path(__file__).resolve().parent.parent


def strip_metadata(data):
    if data[:2] != b'\xff\xd8':
        raise ValueError('Expected JPEG SOI')
    output = bytearray(data[:2])
    position = 2
    while position < len(data):
        start = position
        if data[position] != 255:
            raise ValueError('Expected JPEG marker')
        while position < len(data) and data[position] == 255:
            position += 1
        if position >= len(data):
            raise ValueError('Truncated marker')
        marker = data[position]
        position += 1
        if marker == 0xD9:
            output.extend(b'\xff\xd9')
            return bytes(output)  # Discard any trailing non-image data.
        if marker == 0x01 or 0xD0 <= marker <= 0xD7:
            output.extend(data[start:position])
            continue
        length = int.from_bytes(data[position:position + 2], 'big')
        end = position + length
        if length < 2 or end > len(data):
            raise ValueError('Truncated JPEG segment')
        payload = data[position + 2:end]
        metadata = marker == 0xFE or 0xE0 <= marker <= 0xEF
        # Retain only standard JFIF and ICC color profiles from application segments.
        keep = not metadata or (marker == 0xE0 and payload.startswith(b'JFIF\0')) or (marker == 0xE2 and payload.startswith(b'ICC_PROFILE\0'))
        if keep:
            output.extend(data[start:end])
        position = end
        if marker == 0xDA:
            # Keep the compressed scan exactly, including byte stuffing and restart markers.
            scan_start = position
            while position < len(data):
                if data[position] != 255:
                    position += 1
                    continue
                next_position = position + 1
                while next_position < len(data) and data[next_position] == 255:
                    next_position += 1
                if next_position >= len(data):
                    raise ValueError('Truncated entropy scan')
                code = data[next_position]
                if code == 0 or 0xD0 <= code <= 0xD7:
                    position = next_position + 1
                    continue
                break
            output.extend(data[scan_start:position])
    raise ValueError('Missing JPEG EOI')


def main():
    source = ROOT / 'assets/photos'
    destination = ROOT / 'assets/public-photos'
    manifest = []
    for original in sorted(source.rglob('*')):
        if not original.is_file() or original.suffix.lower() not in {'.jpg', '.jpeg'}:
            continue
        relative = original.relative_to(source)
        data = strip_metadata(original.read_bytes())
        target = destination / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
        manifest.append({'file': relative.as_posix(), 'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest()})
    destination.mkdir(parents=True, exist_ok=True)
    (destination / 'manifest.json').write_text(json.dumps({'metadata_removed': ['EXIF', 'XMP', 'IPTC', 'JPEG comments', 'non-JFIF/non-ICC application segments', 'trailing data'], 'pixel_data_reencoded': False, 'files': manifest}, indent=2) + '\n', encoding='utf-8')
    print(json.dumps({'public_photos': len(manifest), 'bytes': sum(p['bytes'] for p in manifest)}))


if __name__ == '__main__':
    main()
