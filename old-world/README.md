# Yo's World website

The game lives in a Claude artifact, where Reece changes it by asking Claude.
This repository is the copy that runs on its own website, so it opens on the
iPhone Home Screen as a full-screen app with no Claude bar on top.

Live site: https://nio83.github.io/yos-world/

## Files

- `source/artifact.html`: an exact copy of the Claude artifact's page.
- `scripts/build.py`: makes `index.html` from it. It adds the Home Screen app
  pieces (icon, full screen, no browser bars) and rewords four lines of the
  guide. The game code is not changed.
- `index.html`: the page the website serves. Don't edit it by hand.
- `manifest.webmanifest`, `icons/`: the app name and icon.
- `scripts/make_icons.py`: redraws the icon.
- `assets/ferrari.glb`: the Ferrari 458 model used in the game.
- `vendor/`: the local Three.js loaders and Draco decoder for that model.

## Updating the website after a change in Claude

Ask Claude (in a Claude Code thread that has this repository):
"Put the latest Yo's World artifact on the website."

What Claude does:

1. Saves the artifact's page (https://claude.ai/artifact/3cRU7Hpy83yVDEJKtGrGKY,
   slug 15246349-0627-4f8f-94dc-3610fc0615c7) as a file with the artifacts
   `read_file` tool using `paths: ["index.html"]`, and copies that file over
   `source/artifact.html`. Don't retype it.
2. Runs `python3 scripts/build.py` and checks it printed no WARNING lines.
3. Commits and pushes to `main`. GitHub Pages republishes in a minute or two.

On the phone, close the Yo's World app fully (swipe it away) and reopen it to
get the new version.

## Saved progress

The game saves on the phone, per web address and per app. The website, the
Home Screen app and the Claude artifact each keep their own save, so progress
made in one does not show in the others.
