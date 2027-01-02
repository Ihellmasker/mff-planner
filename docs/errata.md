# Card data errata

Mistakes in the spreadsheet, confirmed by the user. `scripts/import-cards.py` reads the table below and applies it on every import, so they stay fixed even if the spreadsheet doesn't change.

To add one: a row with the card's id (see `data/cards.json`), the field (`rarity` or `ability`), the right value and a note. Then re-run the import.

| id | field | value | note |
|---|---|---|---|
| c2095 | rarity | 2 | $(#player_name) & Meia: FFRK(Scroll): FFRK scrolls are 2★ |
| c1187 | rarity | 2 | 4 Warriors of Light: FFRK(Scroll): FFRK scrolls are 2★ |
| c1189 | rarity | 2 | Aerith & Tifa: FFRK(Scroll): FFRK scrolls are 2★ |
| c1182 | rarity | 2 | Cecil: FFRK(Scroll): FFRK scrolls are 2★ |
| c2093 | rarity | 2 | Cloud & Zack: FFRK(Scroll): FFRK scrolls are 2★ |
| c2097 | rarity | 2 | Dr. Mog: FFRK(Scroll): FFRK scrolls are 2★ |
| c2096 | rarity | 2 | Edgar & Sabin: FFRK(Scroll): FFRK scrolls are 2★ |
| c1184 | rarity | 2 | Terra: FFRK(Scroll): FFRK scrolls are 2★ |
| c1186 | rarity | 2 | Tidus & Jecht: FFRK(Scroll): FFRK scrolls are 2★ |
| c1185 | rarity | 2 | Tyro: FFRK(Scroll): FFRK scrolls are 2★ |
| c1183 | rarity | 2 | Vaan: FFRK(Scroll): FFRK scrolls are 2★ |
| c1188 | rarity | 2 | Vanille & Fang: FFRK(Scroll): FFRK scrolls are 2★ |
| c2094 | rarity | 2 | Zidane & Garnet: FFRK(Scroll): FFRK scrolls are 2★ |
| c0383 | ability | Earthfang | Chocobo 2★: listed as Lesser Earthfang |

## Other fixes
Rules rather than single cards, applied when the app loads the list (`fixCatalog` in `src/lib/search.ts`):
- `$(#player_name)` shows as WoL.
- A 3★ marked dropped whose 4★/5★ are summoned is summoned.
- `(Scroll)` cards come from a shop and fuse as dropped cards with a different name.
