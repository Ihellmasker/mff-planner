# mff-planner

Personal tool for Mobius Final Fantasy (Blank Project): records ability card levels and fodder storage, and checks whether there is enough fodder to max a main card at its next rarity.

Status: first version built.

## Commands
`npm run server` (API, :3000), `npm run dev` (UI, :5173), `npm test`, `npm run build`, `docker compose up -d --build`.

## Layout
- `src/lib/solver.ts`: fusion search, 100% fusions only, levels fodder first when needed.
- `server/index.ts`: node:http API, SQLite (better-sqlite3 11, for Node 20), serves card art from `DATA_DIR/thumbnails`.
- `scripts/import-cards.py`: spreadsheet + thumbnails -> `data/cards.json` (committed) and `DATA_DIR/thumbnails` (not committed). Usage in README.
- `src/App.tsx`, `CardForm.tsx`, `FusionPanel.tsx`: UI. `src/components/ui/` is shadcn.

## Requirements
- Add cards by picking them from the card database; record role (main or fodder) and current skill level. No cards outside the database.
- Card art comes from the local thumbnail folder (no uploads).
- Select a main card and see whether stored fodder is enough to fuse it to the max ability level of the next rarity, both on Mobius Day and not.
- Single user, self-hosted on a homelab server, persistent storage.

## Stack
- TypeScript, React + Vite, Tailwind + shadcn/ui. Used mostly on PC, should also work on a phone.
- Small Node server serves the API and built frontend. One Docker container, one data volume, no login (LAN only).

## Data model
- Catalog: `data/cards.json`, from the spreadsheet's "Final Card Database" tab: id, name, ability, kind, job (class: Warrior, Ranger, Mage, Monk, Support; icons in `public/jobs/`), source, element, rarity, fast, image. Material excluded. Cards with no ability (14: eggs, Metal Slimes) get ability "No ability": main only, no level, no fusion check (`unfusable` in `src/lib/types.ts`). Job Support -> support, all others -> attack. Each rarity of a card is its own entry, so augmenting = editing and picking the higher one. Never drop an id: saved cards point at them.
- Fixes on load, not in the data (`fixCatalog` in `src/lib/search.ts`): `$(#player_name)` shows as WoL; a 3★ marked dropped whose 4★/5★ are summoned is summoned (user, 40 cards).
- `(Scroll)` cards (355; 3★ except the FFRK ones, 2★) are bought from a shop: shown as Shop. They fuse as dropped cards with a different name, even with each other (user, checked in game: 40% for Lv2 into Lv2), and start at ability Lv2.
- Spreadsheet mistakes go in `docs/errata.md`; the importer applies its table every run (user).
- Saved: `owned` table: catalog id, role, level. One row is one physical card; identical fodder is only stacked in the UI (`src/lib/group.ts`). Main cards are added one at a time.
- Elements: None, Fire, Water, Wind, Earth, Light, Dark, Life, Prismatic (in that order); icons in `public/elements/`. A few abilities come in several elements.
- My cards is grouped by ability: main cards, then fodder stacks under them. Each group is tinted by element (`ELEMENT_TINT` in `src/Element.tsx`); a first pass, to be reviewed by the user.

## Game rules
Source: wiki pages saved by the user, text in `docs/wiki/`. Rates as data: `data/fusion-rates.json`. Blank Project may differ; do not guess numbers.

- Fodder must have the same ability as the main card (user). Abilities belong to a class: "Meteor Strike" Warrior and Mage are different abilities (user), so fodder, groups and the list all go by ability + class.
- Max ability level by rarity 1-5 stars: attack 2/4/6/8/10, support 2/3/4/5/6. Card Augmentation raises rarity.
- `fusion-rates.json` holds normal-day chances in %: ability type -> "base<material" sources -> base ability level (upgrading to level+1) -> material ability level.
- Mobius Day multiplies chance by 1.2, Mog Amulet by 1.5 (both 1.8), capped at 100.
- Chances of several materials add up (inferred from the wiki's "easiest combinations", e.g. 2 x 50% = 100%).

- At most 5 fodder cards per fusion (user).
- Augmentation keeps the ability level: 3 star Lv6 becomes 4 star Lv6, 2 levels below the max of 8 (user).
- Fodder may be a different rarity from the main card (user). Wiki: for dropped<dropped, same-name rates need equal rarity; otherwise use `dropped<dropped-other` (different name/rarity).

### Fast Learner cards (★3+, ★4+, ★5+)
- Main only, never fodder; no fusion check (user). Stored and shown as maxed for their number (3+ = 6/6), with the + wherever rarity shows (user). Own "Fast learner" status.

## Card list
- Built for 150+ main cards: compact rows grouped by ability, fodder folded until opened.
- Second view, "Icons": a wall of tiles like in game, statuses as dots (colours in `src/tones.tsx`), fodder stacks optional. The choice of view is remembered in the browser.
- Search, element, rarity and status filters; sorts (ready first by default) in `src/lib/view.ts`; ties go by class (Warrior, Mage, Ranger, Monk, Support), then rarity (high first), then A–Z (user). Filters reset on reload.
- Badges are worked out in a Web Worker (`src/useStatuses.ts`), cached by what affects them.

## Main card status
- Badges in My cards (`src/lib/status.ts`): maxed, or ready for current / next rarity max, normally or only on Mobius Day. Amulets are ignored (user).
- Next rarity also tries maxing the current rarity before augmenting. Each card is checked alone, so mains sharing fodder can all show ready.

## Fusion screen
- One closable side panel (`src/SidePanel.tsx`, full screen on phones). Clicking any card opens it to edit (changes save at once, with step-by-step Undo until the panel is reopened); a main card also shows its fusion check below the form (user). Fodder, Fast Learners and no-ability cards don't.
- In the check, choose target rarity (current or higher) and fodder type (summoned/dropped/shop, used by the ideal tables).
- Shows the ideal main and fodder fusion tables (cheapest in Lv1 cards), then whether the owned fodder is enough.
- Separate toggles for Mobius Day and Mog Amulet.

### Unconfirmed
- Whether rarity changes the rates for summoned cards (the wiki does not say).
- Gaps: attack dropped<dropped 8->9 and 9->10 have "?" values in the wiki (kept as written) and no Lv.8 material value; support dropped<dropped stops at 3->4; "-other" tables stop at 5->6 (attack) and 4->5 (support).
