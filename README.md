# BuildBox
Browser 3D freebuild sandbox + 1v1 box fights (peer-to-peer, no server). Unofficial fan project.

## Publish on GitHub Pages
1. Create a repo, add `index.html`, `game.js`, `README.md` at the repo root, push.
2. Repo **Settings → Pages → Deploy from branch → main / (root)**.
3. Open `https://<you>.github.io/<repo>/`.

## 1v1
One player clicks **Host 1v1 Box Fight** and sends the 5-letter code; the other types it and clicks **Join**.
Uses PeerJS (WebRTC). Strict NATs may fail without a TURN server.
