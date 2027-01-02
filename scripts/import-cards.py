"""Builds data/cards.json from the card spreadsheet and copies the thumbnails it uses.

usage: python -I scripts/import-cards.py <spreadsheet.xlsx> <thumbnail folder>
"""
import json
import re
import shutil
import sys
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

SHEET = 'Final Card Database'
ROOT = Path(__file__).resolve().parent.parent
CARDS = ROOT / 'data' / 'cards.json'
ERRATA = ROOT / 'docs' / 'errata.md'
# The server reads thumbnails from DATA_DIR, which is appdata when developing.
THUMBNAILS = ROOT / 'appdata' / 'thumbnails'
NS = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
REL = '{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id'
ELEMENTS = {'None', 'Fire', 'Water', 'Wind', 'Earth', 'Light', 'Dark', 'Life', 'Prismatic'}
KINDS = {'Support': 'support', 'Mage': 'attack', 'Warrior': 'attack', 'Ranger': 'attack', 'Monk': 'attack'}
SOURCES = {'Summoned': 'summoned', 'Drops': 'dropped'}


def read_rows(path):
    """The sheet's rows as {column letter: text}."""
    with zipfile.ZipFile(path) as z:
        strings = [''.join(t.text or '' for t in si.iter(NS + 't'))
                   for si in ET.fromstring(z.read('xl/sharedStrings.xml'))]
        targets = {r.get('Id'): r.get('Target') for r in ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))}
        sheet = next((s for s in ET.fromstring(z.read('xl/workbook.xml')).iter(NS + 'sheet') if s.get('name') == SHEET), None)
        if sheet is None:
            sys.exit(f'No "{SHEET}" tab in {path}')
        part = 'xl/' + targets[sheet.get(REL)].lstrip('/').removeprefix('xl/')
        for row in ET.fromstring(z.read(part)).iter(NS + 'row'):
            cells = {}
            for c in row.findall(NS + 'c'):
                v = c.find(NS + 'v')
                if c.get('t') == 'inlineStr':
                    text = ''.join(t.text or '' for t in c.iter(NS + 't'))
                elif v is None:
                    continue
                else:
                    text = strings[int(v.text)] if c.get('t') == 's' else v.text or ''
                cells[re.match('[A-Z]+', c.get('r')).group()] = text.strip()
            yield cells


def apply_errata(cards, errors):
    """Corrects the spreadsheet's known mistakes, from the table in docs/errata.md."""
    for line in ERRATA.read_text(encoding='utf-8').splitlines():
        if not re.match(r'\|\s*c\d+\s*\|', line):
            continue
        card_id, field, value = [cell.strip() for cell in line.split('|')[1:4]]
        if card_id not in cards:
            errors.append(f'errata: no card {card_id}')
        elif field == 'rarity' and value in ('1', '2', '3', '4', '5'):
            cards[card_id]['rarity'] = int(value)
        elif field == 'ability' and value:
            cards[card_id]['ability'] = value
        else:
            errors.append(f'errata: {card_id} has a bad field or value: {field!r} {value!r}')


def main(spreadsheet, thumbnail_dir):
    cards, errors = {}, []
    for row in read_rows(spreadsheet):
        card_id, ability, job = row.get('B', ''), row.get('N', ''), row.get('Q', '')
        # Materials aren't ability cards. Eggs and the like have no ability but can still be owned.
        if not re.fullmatch(r'c\d+', card_id) or job == 'Material':
            continue
        ability = ability or 'No ability'
        rarity = re.fullmatch(r'★([1-5])(\+?)', row.get('E', ''))
        element, source = row.get('P', ''), SOURCES.get(row.get('F', ''))
        image = f"{row.get('L', '')}_Thum_Atlas.png"
        problems = [message for bad, message in [
            (not row.get('A'), 'no name'),
            (not rarity, f"rarity {row.get('E')!r}"),
            (job not in KINDS, f'job {job!r}'),
            (element not in ELEMENTS, f'element {element!r}'),
            (not source, f"get {row.get('F')!r}"),
            (not re.fullmatch(r'Id_\d+', row.get('L', '')), f"image id {row.get('L')!r}"),
            (card_id in cards, 'duplicate id'),
        ] if bad]
        if not problems and not (Path(thumbnail_dir) / image).is_file():
            problems = [f'missing thumbnail {image}']
        if problems:
            errors.append(f"{card_id}: {', '.join(problems)}")
            continue
        cards[card_id] = {
            'id': card_id, 'name': row['A'], 'ability': ability, 'kind': KINDS[job], 'job': job, 'source': source,
            'element': element, 'rarity': int(rarity[1]), 'fast': rarity[2] == '+', 'image': image,
        }

    apply_errata(cards, errors)
    if CARDS.exists():
        # Saved cards point at these ids.
        gone = [c['id'] for c in json.loads(CARDS.read_text(encoding='utf-8')) if c['id'] not in cards]
        errors += [f'{i}: was in cards.json but is no longer in the spreadsheet' for i in gone]
    if errors or not cards:
        sys.exit('Nothing written:\n' + '\n'.join(errors[:40] or ['no cards found']) + f'\n({len(errors)} errors)')

    images = {c['image'] for c in cards.values()}
    THUMBNAILS.mkdir(parents=True, exist_ok=True)
    for image in images:
        shutil.copyfile(Path(thumbnail_dir) / image, THUMBNAILS / image)
    # One card per line keeps diffs readable.
    ordered = sorted(cards.values(), key=lambda c: (c['name'].lower(), c['rarity'], c['id']))
    lines = ',\n'.join(json.dumps(c, ensure_ascii=False) for c in ordered)
    CARDS.write_text(f'[\n{lines}\n]\n', encoding='utf-8', newline='\n')
    print(f'{len(cards)} cards, {len(images)} thumbnails')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(*sys.argv[1:])
