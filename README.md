# Yatzy for to

[Play Yatzy for to](https://kvarv.github.io/yatzy/). Share one screen, play on two devices on the same Wi-Fi, or challenge Pip. The game uses React, TypeScript and Vite. No accounts or game server are required.

Open the site online once and let it finish loading. Use your browser's install option or Add to Home Screen to play as an app. The production build caches the game, illustrations and font for offline use. Each action saves the current game in that browser, including held dice. Starting a new game replaces it.

Use the palette icon (**Tema**) during setup, pairing or play to switch between **Original** (the illustrated default), **Lys** (Catppuccin Latte) and **Mørk** (Catppuccin Mocha). Each browser remembers its own choice independently of the game, including offline.

When **Ny versjon tilgjengelig** appears, choose **Oppdater** to reload the saved game with the new version or **Senere** to keep playing. The app checks for updates when opened, when you return to it and every five minutes while visible. If an older version has no update notice, close all Yatzy tabs and the installed app, then reopen it online.

## Two devices

1. Open the game on both devices. Choose **To enheter** (use **Start på nytt** first if an existing game opens). Enter your own name on each device.
2. On the first device, choose **Lag spill**. On the other, choose **Bli med** and scan the invitation.
3. Use the first device to scan the reply. Alternatively, use **Vis tekstkode** and **Lim inn kode** for each step. Share these temporary connection details only with the other player.

The devices exchange codes directly. Camera access starts only when you choose to scan. The app reads images locally. It uses a WebRTC data channel without a signaling service, STUN or TURN. Both devices must be able to reach each other. Guest Wi-Fi, client isolation or blocked local address discovery can prevent a connection.

The host rolls, validates moves and saves this match separately from local games. Keep both screens open. If disconnected, the host chooses **Ny invitasjon** or **To enheter → Fortsett spill** and the other player joins again. After a reload, the guest needs a new code. The host can also share the final result again. Updating the app during a match requires pairing again.

## Rules

Choose **To spillere** for two people or **Mot datamaskinen** to play against Pip. Enter your name or use the default. Tap **Start spill** to roll the first five dice. The mode and names stay in this browser with the game. An existing game resumes directly. Use **Start på nytt** or **Spill igjen** to change modes or names.

Each turn starts with five dice already rolled. Pick an unused cell in your own column immediately, or tap dice on the right to hold or release them. Tap **Kast igjen** to reroll the loose dice up to twice. Confirm a zero to cross out a category. Pass the device to the other player after you score, or watch Pip take its turn.

You go first against Pip. The computer uses the same dice and rules as you. It compares scoring now with every possible hold, using fair dice probabilities through the remaining rolls. It estimates the future value of unused rows and the upper bonus. On its last turn it prioritizes a win over extra points. Pip runs offline and cannot see future rolls.

- Upper: ones through sixes. **Sum (63)** shows the upper subtotal. The lighter **Bonus** number compares recorded rows with three dice of each face. Four sixes give +6, then two fives bring it to +1. A recorded zero counts against the target. Blank rows and previews do not count. This difference is not part of the total. At 63 or more, it immediately changes to the 50-point bonus.
- Lower: highest pair, two pairs, three of a kind, four of a kind, small straight (15), large straight (20), full house, chance, Yatzy (50).
- Three and four of a kind score only the matching dice.
- Two pairs requires two distinct faces with at least two dice each. A full house needs a triple and a different pair and scores all five dice. For example, 6–6–6–5–5 scores 22 in **2 par** or 28 in **Hus**.

The highest total wins after both players fill all 15 categories. Equal totals are a draw.

## Run locally

```bash
npm ci
npm run dev
```

The dev server uses the GitHub Pages base path, so open the URL Vite prints (usually `http://localhost:5173/yatzy/`).

```bash
npm run lint
npm test
npm run build
npm run preview
```

## GitHub Pages

`main` contains the source. A push to `main` does not publish the game.

1. Run `npm ci`, `npm run lint`, `npm test` and `npm run build` on `main`. Vite builds for `/yatzy/`.
2. Run `npm run preview` and check offline play at `http://localhost:4173/yatzy/`.
3. In a separate checkout of `gh-pages`, replace the previous site files with the **contents** of `dist`, including `.nojekyll`. Keep `index.html` at the branch root.
4. Commit and push `gh-pages`. In **Settings → Pages**, select **Deploy from a branch**, `gh-pages`, and `/ (root)`.
5. Check the Pages deployment and reload the published game offline after the first online load.
