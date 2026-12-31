# mff-planner

Personal tool for Mobius Final Fantasy (Blank Project): records ability card levels and fodder storage, and checks whether there is enough fodder to max a main card at its next rarity.

Status: first version built.

## Commands
`npm run server` (API, :3000), `npm run dev` (UI, :5173), `npm test`, `npm run build`, `docker compose up -d --build`.

## Layout
- `src/lib/solver.ts`: fusion search, 100% fusions only, levels fodder first when needed.
- `server/index.ts`: node:http API, SQLite (better-sqlite3 11, for Node 20), images in `DATA_DIR/images`. Images are uploaded only: Fandom blocks downloading by URL.
- `src/App.tsx`, `CardForm.tsx`, `FusionPanel.tsx`: UI. `src/components/ui/` is shadcn.

## Requirements
- Add cards manually: card, current rarity, current skill level, role (main or fodder), image.
- Images are uploaded and stored locally by the app.
- Select a main card and see whether stored fodder is enough to fuse it to the max ability level of the next rarity, both on Mobius Day and not.
- Single user, self-hosted on a homelab server, persistent storage.

## Stack
- TypeScript, React + Vite, Tailwind + shadcn/ui. Used mostly on PC, should also work on a phone.
- Small Node server serves the API and built frontend. One Docker container, one data volume, no login (LAN only).

## Data model
- Element is required, one of None (default), Fire, Water, Wind, Earth, Light, Dark, Life, Prismatic (in that order); icons in `public/elements/`.
One `card` table: name, ability, kind (attack/support), source (summoned/dropped), element, rarity, level, role (main/fodder), image file. One row is one physical card; identical fodder is only stacked in the UI (`src/lib/group.ts`). Main cards are added one at a time. Cards with the same name and ability share an image.
- My cards is grouped by ability: main cards, then fodder stacks under them. Each group is tinted by element (`ELEMENT_TINT` in `src/Element.tsx`); a first pass, to be reviewed by the user.

## Game rules
Source: wiki pages saved by the user, text in `docs/wiki/`. Rates as data: `data/fusion-rates.json`. Blank Project may differ; do not guess numbers.

- Fodder must have the same ability as the main card (user).
- Max ability level by rarity 1-5 stars: attack 2/4/6/8/10, support 2/3/4/5/6. Card Augmentation raises rarity.
- `fusion-rates.json` holds normal-day chances in %: ability type -> "base<material" sources -> base ability level (upgrading to level+1) -> material ability level.
- Mobius Day multiplies chance by 1.2, Mog Amulet by 1.5 (both 1.8), capped at 100.
- Chances of several materials add up (inferred from the wiki's "easiest combinations", e.g. 2 x 50% = 100%).

- At most 5 fodder cards per fusion (user).
- Augmentation keeps the ability level: 3 star Lv6 becomes 4 star Lv6, 2 levels below the max of 8 (user).
- Fodder may be a different rarity from the main card (user). Wiki: for dropped<dropped, same-name rates need equal rarity; otherwise use `dropped<dropped-other` (different name/rarity).

## Card list
- Built for 150+ main cards: compact rows grouped by ability, fodder folded until opened.
- Second view, "Icons": a wall of tiles like in game, statuses as dots (colours in `src/tones.tsx`), fodder stacks optional. The choice of view is remembered in the browser.
- Search, element, rarity and status filters; sorts (ready first by default) in `src/lib/view.ts`. Filters reset on reload.
- Badges are worked out in a Web Worker (`src/useStatuses.ts`), cached by what affects them.

## Main card status
- Badges in My cards (`src/lib/status.ts`): maxed, or ready for current / next rarity max, normally or only on Mobius Day. Amulets are ignored (user).
- Next rarity also tries maxing the current rarity before augmenting. Each card is checked alone, so mains sharing fodder can all show ready.

## Fusion screen
- A closable side panel (full screen on phones). Add, edit and copy use the same panel (`src/SidePanel.tsx`); only one is open at a time.
- Set up by selecting a main card in My cards; then choose target rarity (current or higher) and fodder type (summoned/dropped, used by the ideal tables).
- Shows the ideal main and fodder fusion tables (cheapest in Lv1 cards), then whether the owned fodder is enough.
- Separate toggles for Mobius Day and Mog Amulet.

### Unconfirmed
- Whether rarity changes the rates for summoned cards (the wiki does not say).
- Gaps: attack dropped<dropped 8->9 and 9->10 have "?" values in the wiki (kept as written) and no Lv.8 material value; support dropped<dropped stops at 3->4; "-other" tables stop at 5->6 (attack) and 4->5 (support).
