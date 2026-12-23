// THE LESSONS. This is the file to change when Yo is working on something new.
// Pictures are emoji. Keep sentences short. You never need to touch the other files to change a lesson.
'use strict';

// Quests: what each one is called, what it practices, and who needs help.
const QUESTS = [
  { id: 'watch', region: 0, title: 'Zevo Night Watch', skill: 'Waiting', icon: '🪰', who: 'Penny', gift: 'zevo', call: 'Help! Help! Bugs are covering all my lights!', how: 'Wait for the green light. Then tap Catch.', thanks: 'My lights are back! You waited so well, Yo.', color: '#5b8cff' },
  { id: 'signal', region: 1, title: 'Follow the Signal', skill: 'Following directions', icon: '⭐', who: 'Marlo', gift: 'tv', call: 'Help! My screens are all mixed up! I need the right order!', how: 'Listen. Then tap the pads in the right order.', thanks: 'Every screen works! You are a great listener.', color: '#ffb020' },
  { id: 'truck', region: 2, title: 'Truck Start-Up', skill: 'Daily routines', icon: '🔋', who: 'Gus', gift: 'cybertruck', call: 'Oh no, oh no! The Cybertruck will not wake up!', how: 'Put the cards in order. Each one powers the truck.', thanks: 'She runs! And you know who should drive her? You.', color: '#ff7a59' },
  { id: 'rescue', region: 3, title: 'Rescue Squad', skill: 'Feelings and helping', icon: '🆘', who: 'Tilly', gift: 'garage', call: 'HELP! HEEELP! We are stuck! Somebody help us!', how: 'Find out how they feel. Then pick what will help.', thanks: 'You saved everybody! You are a real helper.', color: '#1fb873' },
  { id: 'shop', region: 4, title: 'Ask the Shopkeeper', skill: 'Asking for things', icon: '🛒', who: 'Olive', gift: 'ferrari', call: 'Brrr! My shop is snowed in, and nobody ever asks for anything!', how: 'Tap the words to build a sentence.', thanks: 'What lovely asking! I saved something special for you.', color: '#e8313a' },
  { id: 'copy', region: null, title: 'Brick Copy', skill: 'Looking closely', icon: '🧱', who: 'Finn', gift: 'castle', after: 2, call: 'My brick model fell down! Can you build it again?', how: 'Look at the model. Build the same one.', thanks: 'It matches! You have sharp eyes.', color: '#8b4dff' },
];

// Daily routines, in the right order. "odd" is a card that does not belong (used on the hardest level).
const ROUTINES = [
  { name: 'Get ready in the morning', steps: [['⏰', 'Wake up'], ['🚽', 'Use the bathroom'], ['👕', 'Get dressed'], ['🥣', 'Eat breakfast'], ['🪥', 'Brush teeth'], ['🎒', 'Get my backpack']], odd: ['🌙', 'Go to sleep'] },
  { name: 'Wash my hands', steps: [['🚰', 'Turn on the water'], ['💧', 'Get hands wet'], ['🧼', 'Rub with soap'], ['🫧', 'Rinse the bubbles'], ['🔧', 'Turn off the water'], ['🧻', 'Dry my hands']], odd: ['🧦', 'Put on socks'] },
  { name: 'Brush my teeth', steps: [['🪥', 'Get my toothbrush'], ['🧴', 'Put on toothpaste'], ['😬', 'Brush all my teeth'], ['💦', 'Spit'], ['🥤', 'Rinse my mouth'], ['✨', 'Put it all away']], odd: ['🍕', 'Eat pizza'] },
  { name: 'Get ready for bed', steps: [['🧸', 'Put toys away'], ['🛁', 'Take a bath'], ['👚', 'Put on pajamas'], ['🪥', 'Brush teeth'], ['📖', 'Read a book'], ['🌙', 'Lights off']], odd: ['🎒', 'Get my backpack'] },
  { name: 'Make a sandwich', steps: [['🧼', 'Wash my hands'], ['🍞', 'Get two pieces of bread'], ['🧀', 'Put on the cheese'], ['🥪', 'Close the sandwich'], ['😋', 'Eat it'], ['🍽️', 'Put my plate away']], odd: ['🚿', 'Take a shower'] },
  { name: 'Go for a drive', steps: [['🔑', 'Get the key'], ['🚪', 'Open the car door'], ['💺', 'Sit down'], ['🔒', 'Buckle my seat belt'], ['🚗', 'Drive'], ['🅿️', 'Park']], odd: ['🧁', 'Bake a cupcake'] },
  { name: 'Build with bricks', steps: [['📦', 'Open the box'], ['📋', 'Look at the picture'], ['🧱', 'Find the bricks'], ['🔨', 'Build it'], ['🎉', 'Show someone'], ['🧹', 'Clean up']], odd: ['🪥', 'Brush teeth'] },
  { name: 'Watch my TV', steps: [['🙋', 'Ask first'], ['🔌', 'Plug it in'], ['🔘', 'Turn it on'], ['📺', 'Pick a show'], ['🛋️', 'Sit and watch'], ['📴', 'Turn it off']], odd: ['🧦', 'Put on socks'] },
];

// People who need help. lv = first level it shows up. scene: tower, tree, box, sea, ground
const RESCUES = [
  { lv: 1, scene: 'tower', line: 'HELP! I am up too high!', say: 'Finn is stuck on a tall tower. He is shaking.', feel: 'scared', help: ['🪜', 'Bring a ladder'], not: [['🎈', 'Give him a balloon'], ['👋', 'Wave and leave'], ['😂', 'Laugh at him']] },
  { lv: 1, scene: 'ground', line: 'Waaah! My ice cream fell!', say: 'Tilly dropped her ice cream. She is crying.', feel: 'sad', help: ['🍦', 'Share a new one'], not: [['😂', 'Laugh at her'], ['🧦', 'Give her a sock'], ['🚪', 'Close the door']] },
  { lv: 1, scene: 'sea', line: 'HELP! The water is all around me!', say: 'Finn is stuck on a tiny island.', feel: 'scared', help: ['🌉', 'Build a bridge'], not: [['🍔', 'Eat a burger'], ['📺', 'Watch TV'], ['🙈', 'Look away']] },
  { lv: 1, scene: 'ground', line: 'Yay! I won the race!', say: 'Tilly won the race. She is jumping up and down.', feel: 'happy', help: ['🙌', 'Say "Great job!"'], not: [['😠', 'Get mad'], ['🏃', 'Run away'], ['🤐', 'Take her prize']] },
  { lv: 2, scene: 'box', line: 'Let me out! It is dark in here!', say: 'Finn is stuck inside a big box.', feel: 'scared', help: ['📦', 'Open the box'], not: [['🎵', 'Sing a song'], ['🎁', 'Put a bow on it'], ['😴', 'Take a nap']] },
  { lv: 2, scene: 'ground', line: 'Hey! He took my truck!', say: 'Someone grabbed Tilly\'s toy truck without asking.', feel: 'mad', help: ['🤝', 'Help her ask for it back'], not: [['👊', 'Hit him'], ['🚚', 'Take another toy'], ['😜', 'Make a silly face']] },
  { lv: 2, scene: 'tree', line: 'HELP! I climbed up and I can not get down!', say: 'Finn is way up in a tree.', feel: 'scared', help: ['🧑‍🚒', 'Get a grown-up to help'], not: [['🪓', 'Chop the tree'], ['🍎', 'Ask for an apple'], ['👋', 'Say bye']] },
  { lv: 2, scene: 'ground', line: 'Ooh! What is in the box?', say: 'A giant gift just popped up in front of Tilly.', feel: 'surprised', help: ['🎁', 'Open it together'], not: [['🗑️', 'Throw it away'], ['😠', 'Yell at it'], ['🏃', 'Run away with it']] },
  { lv: 3, scene: 'ground', line: 'My tummy hurts...', say: 'Finn ate ten cupcakes. He is holding his tummy.', feel: 'sick', help: ['🛏️', 'Help him rest'], not: [['🧁', 'Give him a cupcake'], ['🎢', 'Go on a fast ride'], ['📢', 'Shout loudly']] },
  { lv: 3, scene: 'ground', line: 'What if nobody comes to my party?', say: 'Tilly keeps looking at the door.', feel: 'worried', help: ['💬', 'Say "I will be there"'], not: [['🎂', 'Eat her cake'], ['🙄', 'Say "So what?"'], ['🚶', 'Walk away']] },
  { lv: 3, scene: 'tower', line: 'I built this ALL by myself!', say: 'Finn finished his giant tower. He is standing tall.', feel: 'proud', help: ['👏', 'Say "Wow, you did it!"'], not: [['💥', 'Knock it down'], ['🥱', 'Yawn'], ['😒', 'Say it is too small']] },
  { lv: 4, scene: 'ground', line: 'I do not want to talk right now.', say: 'Tilly lost the game. Her arms are crossed.', feel: 'mad', help: ['🕐', 'Give her some space'], not: [['🗣️', 'Keep asking her'], ['🏆', 'Show off the prize'], ['👉', 'Poke her']] },
  { lv: 4, scene: 'ground', line: 'Oh. You are all playing without me.', say: 'Finn is watching the others play. He looks down.', feel: 'sad', help: ['🙋', 'Ask him to play'], not: [['🙈', 'Pretend not to see'], ['⚽', 'Kick the ball away'], ['🤫', 'Tell him to be quiet']] },
  { lv: 4, scene: 'box', line: 'It is stuck! I tried and tried!', say: 'Tilly pulled the door ten times. It will not open.', feel: 'mad', help: ['💪', 'Offer to pull together'], not: [['🥇', 'Say "I am stronger"'], ['🚶', 'Walk away'], ['😂', 'Laugh']] },
  { lv: 5, scene: 'ground', line: 'Everyone will look at me...', say: 'Finn has to sing on a stage. His hands are shaking.', feel: 'worried', help: ['🌬️', 'Take slow breaths with him'], not: [['📣', 'Tell him to hurry'], ['🎤', 'Grab the microphone'], ['😂', 'Laugh at his hands']] },
  { lv: 5, scene: 'ground', line: 'It is fine. I am fine.', say: 'Tilly says she is fine. But there is a tear on her cheek.', feel: 'sad', help: ['💙', 'Ask "Do you want a hug?"'], not: [['👍', 'Say "Okay, bye"'], ['🎮', 'Play a game alone'], ['🤷', 'Say nothing']] },
];
const FEELINGS = { happy: ['😀', 'Happy'], sad: ['😢', 'Sad'], scared: ['😨', 'Scared'], mad: ['😠', 'Mad'], surprised: ['😮', 'Surprised'], sick: ['🤢', 'Sick'], worried: ['😟', 'Worried'], proud: ['😌', 'Proud'], calm: ['🙂', 'Calm'] };

// Things in the shop: [picture, one, many]
const SHOP = [['🧱', 'brick', 'bricks'], ['🚗', 'car', 'cars'], ['🎈', 'balloon', 'balloons'], ['🧢', 'hat', 'hats'], ['📺', 'TV', 'TVs'], ['🎁', 'box', 'boxes'], ['🪁', 'kite', 'kites'], ['🧸', 'bear', 'bears']];
const COLORS = [['red', '#e8313a'], ['blue', '#2f6bff'], ['yellow', '#ffc21f'], ['green', '#1fb873'], ['purple', '#8b4dff']];
const NUMBERS = ['zero', 'one', 'two', 'three', 'four'];

// Pads for Follow the Signal: [shape, color name, color]
const PADS = [['star', 'red', '#e8313a'], ['circle', 'blue', '#2f6bff'], ['square', 'yellow', '#ffc21f'], ['triangle', 'green', '#1fb873'], ['heart', 'purple', '#8b4dff'], ['diamond', 'orange', '#ff8a2a'], ['moon', 'white', '#f4f6ff'], ['cross', 'pink', '#ff7fb0']];

// How hard each level is.
const LEVELS = {
  watch: [3, 5, 8, 11, 15],                                    // seconds to wait
  signal: [{ n: 1, pads: 3 }, { n: 2, pads: 4 }, { n: 3, pads: 5 }, { n: 4, pads: 6 }, { n: 5, pads: 7 }],
  truck: [3, 4, 5, 6, 6],                                      // cards
  rescue: [2, 3, 3, 4, 4],                                     // choices
  shop: [1, 2, 3, 4, 5],                                       // sentence pattern, see quests.js
  copy: [[1, 3], [1, 4], [2, 2], [2, 3], [3, 3]],              // bricks wide, bricks tall
};
const PRAISE = ['Yes!', 'You got it!', 'Nice work!', 'That is right!', 'Great thinking!', 'Way to go, Yo!'];
const RETRY = ['Not that one. Try again.', 'Good try. Look again.', 'Almost! Try another one.'];
