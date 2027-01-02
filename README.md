# mff-planner

Tracks Mobius Final Fantasy ability cards and checks whether your fodder can max a main card.

## Run on a server
    docker compose up -d --build
Open `http://<server>:3000`. There is no login: keep it on your LAN or VPN.
Your cards and the card art are in the `mff-data` volume. Copy the art in once, and after each import:

    docker compose cp appdata/thumbnails/. mff-planner:/data/thumbnails

## Update the card list
`data/cards.json` is built from the "Final Card Database" tab of the card spreadsheet:

    python -I scripts/import-cards.py <spreadsheet.xlsx> <thumbnail folder>

Known mistakes in the spreadsheet are corrected from [docs/errata.md](docs/errata.md).

This also copies the art it needs to `appdata/thumbnails` (not committed). Restart or rebuild afterwards.

## Develop (Node 20+)
    npm install
    npm run server   # API on :3000, data in ./appdata
    npm run dev      # UI on :5173
    npm test
