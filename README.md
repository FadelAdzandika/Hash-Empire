# Hash Empire

A first-person tycoon game about building a mining rig empire. Start with one card in a garage workshop, order parts from the computer on your desk, move to a brick loft, grow into a 24-rack data hall, and end up on the top floor of a tower with 40 racks and the whole town below the glass. The coins and the market are made up.

## Play

Open `index.html` in a desktop browser. It is one self-contained file, with no install and no network needed. Progress is saved in the browser.

The first page makes a character: face, hair, clothes, gear and a nickname. The hosted version can add a password there, and then the nickname opens the same game on any device. The character stands in the player's room when friends visit and on the share picture.

| Input | Action |
| --- | --- |
| Click | Lock the cursor, then use whatever you are looking at: boxes, racks, cables, sockets |
| WASD | Walk |
| Mouse | Look around |
| Hold Space or right mouse | Overclock |
| Q | Sell coins |
| B | Use the computer |
| Esc | Free the cursor |
| F3 | Show the frame rate |

Touch screens get a joystick and drag-to-look, and play in landscape only.

The character is made before the first game and can be changed any time in the Wardrobe on the in-game computer: sliders for the body and the face, 16 haircuts, 14 outfits, patterns, hats, shoes and any colour.

Medals count the work of the whole career, in every city: 20 kinds in bronze, silver and gold, and six secret ones. They unlock four prizes in the wardrobe, and visitors see how many a player has.

RigMart opens step by step: better cards, mystery boxes, rack upgrades and automation unlock with the goals and with each new place.

Every rack needs a power cable and a network cable before it mines. RigTest on the in-game computer grades the rig from D to S, and Top rigs ranks it against the house rigs and other players. Any rig on the board can be visited and walked through.

There are four coins to mine, picked in HashMarket. Each has its own price and power cost, so at any moment some pay well and some lose money. An hour in the game takes 15 seconds. The power bill is paid every hour and costs half at the weekend, and HashMarket keeps the totals for today and yesterday.

Shortly before a price moves there is often a story about it. Coin Ledger is usually right, Night Owl Forum about half the time. HashMarket keeps the last stories and shows which came true.

Cards and mystery boxes come by van and take a minute. Anything ordered while the van is on the road comes along, and paying 15% extra brings it in five seconds.

Racks overheat only while the cards make more than 80% of the heat the cooling can take, so enough cooling ends the problem. The rack mister cools overheated racks without a click.

Every place used to be something else: a motorcycle workshop, a clock factory, a swimming pool, a revolving restaurant. The traces are still there, and one thing in each room tells the story when clicked.

The player's building carries their nickname, first on taped cardboard and later in neon on the roof. It grows with the rig: more cards mean more cables, fans and steam. The real racks can be seen through its windows, and the shops have lit interiors.

Click the door to go outside. The street looks different in every city, and the delivery van really pulls up there. Card Corner, across the road, sells packs of three trading cards. There are 24 to collect, in four sets of six, and some are rare or holo. A full set gives a lasting bonus: better sale prices, lower power use, more output or a slower overclock. All 24 add another 25% output. Five spares can be swapped for any missing card, and the Binder on the computer shows the collection.

Spare cards can be traded with friends. "Trade with a friend" in the Binder makes a link; the first friend to open it gives a spare back, or just takes the card if it is a gift. Until then the offer can be taken back. This needs online saving.

The glass case in every room shows six trading cards and the trophies earned so far. Visitors see it too.

Every few minutes a customer comes in and asks for a small rig. Take the job, order the cards in RigMart, and fit them into the frame on the bench within four minutes. They pay well over the price of the cards, and some leave a trading card. If time runs out, the money for the fitted cards comes back.

The eight customers come back with bigger orders and a new part of their story each time. The third visit always brings a rare trading card, the fifth a keepsake for the shelf under the glass case. The same people walk around outside and can be greeted.

Homely on the in-game computer sells wall colours, floors, rugs, neon signs, posters, seats and corner pieces. Everything can be tried in a 3D view of the room before buying. A piece is bought once, can be swapped for free, and moves along to every place and city. Visitors see it too.

Mystery boxes can hold special graphics cards with twice the output.

After the first nine goals, companies offer mining contracts: mine a number of one coin before a day in the game calendar. The coins stay with the player and the pay is extra. Missing the day costs nothing.

The Card lab, also from the loft on, turns three equal cards into one Mk 2, and three Mk 2 into one Mk 3. They give a little less output than the three together, but use one slot and less power. The player picks paint, light colour and name.

After $5 million the game goes on without an end: Tuning has no last level and the goals keep coming. While the game is closed the rig runs on low power and pays out up to two minutes of income.

The cat that moves in after the second rack can be petted, and brings a present once a day. Its name is set in Save.

After $5 million in one city the company can be sold in BigSpace. Everything restarts in a new city with other views and colours, and each star earned adds 50% output for good. The trading cards, the cat and the place on the board stay.

## Online saves

The page works on its own. When it is hosted with the `api/` folder and a Redis database, it also saves online:

- The game makes a random 16-character save code. Entering it on another device continues the game there.
- An account is a nickname and a password. There is no email, so a forgotten password cannot be reset; the save code still works. The password itself is not stored: the save code is encrypted (AES-GCM) with a key made from the password by scrypt.
- Playing without an account works too. Then a player appears on the Top rigs board only after choosing a name in Save. Accounts show their nickname there.
- The database holds the save, the character, the chosen name, a hash of the code and, with an account, the encrypted code. "Delete online save" removes all of it.
- Visitors see the room, name, grade and total earned. They also see the display case and the decor. They never see cash, coins or the code. The "Copy link" button opens that player's rig directly.
- Scores come from the player's browser, so a determined cheater can fake one. The server only checks that a save has a valid shape.

### Deploy on Vercel

1. Import this repository at [vercel.com/new](https://vercel.com/new) and press Deploy. `vercel.json` already has the settings.
2. In the project, open Storage, create an Upstash for Redis database and connect it to the project. This sets `KV_REST_API_URL` and `KV_REST_API_TOKEN`.
3. Redeploy once so the API picks them up.

## Develop

Needs Node 22 or newer. There are no packages to install.

```
node build.js            # bundle src/ into index.html
node tests/test-sim.js   # economy simulation
node tests/flow.js       # full playthrough in headless Chrome
node tests/ctl.js        # mouse and keyboard controls in headless Chrome
node tests/phone.js      # landscape layout on emulated phones
node tests/social.js     # time away, settings, visiting, share picture
node tests/play.js       # a first session with real clicks, from the first box to the loft
node tests/gate.js       # character page, accounts, contracts, card lab, owner of a visited room
node tests/medals.js     # medals, the wardrobe and its prizes
node tests/street.js     # going outside, traffic, card packs, trades, the binder
node tests/corner.js     # display case, customers, trading cards between two players
node tests/homely.js     # decor shop, regular customers, people on the street
node tests/mine.js       # the player's building outside, relics of the former occupants
node tests/city.js       # selling the company and moving to a new city
node tests/look.js out-  # photos of the street in every city
node tests/api.js        # save API and online saving, with an in-memory database
node tests/server.js     # run the online version locally on port 5180
```

The browser tests look for Chrome at its default Windows path. Set `CHROME` to use another one.

| File | Contents |
| --- | --- |
| `src/sim.js` | Economy and rules, no graphics |
| `src/game.js` | Rendering, controls, HUD, in-game computer |
| `src/heights.js` | The town far below the tower windows |
| `src/world.js` | Rooms, lighting, textures |
| `src/cities.js` | Views and colours of the cities |
| `src/models.js` | Racks, cards, cat, props |
| `src/cards.js` | The 24 trading cards, drawn in SVG |
| `src/facade.js` | Brick, plaster, roof and window shaders, shop interiors |
| `src/cars.js` | Cars and the delivery van |
| `src/street.js` | The street outside: houses, headquarters and landmarks per city, traffic |
| `src/mine.js` | The player's building: name sign, cables, fans, steam, the room behind the windows |
| `src/past.js` | What each place used to be, and the thing that tells about it |
| `src/shops.js` | Shop fronts shaped by what they sell, and Card Corner per city |
| `src/people.js` | The player's character and the eight customers, also on the street |
| `src/gate.js` | The page before the game: character, account, log in |
| `src/medals.js` | Medal pictures, the card that slides in, the Medals page |
| `src/lab.js` | The Card lab page |
| `src/decor.js` | Decor and keepsakes, and where they stand in each room |
| `src/corner.js` | The display case, the order bench, customers |
| `src/layout.js` | Room sizes and object positions |
| `src/sound.js` | Synthesized sound |
| `src/clutter.js` | Cables, boxes, mugs and notes that grow with the rig |
| `src/cloud.js` | Online saves, browser side |
| `api/`, `server/db.js` | Online saves, board and card trades, server side |

3D rendering uses [three.js](https://threejs.org) r160 (MIT), included in `vendor/`.
