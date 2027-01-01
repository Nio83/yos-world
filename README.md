# Yo's World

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
| `js/fun.js` | Puppy, brick car, fishing, and the Talk Show and street safety quests |
| `js/build.js` | Free building with bricks, butterflies and fireflies |
| `js/explore.js` | Pip, who needs rescuing |
| `js/friends.js` | Friends who ask for help around the island, and quiet breathing on any seat |
| `js/space.js` | Star Hop, the space mini game: twelve planets, seven kinds of flights |
| `js/ski.js` | Peak Ski, the downhill ski run from the top of Signal Peak |
| `js/portals.js` | The glowing portals that fill the arches (cave, dino valley, speedway, Peak Ski, Star Hop). Walking in takes him there |
| `js/rooms.js` | The rooms of Yo's house: kitchen (fridge, stove, `FOODS`, `MEALS`), bathroom, bedroom, work room (picture maker), electrical room (light switches, wire board) |
| `js/carvana.js` | The Carvana car tower on the side of his house: the coin machine, the lift, the delivery room, and getting any of his cars (or a new one) from it |
| `js/energy.js` | Yo's energy (`ENERGY`), the snack in his pocket (`POCKET`), eating, and walking slower when he is tired |
| `js/stores.js` | The Big Big Grocery and Walmart: carts, shelves, the shopping list, checkout with Yo Bucks, toys sold only there, and watches |
| `js/race.js` | Yo Speedway: four race tracks for his own cars, with friends to race, best laps and free driving |
| `js/cave.js` | The cave at the foot of Signal Peak, with chests, crystals and secrets |
| `js/treetop.js` | The Treetop Village in Brick Woods: giant tree, bridges, zip lines and stashes |
| `js/dinos.js` | Hidden Dino Valley: the stone arch, friendly dinosaurs, eggs, fossils, and Yo Bucks finds |
| `js/clouds.js` | The Cloud Kingdom, reached by the meadow hot-air balloon |
| `js/reef.js` | The coral reef under the beach: dive dock, shipwreck, clams and Yo Bucks |
| `js/workshop.js` | The secret toy and robot workshop: machines, a mini robot builder, and hidden parts |
| `js/jobs.js` | Jobs: the character in each world, the three jobs with three levels each, and the gift for doing all three |
| `js/jobs-cave.js`, `jobs-tree.js`, `jobs-dino.js`, `jobs-sky.js`, `jobs-reef.js`, `jobs-shop.js` | Each world's own jobs, such as the mine cart, hide and seek, raising a dino, tiptoeing past a storm, the dolphin ride and robot steps. `G.jobBot = true` plays a job by itself, for testing |
| `js/calc.js` | Yo the Human Calculator: the math mini game, the people who need help, how the level finds itself (`MATH`), and the Calculator Suit |
| `js/shop.js` | Yo Bucks, the Yo Shop, and the things only it sells |
| `js/tesla.js` | The Tesla Model 3 and Model Y, and their light show |
| `js/tesla-shape.js`, `cars/` | Their body shapes and painted details, made by `tools/cars/make.py` and `pack.py`. The `fit-*.json` files hold curves measured from photos of the real cars |
| `js/realcars.js` | Toyota Camry 2010, Toyota Prius, Kia Soul, Kia Rio and two Dodge Challengers: wheels, mirrors, insides, paint and shop entries. Their shapes (`cars/*.bin`) load when first needed. The curves and the painted details are in `tools/cars/shapes.py` and `details.py`; run `make.py NAME 11000` for each, then `pack.py`. `cars/*-shop.webp` are the shop pictures |
| `js/cybertruck.js` | The Cybertruck. Its corners were measured from photos too |
| `js/weather.js` | Rain, snow on the peak, rainbows, and My Album |
| `js/home.js` | Painting the house, and the quest pictures on its wall |
| `js/rings.js` | The three wind pads and their glide rings |
| `js/moves.js` | The dance floor and its dances |
| `js/details.js` | Catching bugs with the Zevo, and what every gift can do |
| `js/spots.js` | Small things to do around the island, and the animals |
| `js/hints.js` | Animal facts and hints: what Yo still has left to do, tips for each quest, and the green light that shows the way |
| `js/deep.js` | The world under the pond, and Dive School |
| `js/ferrari.js` | The Ferrari shape data |
| `js/story.js` | The people, the intro, the ending |
| `js/world.js` | The island, sky, water and plants |
| `js/models.js` | People, cars, TVs and the house |
| `js/player.js` | Touch controls and camera |
| `js/ui.js`, `css/style.css` | Buttons, cards and menus |
| `js/audio.js` | Sound, music and voice |
| `js/main.js` | Saving and the game loop |

## The narrator's voice

Every line is recorded ahead of time in `voice/`, one sentence at a time, with the "Heart" voice of [Kokoro](https://github.com/thewh1teagle/kokoro-onnx) (Apache 2.0). A sentence with no recording, such as a question a grown-up wrote in the Lesson maker, is read by the phone's own voice.

After changing or adding a line:

1. `node tools/voice/collect.js` writes the list of sentences (`voice/script.json`). Sentences with a changing word in them are listed in `tools/voice/lines.js`.
2. `python tools/voice/record.py MODEL VOICES CLIPS` records the new ones and packs them.
3. `python tools/voice/check.py WHISPER` listens to the clips and lists any that sound wrong.

`python tools/voice/sounds.py MODEL VOICES` makes the noises in `sounds/`: the calculator heaving, and his computer voice.

Progress is saved in the browser under `yo-signal-v1`.

three.js 0.170 is MIT licensed and kept in `vendor/`. The red Ferrari is a lighter copy of the 458 Italia model by vicent091036 that ships with the three.js car example.
