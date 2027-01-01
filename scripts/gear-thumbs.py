#!/usr/bin/env python3
"""
The small square pictures of the real gear that travel inside the phone app.

public/gear holds the pictures themselves, 1200 by 900, on the website: one
model's page in Settings, and the story behind the card on a held pedal, fetch
them from there. The card itself and the list of models to choose from show a
picture eighty points across, and those have to be there at once and with no
internet, so each one is cut down to a square and bundled:

    mobile/assets/gear/<name>.jpg        240 by 240
    mobile/src/lib/gearThumbs.js         the list of them, for the bundler

An update sends a phone only the files it has not got, so they are downloaded
once, about two megabytes in all, and never again unless one changes.

HOW EACH IS CUT. The white around the picture goes first. Then a drawn pedal
is shown whole, and everything else is cut to the tallest square its middle
allows, which on a drawing of an amp head is the maker's name over the knobs.
Where that lands badly (the name at the left end, a rack unit two inches high,
an amp in the corner of a photograph) the square is set by hand below: its
middle and its side, in the numbers of a picture drawn 312 across.

THE LICENCES GO WITH THEM. A crop of a Creative Commons photograph is that
photograph, under the same licence, by the same person. Wherever one of these
is drawn, its credit is one tap away or said on the same screen
(components/GearPicture); public/gear/sources.csv is the record.

Run after a picture is added or changed, with Python 3 and Pillow:

    npm run gear:thumbs

test/limits.mjs fails on a picture with no small one, and on a small one that
is not made from the picture as it stands (the list keeps what it was cut
from).
"""
import hashlib
import json
import os
import sys

from PIL import Image, ImageChops

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'public', 'gear')
OUT = os.path.join(ROOT, 'mobile', 'assets', 'gear')
LIST = os.path.join(ROOT, 'mobile', 'src', 'lib', 'gearThumbs.js')
PHOTOS = os.path.join(ROOT, 'src', 'data', 'gear-photos.json')
SIDE = 240
QUALITY = 74
ACROSS = 312.0

# name: (middle across, middle down, side), on a picture 312 across.
BY_HAND = {
    '1959slp': (160, 90, 132),
    '1x12-deluxe-verb': (140, 95, 172),
    '1x12-g12t-100': (155, 122, 284),
    '1x15-portabass': (130, 112, 186),
    '1x8-5f1-tweed': (128, 152, 126),
    '2x10-heart-key': (118, 117, 206),
    '2x12-5153-stealth': (153, 114, 272),
    '2x12-65-bassguy': (122, 125, 111),
    '2x12-lead-80': (150, 114, 276),
    '4x12-5153': (178, 152, 100),
    '4x12-citrus': (156, 142, 155),
    '4x12-friedman-gb': (129, 114, 206),
    '4x12-friedman-v30': (136, 116, 210),
    '4x12-lerxst': (135, 115, 208),
    '4x12-rumble-ev12s': (140, 117, 216),
    '4x12-usa-mc90': (131, 117, 212),
    '5153': (150, 125, 172),
    '59-bassguy': (118, 115, 186),
    '5f1-tweed': (130, 152, 126),
    '5f8-tweed': (152, 139, 107),
    '65-bassguy': (118, 118, 178),
    '8x10-sv-bass': (156, 94, 154),
    'angle-severe': (91, 117, 152),
    'angry-chuck': (156, 99, 138),
    'band-commander': (110, 118, 152),
    'bb-pre': (160, 132, 117),
    'bender-fuzz': (146, 138, 172),
    'bogfish': (144, 117, 114),
    'brit-800': (156, 92, 153),
    'brit-jvm': (147, 91, 140),
    'brit-pre': (84, 117, 116),
    'brit-super': (172, 115, 156),
    'ca3': (88, 117, 116),
    'capt-hook': (110, 115, 168),
    'carol-ann-triptik': (102, 117, 170),
    'citrus-a30': (110, 117, 152),
    'citrus-rv50': (170, 126, 152),
    'citrus-terrier': (121, 117, 158),
    'compulsion-distortion': (171, 127, 110),
    'das-metall': (93, 117, 152),
    'deluxe-6g3': (150, 158, 122),
    'deluxe-verb': (140, 95, 172),
    'dirty-shirley': (95, 117, 152),
    'dizzy-v4': (106, 116, 160),
    'dweezil-s-bassguy': (118, 118, 178),
    'energyball': (206, 161, 110),
    'esoteric-acb': (86, 84, 76),
    'eternal-love': (160, 90, 92),
    'friedman-be': (95, 117, 152),
    'friedman-hbe': (93, 117, 154),
    'friedman-small-box': (98, 117, 160),
    'fryette-d60': (208, 117, 90),
    'gibtone-scout': (111, 115, 198),
    'hipower': (156, 116, 150),
    'jmpre-1': (101, 115, 136),
    'legend-100': (142, 130, 152),
    'master-fuzz': (230, 107, 130),
    'matchbox-chiefman': (132, 116, 200),
    'maxoff-808': (170, 114, 204),
    'od-250': (112, 93, 162),
    'plexi': (160, 86, 132),
    'porta-bass': (130, 112, 186),
    'pvh-6160-block': (156, 92, 154),
    'recto1': (150, 140, 142),
    'recto2': (150, 140, 142),
    'royal-bass-di': (152, 113, 172),
    'shred-distortion': (140, 133, 168),
    'solo-88': (84, 117, 116),
    'solo-99': (84, 117, 116),
    'super-verb': (110, 117, 136),
    'supremo-trem': (114, 115, 164),
    'sv-bass': (156, 81, 127),
    'tremolo-lux': (110, 129, 156),
    'usa-bass-400': (122, 117, 107),
    'usa-jp': (102, 117, 172),
    'usa-metro-blues': (119, 117, 210),
    'usa-mk-iic': (121, 116, 206),
    'usa-mk-v': (100, 117, 172),
    'usa-pre': (96, 117, 106),
    'vibrato-lux': (158, 140, 135),
}


def inside(im):
    """The part of the picture that is not the white around it."""
    white = Image.new('RGB', im.size, (255, 255, 255))
    far = ImageChops.difference(im, white).convert('L').point(lambda v: 255 if v > 24 else 0)
    return far.getbbox() or (0, 0, *im.size)


def square(name, im, drawn):
    w, h = im.size
    if name in BY_HAND:
        cx, cy, side = (v * w / ACROSS for v in BY_HAND[name])
        return cx, cy, side
    left, top, right, bottom = inside(im)
    wide, tall = right - left, bottom - top
    cx, cy = (left + right) / 2, (top + bottom) / 2
    # A pedal, or anything as tall as it is wide, drawn on white: the whole of it.
    if drawn and tall >= wide * 0.82:
        return cx, cy, max(wide, tall) * 1.04
    return cx, cy, min(wide, tall)


def cut(im, cx, cy, side):
    """The square, with white where it reaches past the picture's own edge."""
    x, y, s = round(cx - side / 2), round(cy - side / 2), round(side)
    out = Image.new('RGB', (s, s), (255, 255, 255))
    out.paste(im, (-x, -y))
    return out.resize((SIDE, SIDE), Image.LANCZOS)


def main():
    with open(PHOTOS, encoding='utf-8') as f:
        photos = json.load(f)
    unknown = sorted(set(BY_HAND) - set(photos))
    if unknown:
        sys.exit(f'set by hand and not in the list of pictures: {", ".join(unknown)}')
    os.makedirs(OUT, exist_ok=True)
    rows, total = [], 0
    for name in sorted(photos):
        path = os.path.join(SRC, photos[name]['file'])
        with open(path, 'rb') as f:
            mark = hashlib.sha256(f.read()).hexdigest()[:12]
        im = Image.open(path).convert('RGB')
        small = cut(im, *square(name, im, photos[name].get('illustration')))
        to = os.path.join(OUT, f'{name}.jpg')
        small.save(to, 'JPEG', quality=QUALITY, optimize=True, progressive=False)
        total += os.path.getsize(to)
        rows.append((name, mark))
    for old in sorted(os.listdir(OUT)):
        if old.endswith('.jpg') and old[:-4] not in photos:
            os.remove(os.path.join(OUT, old))
    with open(LIST, 'w', encoding='utf-8') as f:
        f.write('/* Made by scripts/gear-thumbs.py (npm run gear:thumbs). Do not edit by hand.\n')
        f.write(' * The small squares of the real gear, by the picture\'s own name (lib/gearPhotos\n')
        f.write(' * photoKey). Only a component asks for this file: it is the bundler that makes\n')
        f.write(' * pictures of these. The mark is the picture each was cut from. */\n')
        f.writelines(f"import g{i} from '../../assets/gear/{n}.jpg' // {m}\n" for i, (n, m) in enumerate(rows))
        f.write('\nexport const GEAR_THUMBS = {\n')
        f.write(',\n'.join(f"  '{n}': g{i}" for i, (n, m) in enumerate(rows)))
        f.write('\n}\n')
    print(f'mobile/assets/gear: {len(rows)} small pictures, {total / 1e6:.2f} MB')


if __name__ == '__main__':
    main()
