# mff-planner

Tracks Mobius Final Fantasy ability cards and checks whether your fodder can max a main card.

## Run on a server
    docker compose up -d --build
Open `http://<server>:3000`. There is no login: keep it on your LAN or VPN.
Cards and images are in the `mff-data` volume.

## Develop (Node 20+)
    npm install
    npm run server   # API on :3000, data in ./appdata
    npm run dev      # UI on :5173
    npm test
