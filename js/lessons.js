// THE LESSONS. This is the file to change when Yo is working on something new.
// Pictures are emoji. Keep sentences short. You never need to touch the other files to change a lesson.
'use strict';

// Quests: what each one is called, what it practices, and who needs help.
const QUESTS = [
  { id: 'watch', region: 0, title: 'Zevo Night Watch', skill: 'Waiting', icon: '🪰', who: 'Penny', gift: 'zevo', call: 'Help! Help! Bugs are covering all my lights!', how: 'Wait for the green light. Then tap Catch.', thanks: 'My lights are back! You waited so well, Yo.', color: '#5b8cff' },
  { id: 'signal', region: 1, title: 'Follow the Signal', skill: 'Following directions', icon: '⭐', who: 'Marlo', gift: 'tv', call: 'Help! My signal lights are all mixed up! I need the right order!', how: 'Listen. Then tap the pads in the right order.', thanks: 'Every light works! You are a great listener.', color: '#ffb020' },
  { id: 'truck', region: 2, title: 'Truck Start-Up', skill: 'Daily routines', icon: '🔋', who: 'Gus', gift: 'cybertruck', call: 'Oh no, oh no! The Cybertruck will not wake up!', how: 'Put the cards in order. Each one powers the truck.', thanks: 'She runs! And you know who should drive her? You.', color: '#ff7a59' },
  { id: 'rescue', region: 3, title: 'Rescue Squad', skill: 'Feelings and helping', icon: '🆘', who: 'Tilly', gift: 'garage', call: 'HELP! HEEELP! We are stuck! Somebody help us!', how: 'Find out how they feel. Then pick what will help.', thanks: 'You saved everybody! You are a real helper.', color: '#1fb873' },
  { id: 'shop', region: 4, title: 'Ask the Shopkeeper', skill: 'Asking for things', icon: '🛒', who: 'Olive', gift: 'ferrari', call: 'Brrr! My shop is snowed in, and nobody ever asks for anything!', how: 'Tap the words to build a sentence.', thanks: 'What lovely asking! I saved something special for you.', color: '#e8313a' },
  { id: 'copy', region: null, title: 'Brick Copy', skill: 'Looking closely', icon: '🧱', who: 'Finn', gift: 'castle', after: 2, call: 'My brick model fell down! Can you build it again?', how: 'Look at the model. Build the same one.', thanks: 'It matches! You have sharp eyes.', color: '#8b4dff' },
  { id: 'talk', region: null, title: 'Talk Show', skill: 'Conversation', icon: '🎤', who: 'Penny', gift: 'puppy', after: 3, call: 'My talk show starts now, and I need somebody to talk with!', how: 'Listen to what they say. Then pick what fits.', thanks: 'You are so easy to talk to!', color: '#ff5fa2' },
  { id: 'road', region: null, title: 'Stop, Look, Go', skill: 'Street safety', icon: '🚦', who: 'Gus', gift: 'brickcar', after: 4, call: 'I am stuck across the street! Can you get to me safely?', how: 'Stop. Look both ways. Go when it is safe.', thanks: 'You crossed like a pro!', color: '#13a3a3' },
  { id: 'dive', region: null, title: 'Dive School', skill: 'What things are for', icon: '🤿', who: 'Marlo', gift: 'scuba', after: 1, call: 'Ahoy! I am packing for a deep dive, and I do not know what to bring!', how: 'Listen to what you need. Then pick the thing that helps.', thanks: 'You know what everything is for! Now you can dive deep.', color: '#0fa3d8' },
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
  { name: 'Take care of my puppy', steps: [['🥣', 'Fill the food bowl'], ['💧', 'Fill the water bowl'], ['🦮', 'Put on the leash'], ['🚶', 'Go for a walk'], ['🛁', 'Wash muddy paws'], ['💤', 'Nap time']], odd: ['🎬', 'Go to a movie'] },
  { name: 'Go to the store', steps: [['📝', 'Make a list'], ['🛒', 'Get a cart'], ['🍎', 'Find the food'], ['🧍', 'Wait in line'], ['💵', 'Pay'], ['🛍️', 'Carry the bags']], odd: ['🛏️', 'Make the bed'] },
  { name: 'Calm my body', steps: [['✋', 'Stop'], ['🌬️', 'Take a slow breath'], ['🔢', 'Count to five'], ['💬', 'Say how I feel'], ['🙋', 'Ask for help'], ['🙂', 'Try again']], odd: ['📢', 'Shout'] },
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
// Things friends lose around the island: [shape, what they call it]. Shapes: ball, hat, box, bear, kite, cup
const ERRANDS = [['ball', 'ball'], ['hat', 'hat'], ['box', 'gift box'], ['bear', 'teddy bear'], ['kite', 'kite'], ['cup', 'cup']];
RESCUES.push(
  { lv: 2, scene: 'ground', line: 'Brrr! I am all wet!', say: 'It rained on Finn. He is shivering.', feel: 'sad', help: ['🧣', 'Get him a warm towel'], not: [['🧊', 'Give him ice'], ['💦', 'Splash him'], ['👋', 'Walk away']] },
  { lv: 3, scene: 'ground', line: 'I can not find my mom!', say: 'Tilly is lost in the store.', feel: 'scared', help: ['🧑‍💼', 'Find a store worker with her'], not: [['🙈', 'Play hide and seek'], ['🍬', 'Look at candy'], ['🚪', 'Send her outside']] },
);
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
  talk: [2, 3, 3, 4, 4],                                       // choices
  dive: [2, 3, 3, 4, 4],                                       // choices
  road: [{}, { park: true }, { park: true, two: true }, { park: true, two: true, sign: true }, { park: true, two: true, sign: true, hurry: true }], // parked cars, cars from both sides, a walk sign, a friend who says hurry
};
// Talk Show. line = what they say, right = a good answer, not = answers that do not fit, back = what they say next, tip = a small hint.
const TALKS = [
  { lv: 1, who: 'Penny', line: 'Hi, Yo!', right: 'Hi, Penny!', not: ['Pizza.', 'Good night.', 'Go away.'], back: 'I am happy you are here!', tip: 'Penny said hi. What do you say back?' },
  { lv: 1, who: 'Marlo', line: 'What is your name?', right: 'My name is Yo.', not: ['Seven.', 'It is raining.', 'A blue car.'], back: 'Nice to meet you, Yo!', tip: 'Marlo wants to know your name.' },
  { lv: 1, who: 'Olive', line: 'Here is a cookie for you.', right: 'Thank you!', not: ['Goodbye.', 'I am nine.', 'No signal.'], back: 'You are welcome, dear!', tip: 'Olive gave you something.' },
  { lv: 1, who: 'Finn', line: 'See you tomorrow!', right: 'Bye, Finn!', not: ['Hello.', 'Yes, please.', 'My shirt.'], back: 'Bye, Yo!', tip: 'Finn is leaving.' },
  { lv: 1, who: 'Tilly', line: 'How are you?', right: 'I am good!', not: ['It is a TV.', 'Tuesday.', 'Over there.'], back: 'Me too!', tip: 'Tilly asks how you feel.' },
  { lv: 2, who: 'Gus', line: 'What do you like to drive?', right: 'I like the Cybertruck.', not: ['I like pancakes.', 'It is bedtime.', 'My name is Yo.'], back: 'Me too! It is so fast.', tip: 'Gus asked about driving.' },
  { lv: 2, who: 'Penny', line: 'What did you eat for lunch?', right: 'I had a sandwich.', not: ['I had a nap.', 'It is green.', 'On the roof.'], back: 'Yum! I had soup.', tip: 'Penny asked about food.' },
  { lv: 2, who: 'Marlo', line: 'Do you want to play a game?', right: 'Yes, I want to play!', not: ['It was yesterday.', 'I see a bug.', 'Three.'], back: 'Great! You go first.', tip: 'Marlo asked you to play.' },
  { lv: 2, who: 'Finn', line: 'Where is your TV?', right: 'It is in my house.', not: ['It is loud.', 'At nine o\'clock.', 'Because I like it.'], back: 'Can I see it later?', tip: 'Where means a place.' },
  { lv: 2, who: 'Tilly', line: 'Who helped you build that?', right: 'My friend Finn did.', not: ['In the garage.', 'With bricks.', 'Last week.'], back: 'You two are a good team.', tip: 'Who means a person.' },
  { lv: 3, who: 'Penny', line: 'I got a new puppy!', right: 'Wow! What is his name?', not: ['I like trucks.', 'I am hungry.', 'My shoes are blue.'], back: 'His name is Pixel!', tip: 'Ask about the puppy.' },
  { lv: 3, who: 'Gus', line: 'My truck broke down today.', right: 'Oh no! Can you fix it?', not: ['Yay!', 'I had cereal.', 'Do you like hats?'], back: 'I think so. Thanks for asking.', feel: 'sad', tip: 'Gus had a problem.' },
  { lv: 3, who: 'Olive', line: 'I went to the beach.', right: 'Fun! Did you swim?', not: ['I have a brother.', 'Turn left.', 'It is a bug light.'], back: 'I did! The water was warm.', tip: 'Ask about the beach.' },
  { lv: 3, who: 'Finn', line: 'I built a tower ten bricks tall!', right: 'That is so tall! Good job!', not: ['I want a snack.', 'It is Monday.', 'I do not care.'], back: 'Thanks! Want to see it?', tip: 'Finn is proud.' },
  { lv: 3, who: 'Tilly', line: 'I do not feel good today.', right: 'I hope you feel better.', not: ['Watch this!', 'Me first!', 'I like red.'], back: 'Thank you, Yo. That is nice.', feel: 'sick', tip: 'Say something kind.' },
  { lv: 4, who: 'Marlo', line: 'I love surfing. What do you love?', right: 'I love TVs. Do you like TV?', not: ['I love surfing is a word.', 'No.', 'You talk a lot.'], back: 'I do! I like funny shows.', tip: 'Answer, then ask something back.' },
  { lv: 4, who: 'Penny', line: 'I went to a birthday party!', right: 'Cool! Was there cake?', not: ['I know a lot about trucks.', 'My birthday is better.', 'Okay, bye.'], back: 'Yes! It was chocolate.', tip: 'Ask about the party.' },
  { lv: 4, who: 'Olive', line: 'Can you hold this for a minute?', note: 'Yo is busy tying his shoe.', right: 'Just a second, please.', not: ['Leave me alone!', 'I like minutes.', 'What a nice shop.'], back: 'Take your time, dear.', tip: 'How can you say wait in a nice way?' },
  { lv: 4, who: 'Gus', line: 'The flim flam goes in the zoozle.', right: 'I do not understand. Can you say it again?', not: ['Yes.', 'You are silly and wrong.', 'I went to school.'], back: 'Sure! The key goes in the door.', tip: 'It is okay to ask when you do not understand.' },
  { lv: 4, who: 'Finn', line: 'Sorry I bumped into you.', right: 'That is okay.', not: ['I am telling!', 'You are the worst.', 'What is for dinner?'], back: 'Thanks, Yo.', feel: 'worried', tip: 'Finn said sorry.' },
  { lv: 5, who: 'Tilly', line: 'Yeah. Uh huh. Trucks. Okay.', note: 'Yo has talked about trucks for a long time. Tilly looks away.', right: 'What do you want to talk about?', not: ['Trucks have big wheels too!', 'Look at me!', 'You are boring.'], back: 'Ooh! Let me tell you about my bike.', feel: 'worried', tip: 'Tilly wants a turn.' },
  { lv: 5, who: 'Marlo', line: 'It is raining cats and dogs!', right: 'You mean it is raining a lot!', not: ['Where are the cats?', 'Dogs can not fly.', 'I will catch one.'], back: 'Ha! Yes, a whole lot.', tip: 'It is a funny way to say something.' },
  { lv: 5, who: 'Penny', line: 'I like your idea. But I want to do mine first.', right: 'Okay. Yours, then mine.', not: ['No! Mine first!', 'Then I quit.', 'Your idea is bad.'], back: 'Deal! You are a good friend.', tip: 'How can you both get a turn?' },
  { lv: 5, who: 'Olive', line: 'Do you like my new hat?', note: 'Yo does not really like it.', right: 'It is very colorful!', not: ['It is ugly.', 'I hate hats.', 'Take it off.'], back: 'Thank you, dear!', tip: 'Say something true and kind.' },
  { lv: 1, who: 'Gus', line: 'Do you want a snack?', right: 'Yes, please!', not: ['Good morning.', 'It is a truck.', 'Bye.'], back: 'Here you go, buddy.', tip: 'Gus is offering you something.' },
  { lv: 2, who: 'Olive', line: 'When do you go to bed?', right: 'I go to bed at night.', not: ['In my bed.', 'With my mom.', 'I like toast.'], back: 'Sleep well tonight, dear.', tip: 'When means a time.' },
  { lv: 3, who: 'Marlo', line: 'I am going to see a movie tonight.', right: 'Cool! Which movie?', not: ['My socks are wet.', 'No, you are not.', 'Seven.'], back: 'One about a robot!', tip: 'Ask about the movie.' },
  { lv: 4, who: 'Tilly', line: 'I am stuck on this puzzle.', right: 'Do you want some help?', not: ['I am great at puzzles.', 'Puzzles are for babies.', 'What time is it?'], back: 'Yes, please! Let us do it together.', feel: 'worried', tip: 'What could you offer?' },
  { lv: 5, who: 'Finn', line: 'Hold your horses!', right: 'Okay, I will wait.', not: ['I do not have a horse.', 'Horses are fast!', 'Which horse?'], back: 'Thanks! I am almost ready.', tip: 'It is a funny way to say wait.' },
  { lv: 5, who: 'Gus', line: 'Everybody laughed when I fell.', right: 'That sounds hard. Are you okay?', not: ['Ha ha, I bet!', 'I never fall.', 'Do you like pie?'], back: 'I am okay now. Thanks, buddy.', feel: 'sad', tip: 'How does Gus feel?' },
];
// Dive School. ask = what you need, right = the thing that does it, not = things that do something else, tip = a small hint.
const USES = [
  { lv: 1, ask: 'What helps you see under water?', right: ['🥽', 'Goggles'], not: [['🍕', 'Pizza'], ['🧦', 'Socks'], ['🎈', 'Balloon']], tip: 'You wear them over your eyes.' },
  { lv: 1, ask: 'What do you use to dry off?', right: ['🧻', 'Towel'], not: [['🚗', 'Car'], ['🍌', 'Banana'], ['🔑', 'Key']], tip: 'It is soft, and it soaks up water.' },
  { lv: 1, ask: 'What do you drink when you are thirsty?', right: ['💧', 'Water'], not: [['👟', 'Shoe'], ['📺', 'TV'], ['🧱', 'Brick']], tip: 'It comes from the sink.' },
  { lv: 1, ask: 'What keeps the sun out of your eyes?', right: ['🕶️', 'Sunglasses'], not: [['🥄', 'Spoon'], ['🧸', 'Bear'], ['🧀', 'Cheese']], tip: 'You wear them on your face.' },
  { lv: 1, ask: 'What do you ride in on the water?', right: ['⛵', 'Boat'], not: [['🛏️', 'Bed'], ['🪑', 'Chair'], ['🚲', 'Bike']], tip: 'It floats.' },
  { lv: 2, ask: 'What tells you what time it is?', right: ['⏰', 'Clock'], not: [['🥽', 'Goggles'], ['🪣', 'Bucket'], ['🧢', 'Hat']], tip: 'It has numbers on it.' },
  { lv: 2, ask: 'It is dark down there. What helps you see?', right: ['🔦', 'Flashlight'], not: [['🧃', 'Juice'], ['🪥', 'Toothbrush'], ['⚽', 'Ball']], tip: 'It makes light.' },
  { lv: 2, ask: 'What shows you the way to go?', right: ['🗺️', 'Map'], not: [['🍪', 'Cookie'], ['🧤', 'Gloves'], ['🎸', 'Guitar']], tip: 'It is a picture of places.' },
  { lv: 2, ask: 'What holds all your things?', right: ['🎒', 'Backpack'], not: [['🔔', 'Bell'], ['🖍️', 'Crayon'], ['🧊', 'Ice']], tip: 'You wear it on your back.' },
  { lv: 2, ask: 'What do you use to take a picture of a fish?', right: ['📷', 'Camera'], not: [['🍴', 'Fork'], ['☂️', 'Umbrella'], ['🧹', 'Broom']], tip: 'Say cheese!' },
  { lv: 2, ask: 'What fixes a small cut on your knee?', right: ['🩹', 'Bandage'], not: [['📎', 'Paper clip'], ['🍯', 'Honey'], ['📏', 'Ruler']], tip: 'It is sticky, and you put it on your skin.' },
  { lv: 3, ask: 'You put this on your skin so the sun does not burn you.', right: ['🧴', 'Sunscreen'], not: [['🥛', 'Milk'], ['🎨', 'Paint'], ['🧂', 'Salt']], tip: 'You rub it on before you go outside.' },
  { lv: 3, ask: 'It keeps you floating if you can not swim.', right: ['🛟', 'Life ring'], not: [['🪨', 'Rock'], ['⚓', 'Anchor'], ['🧱', 'Brick']], tip: 'It is round, and it floats.' },
  { lv: 3, ask: 'It holds a boat in one place.', right: ['⚓', 'Anchor'], not: [['🛟', 'Life ring'], ['🪁', 'Kite'], ['🎣', 'Fishing rod']], tip: 'It is very heavy, and it sinks.' },
  { lv: 3, ask: 'You carry water in it at the beach.', right: ['🪣', 'Bucket'], not: [['🥅', 'Net'], ['🧺', 'Basket'], ['🕶️', 'Sunglasses']], tip: 'It has no holes.' },
  { lv: 3, ask: 'You look in it to see your own face.', right: ['🪞', 'Mirror'], not: [['📷', 'Camera'], ['🚪', 'Door'], ['📺', 'TV']], tip: 'It is on the bathroom wall.' },
  { lv: 4, ask: 'You are cold after your swim. What helps?', right: ['🧥', 'Warm coat'], not: [['🍦', 'Ice cream'], ['🥽', 'Goggles'], ['🪭', 'Fan']], tip: 'You want to be warm.' },
  { lv: 4, ask: 'Your boat has water in it. What do you need?', right: ['🪣', 'Bucket'], not: [['🗺️', 'Map'], ['🧴', 'Sunscreen'], ['⚓', 'Anchor']], tip: 'How can you get the water out?' },
  { lv: 4, ask: 'Your friend is far away. What helps you talk?', right: ['📱', 'Phone'], not: [['🔭', 'Telescope'], ['👞', 'Shoe'], ['🔦', 'Flashlight']], tip: 'You talk and listen with it.' },
  { lv: 4, ask: 'You want to see a boat that is far, far away.', right: ['🔭', 'Telescope'], not: [['📱', 'Phone'], ['🕶️', 'Sunglasses'], ['🥽', 'Goggles']], tip: 'It makes far things look big.' },
  { lv: 4, ask: 'You use it to eat soup, but not to cut.', right: ['🥄', 'Spoon'], not: [['🔪', 'Knife'], ['🍴', 'Fork'], ['✂️', 'Scissors']], tip: 'Soup falls through a fork.' },
  { lv: 5, ask: 'Which one will NOT help you on a dive?', right: ['🎿', 'Skis'], not: [['🥽', 'Goggles'], ['🔦', 'Flashlight'], ['⌚', 'Watch']], tip: 'Three of these are good under water.' },
  { lv: 5, ask: 'You lost your flashlight in the dark. What else makes light?', right: ['🕯️', 'Candle'], not: [['🪞', 'Mirror'], ['🧲', 'Magnet'], ['🕶️', 'Sunglasses']], tip: 'It has a small flame.' },
  { lv: 5, ask: 'You have no bucket. What else could hold water?', right: ['🥤', 'Cup'], not: [['🥅', 'Net'], ['📄', 'Paper'], ['🧦', 'Sock']], tip: 'The water must not leak out.' },
  { lv: 5, ask: 'Which one do you need BEFORE you go outside to swim?', right: ['🩳', 'Swimsuit'], not: [['🧻', 'Towel'], ['🍽️', 'Dinner'], ['🛏️', 'Bed']], tip: 'What do you put on first?' },
  { lv: 5, ask: 'It has hands and a face, but it can not wave.', right: ['⏰', 'Clock'], not: [['🧍', 'Person'], ['🤖', 'Robot'], ['🧸', 'Bear']], tip: 'It is a riddle! It tells time.' },
];
const PRAISE = ['Yes!', 'You got it!', 'Nice work!', 'That is right!', 'Great thinking!', 'Way to go, Yo!'];
const RETRY = ['Not that one. Try again.', 'Good try. Look again.', 'Almost! Try another one.'];
