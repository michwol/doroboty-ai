# Participant guide

## Start

Use the prepared baseline package and Node.js 24 with npm.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:3001. If Node or registry access is blocked by your organization, ask your instructor/IT rather than bypassing the policy.

## Try a complete flow

1. Choose Anna Kowalska and browse offers.
2. Save an offer, edit the profile and submit an approved application. Add an optional project card with a synthetic attachment after submission.
3. Choose Karolina Wiśniewska for BrightLabs and review its candidates.
4. Record review, invitation, conversation and the next decision.
5. Return to Anna and inspect the application history.

Karolina and Tomasz see their respective companies in the interface; this is role simulation. All data is local and synthetic. The demo provides sample CVs. Project cards can include a local synthetic PDF or PNG. AI proposals and scores simulate the scenario.

## Save, share and recover

Changes survive reload in this browser. Settings can export a JSON file, import a scenario or reset to fixtures. Import/reset asks before replacing state. If a save is incompatible, download the original before resetting. If the browser cannot write, you can still select a persona and export the last scenario. Resolve the storage error before making edits. Use one editing tab at a time.

A URL shares the interface, not your local changes. To transfer a scenario, share the exported file and import it in the other browser. Exports include all personas, applications and notes; never enter real personal data.

## Recover an exercise or roll back a release

1. Before switching versions, pause editing and use **Ustawienia → Eksportuj dane**. Keep the JSON locally. It contains every persona, recruiter note, project card and attachment.
2. Product Builder restores the previous static deployment in the hosting dashboard, or builds and serves the previous known-good commit from a separate checkout. Record both release IDs. Keep the same site address for access to browser saves.
3. Version 81682a8 reads its own older browser save. Changes made there stay in that version. Resume new work on the release that supports project cards.
4. Return to the card-capable release. To recover from a backup, try **Importuj dane** in a separate browser profile first, confirm replacement, and reload. Check the stage, note, card and downloaded sample attachment against the backup. Export the current scenario before replacing it in your working profile.
5. For help, message Product Builder on Circle or open a [GitHub issue](https://github.com/michwol/doroboty-ai/issues). Include the release, route, browser, steps and expected result. Omit private text, scenario JSON and attachments. Product Builder communicates recovery status through the same channel.

The new release first copies a valid older local save to its own key. Both releases keep independent copies on the same origin. A reset affects the current release. To remove both local copies, clear the site's browser data.

## Static build

Run npm run build. Serve dist/ through any static HTTP host. No provider account is needed for local development. Do not open index.html via file://; ES modules need HTTP. Hash links work without route rewrite configuration.

## Verification

Run ./scripts/verify or npm run check. Browser tests require provisioned Playwright Chromium; a missing test browser does not prevent npm run dev. Do not let an agent install system dependencies automatically.
