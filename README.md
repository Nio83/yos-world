# Yo Signal

A blocky open world game for phones. Yo falls through his TV onto Home Isle, where the Big Screen has lost its signal and the colors are fading. He helps the people of the island, earns gifts for his own world, and brings the signal back.

- Play: open `index.html` from any web host. There is no build step.
- The old game is kept, complete, in [`old-world/`](old-world/).

## Changing the lessons

Everything Yo is asked lives in `js/lessons.js`: routines, rescues, feelings, shop sentences, and what each level asks for. Grown-ups can also add their own steps and questions inside the game: Menu, Grown-ups, Lesson maker.

## Files

| File | What it holds |
| --- | --- |
| `js/lessons.js` | Quests and lesson content |
| `js/quests.js` | How quests play, and how difficulty adjusts |
| `js/gifts.js` | The gifts and how they are placed |
| `js/story.js` | The people, the intro, the ending |
| `js/world.js` | The island, sky, water and plants |
| `js/models.js` | People, cars, TVs and the house |
| `js/player.js` | Touch controls and camera |
| `js/ui.js`, `css/style.css` | Buttons, cards and menus |
| `js/audio.js` | Sound, music and voice |
| `js/main.js` | Saving and the game loop |

Progress is saved in the browser under `yo-signal-v1`.

three.js is MIT licensed and loads from jsDelivr. Credits for the old game's car model are in `old-world/`.
