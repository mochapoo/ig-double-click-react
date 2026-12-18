/*
 * Emoji list for the reaction picker, with search words.
 * Each line: "<emoji> <official name>, <extra search words>".
 * The official name is also what we type into Instagram's own emoji search
 * when a pinned emoji isn't in its quick-reaction bar.
 * Shared by the content scripts and the toolbar popup.
 */
(() => {
  "use strict";
  const RAW = {
    "Smileys & People": `
😀 grinning face, smile happy
😃 grinning face with big eyes, smile happy
😄 grinning face with smiling eyes, smile happy
😁 beaming face with smiling eyes, grin
😆 grinning squinting face, laugh xd
🥹 face holding back tears, grateful touched aww
😅 grinning face with sweat, nervous phew
😂 face with tears of joy, laugh lol haha lmao
🤣 rolling on the floor laughing, rofl lol lmao
🥲 smiling face with tear, sad happy
☺️ smiling face, blush
😊 smiling face with smiling eyes, blush happy
😇 smiling face with halo, angel innocent
🙂 slightly smiling face, smile
🙃 upside-down face, silly sarcasm
😉 winking face, wink
😌 relieved face, calm
😍 smiling face with heart-eyes, love crush
🥰 smiling face with hearts, love adore
😘 face blowing a kiss, kiss love
😗 kissing face, kiss
😚 kissing face with closed eyes, kiss
😋 face savoring food, yum delicious tongue
😛 face with tongue, tongue
😝 squinting face with tongue, tongue silly
😜 winking face with tongue, silly crazy
🤪 zany face, crazy goofy
🤨 face with raised eyebrow, sus suspicious
🧐 face with monocle, hmm inspect
🤓 nerd face, glasses geek
😎 smiling face with sunglasses, cool
🥸 disguised face, incognito
🤩 star-struck, wow amazing excited
🥳 partying face, party celebrate birthday
😏 smirking face, smirk smug
😒 unamused face, meh annoyed
😞 disappointed face, sad
😔 pensive face, sad
😟 worried face, concerned
😕 confused face, confused
🙁 slightly frowning face, sad
☹️ frowning face, sad
😣 persevering face, struggle
😖 confounded face, ugh
😫 tired face, exhausted
😩 weary face, tired ugh
🥺 pleading face, puppy eyes please
😢 crying face, sad tear cry
😭 loudly crying face, sob cry sad bawling
😤 face with steam from nose, angry triumph huff
😠 angry face, mad
😡 enraged face, angry mad pouting rage
🤬 face with symbols on mouth, swear cursing angry
🤯 exploding head, mind blown shocked
😳 flushed face, embarrassed blush
🥵 hot face, heat sweating
🥶 cold face, freezing
😱 face screaming in fear, scream shocked omg
😨 fearful face, scared
😰 anxious face with sweat, nervous
😥 sad but relieved face, phew
😓 downcast face with sweat, sweat
🤗 smiling face with open hands, hug
🤔 thinking face, think hmm
🫣 face with peeking eye, peek shy
🤭 face with hand over mouth, giggle oops
🫢 face with open eyes and hand over mouth, gasp shock
🫡 saluting face, salute yes sir
🤫 shushing face, quiet shh secret
🫠 melting face, melt embarrassed hot
🤥 lying face, liar pinocchio
😶 face without mouth, speechless
😐 neutral face, meh
😑 expressionless face, blank
😬 grimacing face, awkward yikes
🙄 face with rolling eyes, eyeroll whatever
😯 hushed face, surprised
😦 frowning face with open mouth, shocked
😧 anguished face, shocked
😮 face with open mouth, wow surprised oh
😲 astonished face, shocked wow
🥱 yawning face, tired bored sleepy
😴 sleeping face, sleep zzz tired
🤤 drooling face, drool
😪 sleepy face, tired
😵 face with crossed-out eyes, dizzy dead
😵‍💫 face with spiral eyes, dizzy
🤐 zipper-mouth face, secret quiet
🥴 woozy face, drunk dizzy
🤢 nauseated face, sick gross
🤮 face vomiting, puke gross sick
🤧 sneezing face, sick
😷 face with medical mask, sick mask
🤒 face with thermometer, sick ill
🤕 face with head-bandage, hurt
🤑 money-mouth face, money rich
🤠 cowboy hat face, cowboy yeehaw
😈 smiling face with horns, devil evil
👿 angry face with horns, devil
👹 ogre, monster
🤡 clown face, clown
💩 pile of poo, poop
👻 ghost, boo halloween
💀 skull, dead dying lmao
☠️ skull and crossbones, dead danger
👽 alien, ufo
🤖 robot, bot
🎃 jack-o-lantern, pumpkin halloween
😺 grinning cat, cat
😹 cat with tears of joy, cat laugh
😻 smiling cat with heart-eyes, cat love
🙈 see-no-evil monkey, monkey shy oops
🙉 hear-no-evil monkey, monkey
🙊 speak-no-evil monkey, monkey oops
👋 waving hand, hi hello bye wave
🤚 raised back of hand, hand
✋ raised hand, high five stop
🖐️ hand with fingers splayed, hand
👌 ok hand, okay perfect
🤌 pinched fingers, italian
🤏 pinching hand, small tiny
✌️ victory hand, peace
🤞 crossed fingers, luck hope
🫰 hand with index finger and thumb crossed, money heart
🤟 love-you gesture, love you
🤘 sign of the horns, rock metal
🤙 call me hand, call shaka
👈 backhand index pointing left, left point
👉 backhand index pointing right, right point
👆 backhand index pointing up, up point
👇 backhand index pointing down, down point
☝️ index pointing up, one point
🫵 index pointing at the viewer, you point
👍 thumbs up, like yes good ok agree
👎 thumbs down, dislike no bad
✊ raised fist, fist power
👊 oncoming fist, punch bump
👏 clapping hands, clap bravo applause
🙌 raising hands, hooray celebrate praise
🫶 heart hands, love heart
👐 open hands, hands
🤲 palms up together, please
🤝 handshake, deal agree
🙏 folded hands, please pray thanks thank you
💅 nail polish, nails sassy slay
🤳 selfie, phone
💪 flexed biceps, strong muscle gym
🧠 brain, smart think
👀 eyes, look see watching
👁️ eye, look
👅 tongue, lick
👄 mouth, lips kiss
🫦 biting lip, flirt
💋 kiss mark, kiss lips
👶 baby, child
🧒 child, kid
👦 boy, kid
👧 girl, kid
🧑 person, human
👱 person blond hair, blonde
👨 man, guy
👩 woman, girl
🧓 older person, old
👴 old man, grandpa
👵 old woman, grandma
🙅 person gesturing no, no stop
🙆 person gesturing ok, ok yes
💁 person tipping hand, sassy info
🙋 person raising hand, hi question
🤦 person facepalming, facepalm smh ugh
🤷 person shrugging, shrug idk whatever
🙇 person bowing, bow sorry thanks
💃 woman dancing, dance party
🕺 man dancing, dance party
🏃 person running, run
🚶 person walking, walk
🧍 person standing, stand
👯 people with bunny ears, party twins
👫 woman and man holding hands, couple
💏 kiss, couple love
💑 couple with heart, couple love
👑 crown, king queen royal
🎩 top hat, fancy
🧢 billed cap, hat cap
👓 glasses, nerd
🕶️ sunglasses, cool shades`,
    "Hearts & Symbols": `
❤️ red heart, love heart
🧡 orange heart, love
💛 yellow heart, love
💚 green heart, love
💙 blue heart, love
🩵 light blue heart, love
💜 purple heart, love
🤎 brown heart, love
🖤 black heart, love goth
🩶 grey heart, love
🤍 white heart, love
🩷 pink heart, love cute
💔 broken heart, heartbreak sad
❤️‍🔥 heart on fire, passion love
❤️‍🩹 mending heart, healing
❣️ heart exclamation, love
💕 two hearts, love
💞 revolving hearts, love
💓 beating heart, love
💗 growing heart, love
💖 sparkling heart, love
💘 heart with arrow, love cupid
💝 heart with ribbon, love gift
💟 heart decoration, love
💯 hundred points, 100 perfect keep it real
💢 anger symbol, angry mad
💥 collision, boom explosion
💫 dizzy, star
💦 sweat droplets, water splash
💨 dashing away, wind fast
💬 speech balloon, chat talk
💭 thought balloon, think
💤 zzz, sleep
✨ sparkles, shiny magic glitter
⭐ star, star favorite
🌟 glowing star, star
⚡ high voltage, lightning zap
🔥 fire, lit hot flame
💧 droplet, water tear
🌈 rainbow, pride
☀️ sun, sunny
🌙 crescent moon, moon night
☁️ cloud, cloudy
❄️ snowflake, snow cold winter
✅ check mark button, done yes correct
✔️ check mark, yes done
❌ cross mark, no wrong x
❎ cross mark button, no
❓ red question mark, question what
❔ white question mark, question
❗ red exclamation mark, exclamation important
‼️ double exclamation mark, exclamation
⁉️ exclamation question mark, what
⚠️ warning, caution
🚫 prohibited, no forbidden
⛔ no entry, stop
🆗 ok button, ok
🆒 cool button, cool
🆕 new button, new
🆘 sos button, help
➕ plus, add
➖ minus, subtract
➗ divide, divide
✖️ multiply, times x
♾️ infinity, forever
💲 heavy dollar sign, money
💱 currency exchange, money
🔴 red circle, red
🟢 green circle, green
🔵 blue circle, blue
⚫ black circle, black
⚪ white circle, white
🔺 red triangle pointed up, up
🔻 red triangle pointed down, down
🎵 musical note, music
🎶 musical notes, music
🔔 bell, notification
🔕 bell with slash, mute
📍 round pushpin, pin location
📌 pushpin, pin
🏳️‍🌈 rainbow flag, pride lgbt
🏁 chequered flag, finish race
🚩 triangular flag, red flag`,
    "Animals & Nature": `
🐶 dog face, dog puppy
🐱 cat face, cat kitty
🐭 mouse face, mouse
🐹 hamster, hamster
🐰 rabbit face, bunny
🦊 fox, fox
🐻 bear, bear
🐼 panda, panda
🐨 koala, koala
🐯 tiger face, tiger
🦁 lion, lion
🐮 cow face, cow
🐷 pig face, pig
🐸 frog, frog
🐵 monkey face, monkey
🐔 chicken, chicken
🐧 penguin, penguin
🐦 bird, bird
🐤 baby chick, chick
🦆 duck, duck
🦅 eagle, eagle
🦉 owl, owl
🦇 bat, bat
🐺 wolf, wolf
🐴 horse face, horse
🦄 unicorn, unicorn magic
🐝 honeybee, bee
🐛 bug, bug caterpillar
🦋 butterfly, butterfly
🐌 snail, snail slow
🐞 lady beetle, ladybug
🐢 turtle, turtle slow
🐍 snake, snake
🦖 t-rex, dinosaur
🐙 octopus, octopus
🦑 squid, squid
🦀 crab, crab
🐠 tropical fish, fish
🐟 fish, fish
🐬 dolphin, dolphin
🐳 spouting whale, whale
🦈 shark, shark
🐊 crocodile, crocodile
🐘 elephant, elephant
🦒 giraffe, giraffe
🐐 goat, goat goat
🦌 deer, deer
🐕 dog, dog
🐈 cat, cat
🐈‍⬛ black cat, cat
🐇 rabbit, bunny
🐿️ chipmunk, squirrel
🦔 hedgehog, hedgehog
🐾 paw prints, paws
🐉 dragon, dragon
🌵 cactus, cactus
🎄 christmas tree, christmas tree
🌲 evergreen tree, tree
🌴 palm tree, palm beach
🌱 seedling, plant grow
🌿 herb, plant
🍀 four leaf clover, luck
🍁 maple leaf, autumn fall
🍂 fallen leaf, autumn fall
🍄 mushroom, mushroom
🌷 tulip, flower
🌹 rose, flower love
🥀 wilted flower, sad flower
🌺 hibiscus, flower
🌸 cherry blossom, flower sakura
🌼 blossom, flower
🌻 sunflower, flower
💐 bouquet, flowers
🌍 globe showing europe-africa, earth world
🌎 globe showing americas, earth world
🌚 new moon face, moon
🌝 full moon face, moon
🌞 sun with face, sun
🌊 water wave, ocean wave sea
🌪️ tornado, tornado`,
    "Food & Drink": `
🍏 green apple, apple fruit
🍎 red apple, apple fruit
🍐 pear, fruit
🍊 tangerine, orange fruit
🍋 lemon, fruit sour
🍌 banana, fruit
🍉 watermelon, fruit
🍇 grapes, fruit
🍓 strawberry, fruit
🫐 blueberries, fruit
🍒 cherries, fruit
🍑 peach, fruit butt
🥭 mango, fruit
🍍 pineapple, fruit
🥥 coconut, fruit
🥝 kiwi fruit, fruit
🍅 tomato, vegetable
🥑 avocado, avocado
🍆 eggplant, aubergine
🥔 potato, potato
🥕 carrot, vegetable
🌽 ear of corn, corn
🌶️ hot pepper, spicy chili
🥒 cucumber, vegetable
🥦 broccoli, vegetable
🧄 garlic, garlic
🧅 onion, onion
🥐 croissant, bread french
🥯 bagel, bread
🍞 bread, bread toast
🧀 cheese wedge, cheese
🥚 egg, egg
🍳 cooking, egg breakfast
🥞 pancakes, breakfast
🧇 waffle, breakfast
🥓 bacon, breakfast
🍗 poultry leg, chicken
🍖 meat on bone, meat
🌭 hot dog, hotdog
🍔 hamburger, burger
🍟 french fries, fries
🍕 pizza, pizza
🥪 sandwich, sandwich
🌮 taco, taco
🌯 burrito, burrito
🥗 green salad, salad
🍝 spaghetti, pasta
🍜 steaming bowl, ramen noodles
🍲 pot of food, stew hotpot soup
🍛 curry rice, curry
🍣 sushi, sushi
🍱 bento box, bento
🥟 dumpling, dumpling
🍤 fried shrimp, shrimp tempura
🍙 rice ball, onigiri
🍚 cooked rice, rice
🥠 fortune cookie, cookie
🍦 soft ice cream, ice cream
🍨 ice cream, ice cream
🍩 doughnut, donut
🍪 cookie, cookie
🎂 birthday cake, cake birthday
🍰 shortcake, cake
🧁 cupcake, cake
🍫 chocolate bar, chocolate
🍬 candy, sweet
🍭 lollipop, candy
🍿 popcorn, movie drama
🧋 bubble tea, boba
☕ hot beverage, coffee tea
🍵 teacup without handle, tea matcha
🥤 cup with straw, drink soda
🧃 beverage box, juice
🍺 beer mug, beer
🍻 clinking beer mugs, cheers beer
🥂 clinking glasses, cheers champagne
🍷 wine glass, wine
🍸 cocktail glass, cocktail martini
🍹 tropical drink, cocktail
🍾 bottle with popping cork, champagne celebrate
🧊 ice, ice cold`,
    "Activities & Objects": `
⚽ soccer ball, football soccer
🏀 basketball, basketball
🏈 american football, football
⚾ baseball, baseball
🎾 tennis, tennis
🏐 volleyball, volleyball
🎱 pool 8 ball, billiards
🏓 ping pong, table tennis
🏸 badminton, badminton
⛳ flag in hole, golf
🏆 trophy, win winner champion
🥇 1st place medal, gold first win
🥈 2nd place medal, silver second
🥉 3rd place medal, bronze third
🏅 sports medal, medal
🎮 video game, game gaming controller
🕹️ joystick, game
🎲 game die, dice
♟️ chess pawn, chess
🎯 bullseye, target dart
🎳 bowling, bowling
🎨 artist palette, art paint
🎬 clapper board, movie film
🎤 microphone, sing karaoke
🎧 headphone, music
🎸 guitar, music rock
🎹 musical keyboard, piano
🥁 drum, drum
🎉 party popper, party celebrate congrats tada
🎊 confetti ball, party celebrate
🎈 balloon, party birthday
🎁 wrapped gift, present gift birthday
🎀 ribbon, bow cute
🪩 mirror ball, disco party
🎟️ admission tickets, ticket
📸 camera with flash, photo picture
📷 camera, photo
📱 mobile phone, phone
💻 laptop, computer
⌨️ keyboard, typing
📺 television, tv
⏰ alarm clock, time late
⌛ hourglass done, time wait
💡 light bulb, idea
🔦 flashlight, light
🕯️ candle, candle
💸 money with wings, money spend
💵 dollar banknote, money cash
💰 money bag, money rich
💳 credit card, money pay
💎 gem stone, diamond
🔨 hammer, tool
🛠️ hammer and wrench, tools fix
🔧 wrench, tool fix
🔫 water pistol, gun
💣 bomb, bomb
🔪 kitchen knife, knife
🗡️ dagger, knife
🛡️ shield, shield
🔮 crystal ball, magic future
💊 pill, medicine
💉 syringe, shot vaccine
🧸 teddy bear, teddy toy
📚 books, study read
📖 open book, read
✏️ pencil, write
📝 memo, note write
📎 paperclip, clip
✂️ scissors, cut
🔒 locked, lock secure
🔑 key, key
🗝️ old key, key
🚪 door, door
🛏️ bed, sleep
🛁 bathtub, bath
🧻 roll of paper, toilet paper
🛒 shopping cart, shopping
🚗 automobile, car
🚕 taxi, taxi uber
🚌 bus, bus
🚓 police car, police
🚑 ambulance, ambulance
🚲 bicycle, bike
🛵 motor scooter, scooter
✈️ airplane, plane travel flight
🚀 rocket, launch space
🛸 flying saucer, ufo
🚢 ship, boat
⛵ sailboat, boat
🏠 house, home
🏡 house with garden, home
🏫 school, school
🏥 hospital, hospital
🏝️ desert island, island beach vacation
🏖️ beach with umbrella, beach vacation
⛰️ mountain, mountain
🗽 statue of liberty, new york
🗼 tokyo tower, tokyo
🎡 ferris wheel, fair
🎢 roller coaster, ride`,
  };

  const list = [];
  const categories = [];
  for (const [cat, block] of Object.entries(RAW)) {
    const start = list.length;
    for (const line of block.trim().split("\n")) {
      const sp = line.indexOf(" ");
      const e = line.slice(0, sp);
      const [name, extra = ""] = line.slice(sp + 1).split(",");
      list.push({ e, name: name.trim(), words: `${name} ${extra}`.toLowerCase(), cat });
    }
    categories.push({ name: cat, start, end: list.length });
  }

  const strip = (s) => (s || "").replace(/[︎️]/g, "");
  const byEmoji = new Map(list.map((x) => [strip(x.e), x]));

  /** Emoji whose name or keywords match every word of `q`, best matches first. */
  function search(q) {
    q = q.trim().toLowerCase();
    if (!q) return list;
    // Pasted an actual emoji? Offer it as-is.
    if (/\p{Extended_Pictographic}/u.test(q)) {
      const hit = byEmoji.get(strip(q));
      return [hit || { e: q.replace(/\s+/g, ""), name: "", words: "" }];
    }
    const terms = q.split(/\s+/);
    const scored = [];
    for (const x of list) {
      const words = x.words.split(/[\s-]+/);
      let score = 0;
      for (const t of terms) {
        if (words.includes(t)) score += 3;
        else if (words.some((w) => w.startsWith(t))) score += 2;
        else { score = 0; break; }
      }
      if (score) scored.push([score, x]);
    }
    return scored.sort((a, b) => b[0] - a[0]).map(([, x]) => x);
  }

  const api = { list, categories, search, find: (e) => byEmoji.get(strip(e)) || null };
  if (typeof window !== "undefined") (window.IGX = window.IGX || {}).emoji = api;
  if (typeof module !== "undefined") module.exports = api;
})();
