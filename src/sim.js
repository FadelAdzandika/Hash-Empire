// Logika murni Hash Empire (tanpa gambar), supaya bisa diuji di node.
(() => {
  const CARD = [null,
    { n: 'Spud', c: 25, h: 1, w: 1 },
    { n: 'Nitro', c: 130, h: 4, w: 2 },
    { n: 'Ember', c: 700, h: 16, w: 4 },
    { n: 'Plasma', c: 4200, h: 64, w: 7, st: 1 },
    { n: 'Quantum', c: 26000, h: 260, w: 12, st: 2 },
    { n: 'Photon', c: 170000, h: 1040, w: 20, st: 3 }];
  // coins to mine: usual price, coins per unit of output (price x yield is always 20), power cost, how far the price drifts
  const COIN = [
    { n: 'Hash', p: 20, y: 1, e: .5, sd: .17, d: 'Average moves and power' },
    { n: 'Pebble', p: .5, y: 40, e: .45, sd: .05, d: 'Hardly moves, light on power' },
    { n: 'Comet', p: 250, y: .08, e: .95, sd: .55, d: 'Wild swings, heavy on power' },
    { n: 'Moth', p: 4, y: 5, e: .6, sd: .07, d: 'High at night, low by day' }], GAIN = 1.5;
  // special cards from mystery boxes: 4 looks of 4. [name, shell, trim, light]
  const SETS = [
    { n: 'Sweet Shop', b: 'Coins sell for 10% more', c: [['Mint Chip', 0x8fdcc0, 0x5a3a2a, '#8fffd9'], ['Bubblegum', 0xf08bb8, 0xfff1f6, '#ff9fd0'], ['Caramel', 0xc27a34, 0xf7dcae, '#ffc06a'], ['Blueberry', 0x4a55b8, 0xcdd3ff, '#8c9bff']] },
    { n: 'Deep Sea', b: 'Cards use 20% less power', c: [['Coral', 0xf26d5b, 0xffd9cc, '#ff8f7a'], ['Kelp', 0x2f6b45, 0xa8d08a, '#7fe08a'], ['Pearl', 0xe9e4da, 0xb9c9d6, '#f3f0ff'], ['Abyss', 0x0f2740, 0x2a9fb8, '#25d5f2']] },
    { n: 'Night Sky', b: '20% more output', c: [['Aurora', 0x1f3f5c, 0x59e0a5, '#5cffb8'], ['Nebula', 0x55307f, 0xf08be0, '#d884ff'], ['Eclipse', 0x17161c, 0xf3a03a, '#ffab3d'], ['Stardust', 0x36416e, 0xe8e4ff, '#c4ccff']] },
    { n: 'Arcade', b: 'Overclock heats up 40% slower', c: [['Pixel', 0x3fae4a, 0xf6e04a, '#b6ff4a'], ['Joystick', 0xd8322e, 0x1d1d22, '#ff4a44'], ['High Score', 0xf2c230, 0x3a2a8c, '#ffe25a'], ['Extra Life', 0xf4f4f4, 0xe8447a, '#ff5c93']] }], ALLB = '25% more output';
  const special = s => { const g = SETS[(s - 1) >> 2]; return { set: (s - 1) >> 2, sn: g.n, n: g.c[(s - 1) % 4][0], shell: g.c[(s - 1) % 4][1], trim: g.c[(s - 1) % 4][2], led: g.c[(s - 1) % 4][3] }; }, look = c => c.s ? c.s + 1 : c.g ? 1 : 0; // look: 0 plain, 1 gold, 2 and up special
  // news comes a little before a price moves. Two sources, one much better than the other. Stories: [coin][0 up, 1 down]
  const SRC = [{ n: 'Coin Ledger', d: 'usually right', p: .9 }, { n: 'Night Owl Forum', d: 'right half the time', p: .5 }], STORY = [
    [['A supermarket chain will take Hash', 'Banks are quietly buying Hash'], ['A big Hash holder plans to sell', 'Hash wallets go down for repairs']],
    [['A mobile game will pay out in Pebble', 'Pebble is coming to 40 more countries'], ['Someone found a bug in Pebble', 'Shops are dropping Pebble']],
    [['A film star keeps posting about Comet', 'Comet fans plan a buying spree'], ['The Comet founder has gone quiet', 'Comet hype is fading fast']],
    [['Night traders are piling into Moth', 'A midnight market opens for Moth'], ['Moth servers need a long nap', 'Night traders are leaving Moth']]];
  // the game calendar: 15 seconds an hour, starting Monday 1 January 2029 at 19:36
  const HOUR = 15, START = 19.6 * HOUR, DN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const date = d => { const t = new Date(Date.UTC(2029, 0, 1 + d)); return { w: t.getUTCDay(), s: DN[t.getUTCDay()] + ' ' + t.getUTCDate() + ' ' + MN[t.getUTCMonth()], y: t.getUTCFullYear() }; };
  const SLOTS = [4, 10, 24, 40], POW = [10, 26, 60, 150, 380, 900, 2700, 7000], POWC = [90, 420, 2400, 14000, 70000, 260000, 4e6],
    COOL = [12, 32, 80, 220, 560, 2700, 7000], COOLC = [110, 650, 5000, 32000, 180000, 3e6], MOVEC = [5000, 260000, 2e7], RACKLC = [1800, 45000], DESKC = [900, 30000], ROBOTC = 6500, SWITCHC = 24000, MISTC = 2500, AUTOC = 1600, WIN = 5e6, STAR = .5, VAN = 60, VAN1 = 20;
  // [title, done?, reward, how to do it]
  const GOALS = [
    ['Open the box by the door', s => s.st.open > 0, 20, 'Aim at the box, then click'],
    ['Install the card', s => s.st.inst > 0, 30, 'Click the rack with the card in hand'],
    ['Plug in the rack', s => s.live() > 0, 30, 'Click the rack to take a cable, then the socket above it'],
    ['Sell your coins', s => s.st.sold > 0, 40, 'Wait a few seconds, then press Q'],
    ['Have 6 cards running', s => s.cards() >= 6, 80, 'Order cards from RigMart on the computer', s => [s.cards(), 6]],
    ['Buy a second rack', s => s.rackN() > 1, 120, 'RigMart, in the Racks section'],
    ['Install cooling', s => s.S.cool > 0, 150, 'RigMart, in Power and cooling'],
    ['Open a mystery box', s => s.st.myst > 0, 250, 'RigMart, at the end of Mining cards'],
    ['Mine a different coin', s => s.st.swap > 0, 400, 'Press C and pick the greenest one'],
    ['Sell at double the usual price', s => s.st.high > 0, 600, 'Switch to a coin that may rise, then hold it'],
    ['Get an S grade', s => s.S.gr.some(g => g > 4), 900, 'Run RigTest on the computer and fix what fails', s => [s.checks().filter(c => c[1]).length, 5]],
    ['Move to the loft', s => s.S.stage > 0, 1500, 'BigSpace on the computer, $5,000', s => [s.S.cash, 5000]],
    ['Hire the technician robot', s => s.S.robot > 0, 2500, 'RigMart, in Automation'],
    ['Install a Plasma card', s => s.has(4), 5000, 'RigMart sells them in the loft'],
    ['Move to the data hall', s => s.S.stage > 1, 40000, 'BigSpace on the computer, $260,000', s => [s.S.cash, 26e4]],
    ['Install a Quantum card', s => s.has(5), 60000, 'RigMart sells them in the data hall'],
    ['Have 100 cards running', s => s.cards() >= 100, 200000, 'Fill 17 racks', s => [s.cards(), 100]],
    ['Earn $5 million in this city', s => s.run() >= WIN, 0, 'Sell coins at a high price', s => [s.run(), WIN]],
    ['Move to the tower', s => s.S.stage > 2, 3e6, 'BigSpace on the computer, $20 million', s => [s.S.cash, 2e7]],
    ['Install a Photon card', s => s.has(6), 5e6, 'RigMart sells them in the tower'],
    ['Have 200 cards running', s => s.cards() >= 200, 1e7, 'Fill 34 racks', s => [s.cards(), 200]]], WING = 18;
  // RigTest: output needed and cash per new grade step in each place
  const NEED = [150, 2500, 20000, 200000], PRIZE = [20, 500, 10000, 150000], STEP = [0, 1, 2, 4, 10], LETTER = ['', 'D', 'C', 'B', 'A', 'S'];
  // people who come to the door for a rig: [name, what they say, what they say when it is done]
  const WHO = [['Otis', 'The kids want to mine something. Keep it simple for them.', 'They will not sleep tonight.'], ['Mara', 'My bakery is cold at four in the morning. A rig would fix that.', 'Warm bread, warm feet.'], ['Felix', 'I lost a bet, so now I have to mine for a year.', 'Best bet I ever lost.'], ['June', 'I run the quiz night. This is the first prize.', 'Somebody is going to be very happy.'], ['Theo', 'It is for my boat. Please do not ask.', 'She floats and she mines.'], ['Ines', 'I read half a book about this and I feel ready.', 'I may even finish the book.'], ['Kai', 'My band needs a new van. This is the plan.', 'Front row for you, any night.'], ['Nora', 'I retired last week and I am already bored.', 'Well, that is my afternoon sorted.']];
  // what the same people say on visits two to five, and the keepsake they bring on the fifth
  const AGAIN = [
    [['The kids want a second one, so they can race.', 'The losing one is called Dad.'], ['They mined enough for a tent. Now they want a bigger tent.', 'We are going camping, all of us.'], ['Their teacher asked for one for the class.', 'You are on the poster at school now.'], ['The class won the science fair. One more, for the head teacher.', 'The kids built this for you.']],
    [['The bakery is warm now. My sister is jealous.', 'She will get the first roll of the day.'], ['I bake at three now, just to hear the fans.', 'Best oven music there is.'], ['I am opening a second shop. It needs a heart.', 'The new shop smells right already.'], ['The second shop is full every morning. Third time lucky?', 'I baked you one that never goes stale.']],
    [['I lost another bet. Do not ask.', 'Double or nothing next week.'], ['I won one! Sadly the prize was a rig without cards.', 'Now it is a prize.'], ['I bet that you can build this before I finish my tea.', 'The tea is still hot. I lose again.'], ['No bet today. I just like having these around.', 'My lucky dice. They never helped me.']],
    [['The quiz winner loved it. Now everybody wants to win.', 'Forty people signed up.'], ['We moved the quiz to a bigger room. Bigger prize, please.', 'The question about you was too easy.'], ['The finals are on Friday and I have nothing on the table.', 'That is what I call a table.'], ['The quiz is on the radio now. They asked who builds the prizes.', 'You get your own cup, for best supporting rig.']],
    [['The boat likes it. She wants another.', 'She sits a little lower now.'], ['I went out past the lighthouse. It mined all the way.', 'The gulls hated the fans.'], ['There is a storm coming and I want company below deck.', 'Four fans and a radio. Cosy.'], ['I am sailing around the bay for a month. One for the trip.', 'I made her small, so you can keep her here.']],
    [['I finished the book. There is a second one.', 'Chapter one already makes sense.'], ['I corrected a mistake in the second book. They wrote back!', 'They want me to write the third.'], ['I am writing the third book and I need something to look at.', 'Chapter four is about this frame.'], ['The book is done. I need one for the launch party.', 'First copy, signed. You are in it.']],
    [['The van runs! Now the van needs a heater.', 'Warm hands play faster.'], ['We wrote a song about fans. The spinning kind.', 'It is mostly humming.'], ['We play the big hall on Saturday. I want lights and noise.', 'You are on the guest list.'], ['The song is number one. Can you believe it?', 'I wrote it on this one. Look after her.']],
    [['My neighbours came to look. Now they are not bored either.', 'We take turns listening to it.'], ['We started a club. We have biscuits and opinions.', 'You are welcome on Tuesdays.'], ['The club has twelve members and one rig. That is a problem.', 'Problem solved. Back to the biscuits.'], ['I have never been this busy. One more, for my sister.', 'I knitted this. It looks like your cat.']]],
    KEEP = ['Toy robot', 'Loaf of bread', 'Lucky dice', 'Quiz cup', 'Little boat', 'Signed book', 'Small guitar', 'Knitted cat'], USUAL = [['The usual, please.', 'Always a pleasure.'], ['I was in the area.', 'See you soon.'], ['You know what I like.', 'Same time next week?']];
  // what people say when you greet them on the street
  const HI = [['The kids say hello.', 'Is it always this loud in there?', 'Nice evening for a walk, or morning. I lost track.'], ['You smell bread? That is me.', 'Try the bakery, I hear it is warm there.', 'I have been up since three.'], ['I bet you were going to say hi.', 'Heads or tails?', 'Never bet against the cat.'], ['Quick question: how many fans on an Ember?', 'Quiz night is on Thursday.', 'You look like someone who knows things.'], ['Wind is turning.', 'She floats, thank you for asking.', 'Watch out for the van.'], ['I am on page two hundred.', 'Did you know there are 24 trading cards?', 'Sorry, I was reading.'], ['Can you hear that hum? B flat.', 'We need a drummer.', 'Nice neon would suit this street.'], ['Lovely day to do nothing.', 'I counted eleven cars today.', 'That cat in the shop runs the place.']];
  // the decor shop: [name, price, look]. The first one in every group comes with the room
  const DECOR = [
    { k: 'paint', n: 'Walls', it: [['Original', 0], ['Sage', 500, 0x7d9a74], ['Ocean', 500, 0x3f7793], ['Blush', 500, 0xd39184], ['Cream', 800, 0xdccfb0], ['Plum', 800, 0x634070], ['Charcoal', 1200, 0x3b4249], ['Gold', 1e6, 0xd39a22]] },
    { k: 'floor', n: 'Floor', it: [['Original', 0], ['Walnut', 700, 0x573a28], ['Ash', 700, 0xb9ad98], ['Terracotta', 900, 0xa8593a], ['Slate', 900, 0x4c5963], ['Mint', 1200, 0x84b39d], ['Marble', 25e4, 0xe6e2da]] },
    { k: 'rug', n: 'Rug', it: [['Original', 0], ['Stripes', 600], ['Checkers', 900], ['Sunset', 1800], ['Night sky', 3500], ['Big cat', 9000], ['Mainboard', 3e4]] },
    { k: 'neon', n: 'Neon sign', it: [['Original', 0], ['Game on', 1500], ['To the moon', 2500], ['Lightning', 4000], ['Cat', 8000], ['Hash Empire', 2e4], ['Crown', 5e5]] },
    { k: 'poster', n: 'Posters', it: [['Original', 0], ['Sweet Shop', 800], ['Deep Sea', 800], ['Night Sky', 800], ['Arcade', 800]] },
    { k: 'seat', n: 'Seats', it: [['None', 0], ['Beanbag', 900], ['Armchair', 2500], ['Egg chair', 9000], ['Arcade machine', 4e4], ['Golden throne', 2.5e6]] },
    { k: 'extra', n: 'Corner', it: [['None', 0], ['Floor lamp', 400], ['Big fern', 700], ['Lava lamp', 3000], ['Fish tank', 25e3], ['Jukebox', 9e4]] }], dgrp = k => DECOR.find(g => g.k === k);
  // house rigs on the board, by total earned
  const RIVALS = [['Potato Pete', 60], ['Basement Bea', 250], ['Fan Noise', 900], ['Cable Cole', 3e3], ['Warm Socks', 9e3], ['Overclock Olga', 3e4], ['The Landlord', 9e4], ['Hash Browns', 28e4], ['Miss Voltage', 8e5], ['Cold Aisle', 2e6], ['Grid Baron', 45e5], ['The House', 1e7], ['Night Shift', 1e8], ['Zero Latency', 1e9], ['Deep Freeze', 1e11], ['Dark Fiber', 1e13]];
  const short = n => { const U = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No']; let i = 0; while (n >= 999.5 && i < U.length - 1) { n /= 1000; i++; } return n >= 1e4 ? n.toExponential(1) + U[i] : +n.toFixed(n < 10 ? 2 : n < 100 ? 1 : 0) + U[i]; };
  // a believable rig for each house player, from what they earned
  const house = i => { const [n, e] = RIVALS[i], stage = e < 5e3 ? 0 : e < 26e4 ? 1 : e < 2e7 ? 2 : 3, lo = [60, 5e3, 26e4, 2e7][stage], hi = [5e3, 26e4, 2e7, 1e11][stage], u = Math.min(1, Math.log(e / lo) / Math.log(hi / lo)), racks = Math.max(1, Math.round(SLOTS[stage] * (.25 + .75 * u))), top = stage ? 2 + stage + Math.round(u) : 1 + Math.round(2 * u); return { name: n, stage, earned: e, grade: 2 + Math.round(3 * u), show: Array.from({ length: Math.min(6, 1 + (i >> 1)) }, (_, k) => (k * 6 + (k * 5 + i * 7) % 6) % 24 + 1), tro: [0, 1, 2, 3].filter(k => k < stage || (k === stage && u > .8)).map(k => 'g' + k), house: 1, dec: Object.fromEntries(DECOR.map((g, k) => [g.k, (i + k) % 3 === 0 ? 0 : (i * 5 + k * 3) % (g.it.length - 1)])), keep: Array.from({ length: i >> 1 }, (_, k) => (k * 3 + i) % 8), rackLv: Math.min(3, stage + 1), desk: Math.min(3, stage + 1), cool: Math.min(6, stage * 2 + 1), robot: stage, tune: 0, racks: Array.from({ length: racks }, (_, r) => ({ c: Array.from({ length: 6 }, (_, j) => r === racks - 1 && j > 3 ? null : { t: Math.max(1, top - ((r * 3 + j * 2 + i) % 5 === 0 ? 1 : 0)), g: (r * 7 + j + i) % 23 === 0 ? 1 : 0, ...((r * 5 + j * 3 + i) % 19 === 7 && { s: 1 + (r * 3 + j + i) % 16 }) }) })) }; };
  const fresh = () => ({ cash: 30, coins: 0, price: 20, stage: 0, racks: [{ p: 0, c: [{ t: 1 }, null, null, null, null, null] }], boxes: [{ k: 'card', t: 1, g: 0, n: 1 }], ways: [], hand: [], pow: 0, cool: 0, rackLv: 1, desk: 1, robot: 0, auto: 0, earned: 0, goal: 0, gr: [0, 0, 0, 0], col: {}, own: [], dec: {}, reg: [0, 0, 0, 0, 0, 0, 0, 0], job: null, news: [], tune: 0, mine: 0, clk: 0, runs: 0, stars: 0, base: 0, cat: null, v: 4 });
  function create(saved, on = () => {}, rnd = Math.random) {
    const S = Object.assign(fresh(), saved || {});
    // two goals were added in version 2, one more in version 3
    if (saved && !(saved.v >= 2)) { const g = saved.goal || 0; S.goal = g + (g >= 2) + (g >= 9); } if (saved && !(saved.v >= 3)) S.goal += S.goal >= 8;
    // version 4 put three goals for the tower before the endless ones, which now start higher
    if (saved && !(saved.v >= 4) && S.goal > WING) S.goal = Math.max(WING, S.goal - 3); S.v = 4; S.gr = [0, 1, 2, 3].map(i => (S.gr || [])[i] || 0);
    if (!COIN[S.mine]) S.mine = 0; if (!Array.isArray(S.px) || S.px.length !== COIN.length || !S.px.every(v => v > 0 && isFinite(v))) { S.px = COIN.map(c => c.p); if (!S.mine && S.price > 0) S.px[0] = S.price; } S.price = S.px[S.mine]; S.ways = Array.isArray(S.ways) ? S.ways.filter(w => w && w.eta >= 0 && w.d > 0 && Array.isArray(w.b)) : []; if (!S.led) S.led = { in: 0, pw: 0 }; { // trading cards: id to how many. The old album had 16 entries in sets of 4; full sets stay full
      const c = {}; for (const k in S.col || {}) if (+k > 0 && +k <= 24 && S.col[k] > 0) c[+k] = Math.floor(S.col[k]); const A = Array.isArray(S.alb) ? S.alb.filter(x => x > 0 && x < 17) : []; for (const x of A) { const g = (x - 1) >> 2, all = [1, 2, 3, 4].every(k => A.includes(g * 4 + k)); for (let j = 1; j <= (all ? 6 : 0); j++) c[g * 6 + j] ||= 1; c[g * 6 + (x - 1) % 4 + 1] ||= 1; } S.col = c; delete S.alb; }
    // open trades with friends: the card is already out of the binder. tk: trades taken from others, inv: offers kept for later
    { const ok = x => x && /^[\w-]{12}$/.test(x.id) && x.give > 0 && x.give <= 24; S.tr = Array.isArray(S.tr) ? S.tr.filter(ok) : []; S.inv = Array.isArray(S.inv) ? S.inv.filter(ok).slice(-5) : []; S.tk = Array.isArray(S.tk) ? S.tk.slice(-40) : []; S.bg = [0, 1, 2, 3].map(i => Math.max((S.bg || [])[i] || 0, S.gr[i] || 0)); const j = S.job; if (!j || !WHO[j.w] || !CARD[j.t] || !(j.n > 0) || !(j.eta > 0) || !(j.pay > 0)) S.job = null; } S.news = Array.isArray(S.news) ? S.news.filter(n => n && n.r && STORY[n.c] && SRC[n.s]).slice(0, 5) : [];
    S.own = Array.isArray(S.own) ? S.own.filter(x => typeof x === 'string' && ((g, i) => g && i > 0 && i < g.it.length)(dgrp(x.split('.')[0]), +x.split('.')[1])) : []; { const d = S.dec && typeof S.dec === 'object' ? S.dec : {}; S.dec = {}; for (const g of DECOR) if (S.own.includes(g.k + '.' + d[g.k])) S.dec[g.k] = +d[g.k]; } S.reg = WHO.map((_, i) => Math.max(0, Math.floor((S.reg || [])[i]) || 0));
    const st = { open: 0, inst: 0, sold: 0, myst: 0, high: 0, swap: 0, trips: 0, smokes: 0, booms: 0, moons: 0 }, hists = COIN.map((c, k) => Array(90).fill(S.px[k]));
    let trip = false, over = 0, oc = 0, ocOn = false, ocLock = 0, temp = 0, ev = null, nx = null, evT = 70, ht = 0, smokeT = 45, robT = 0, autoT = 0, boot = 0, swT = 0, due = 0, jobT = 40; const noise = COIN.map(() => 0);
    const me = { S, st, hists, get hist() { return hists[S.mine]; }, CARD, GOALS };
    const plugged = r => (r.p ?? 2) > 1, live = r => !r.smoke && plugged(r); // p: 0 no cable, 1 power, 2 power and network
    const slots = () => SLOTS[S.stage], rack = () => S.racks;
    const each = f => S.racks.forEach((r, i) => r.c.forEach((c, j) => c && f(c, r, i, j)));
    const hashOf = c => CARD[c.t].h * (c.g ? 4 : c.s ? 2 : 1);
    const done = me.setDone = i => [1, 2, 3, 4, 5, 6].every(k => S.col[i * 6 + k]), thrift = () => done(1) ? .8 : 1; me.got = () => Object.keys(S.col).length;
    const collect = b => { if (!b.s) return; on('special', b); };
    me.cards = () => { let n = 0; each(() => n++); return n; }; me.rackN = () => S.racks.length; me.slots = slots;
    me.has = t => { let v = false; each(c => v = v || c.t >= t); return v; };
    me.load = () => { let w = 0; each((c, r) => { if (live(r)) w += CARD[c.t].w; }); return w * thrift() * (ocOn ? 1.4 : 1); };
    me.hash = () => { if (trip) return 0; let h = 0; each((c, r) => { if (live(r)) h += hashOf(c); }); return h * boost() * (ocOn ? 3 : 1); };
    me.live = () => S.racks.filter(r => live(r) && r.c.some(Boolean)).length;
    // endless part: tuning has no last level, and goals keep coming after the written ones
    const boost = () => (1 + (S.rackLv - 1) * .25) * Math.pow(1.25, S.tune || 0) * (done(2) ? 1.2 : 1) * (me.got() === 24 ? 1.25 : 1) * (1 + STAR * S.stars), calm = () => { let h = 0; each((c, r) => { if (live(r)) h += hashOf(c); }); return h * boost() * .05 * 20 * me.bonus(); };
    me.goal = () => { const n = S.goal - GOALS.length; if (n < 0) return GOALS[S.goal]; const m = n >> 1, pay = Math.round(calm() * 60);
      if (n % 2) return ['Reach tuning level ' + (m + 1) * 3, () => (S.tune || 0) >= (m + 1) * 3, pay, 'RigMart, in the Racks section', () => [S.tune || 0, (m + 1) * 3]];
      const x = [1e8, 2.5e8, 5e8][m % 3] * Math.pow(10, m / 3 | 0); return ['Earn $' + short(x) + ' in this city', () => me.run() >= x, pay, 'Sell coins at a high price', () => [me.run(), x]]; };
    // time away counts at low power: 20 seconds of income plus 0.5% of the time, two minutes at most, so it never skips the game
    me.away = sec => { if (sec > 0) S.ways.forEach(w => w.eta = Math.max(0, w.eta - sec)); if (!(sec > 300) || trip) return 0; const v = Math.floor(calm() * Math.min(120, 20 + sec * .005)); S.cash += v; S.earned += v; return v; };
    me.powCap = () => POW[S.pow]; me.coolCap = () => COOL[S.cool]; me.bonus = () => (1 + (S.desk - 1) * .15) * (done(0) ? 1.1 : 1); 
    // money per second for any coin: what it sells for, and the power it takes. Power is half price at the weekend
    me.coin = () => COIN[S.mine]; me.rel = (k = S.mine) => S.px[k] / COIN[k].p; me.tariff = () => date(me.day()).w % 6 ? 1 : .5; me.time = () => START + S.clk; me.day = () => Math.floor(me.time() / HOUR / 24); me.hour = () => me.time() / HOUR % 24; me.date = () => date(me.day());
    me.power = (k = S.mine) => me.hash() * COIN[k].e * me.tariff() * thrift(); me.rate = (k = S.mine) => me.hash() * GAIN * me.rel(k) * me.bonus() - me.power(k); me.booting = () => boot > 0;
    // switching sells what you hold, then the rigs need four seconds to restart
    me.mine = k => { if (!COIN[k] || k === S.mine) return false; me.sell(); S.mine = k; S.coins = 0; S.price = S.px[k]; boot = 4; swT = 45; st.swap++; on('mine', k); return true; };
    const pay = v => { if (v < .01) return; S.led.pw += v; const r = v - S.cash; S.cash = Math.max(0, S.cash - v); if (r > 0) S.coins = Math.max(0, S.coins - r / (S.price * me.bonus())); on('bill', v); };
    me.hashOf = hashOf; me.info = () => ({ trip, oc, ocOn, ocLock, temp, ev: ev && ev.c === S.mine ? ev.k : null, any: ev && ev.k, evc: ev && ev.c, over });
    me.maxT = () => 3 + S.stage; me.best = () => { let b = 1; each(c => b = Math.max(b, c.t)); return Math.min(b, me.maxT()); };
    const cost = me.cost = k => k.startsWith('card') ? CARD[+k[4]].c : ({ mystery: () => Math.round(CARD[me.best()].c * 1.25), rack: () => S.racks.length >= slots() ? null : Math.round(60 * Math.pow(1.42, Math.min(23, S.racks.length - 1)) * Math.pow(1.15, Math.max(0, S.racks.length - 24)) / 5) * 5, power: () => POWC[S.pow] ?? null, cooler: () => COOLC[S.cool] ?? null, racklv: () => RACKLC[S.rackLv - 1] ?? null, tune: () => Math.round(2e6 * Math.pow(1.4, S.tune || 0)), desk: () => DESKC[S.desk - 1] ?? null, robot: () => S.robot ? null : ROBOTC, autosell: () => S.auto ? null : AUTOC, autoswitch: () => S.swt ? null : SWITCHC, mist: () => S.mist ? null : MISTC, move: () => MOVEC[S.stage] ?? null })[k]();
    me.locked = k => (k.startsWith('card') && (CARD[+k[4]].st || 0) > S.stage) || ((k === 'robot' || k === 'autoswitch') && S.stage < 1) || (k === 'racklv' && S.stage < 1 && S.racks.length < 3) || (k === 'power' && S.pow > 5 && S.stage < 3) || (k === 'cooler' && S.cool > 4 && S.stage < 3) || (k === 'tune' && (S.stage < 2 || S.rackLv < 3));
    const boxN = () => S.boxes.length + S.ways.reduce((a, w) => a + w.b.length, 0);
    // orders ride in a van: whatever is bought while it is on the road joins it. The first ones of a new company come from around the corner
    const load1 = (b, v) => { let w = S.ways[S.ways.length - 1]; if (!w || w.eta < 10) { const d = S.goal < 5 ? VAN1 : VAN; S.ways.push(w = { eta: d, d, v: 0, b: [] }); } w.v += v; const m = b.k === 'card' && w.b.find(x => x.k === 'card' && x.t === b.t && x.n < 6); if (m) m.n++; else w.b.push(b); };
    const joins = t => { const w = S.ways[S.ways.length - 1]; return w && w.eta >= 10 && w.b.some(x => x.k === 'card' && x.t === t && x.n < 6); };
    const drop = () => { const w = S.ways.shift(); S.boxes.push(...w.b); on('deliver', w.b); };
    me.land = () => { while (S.ways.length) drop(); }; // everything at the door now
    me.rushCost = () => { const w = S.ways[0]; return w && w.eta > 6 ? Math.max(5, Math.round(w.v * .15)) : 0; };
    me.rush = () => { const c = me.rushCost(); if (!c || S.cash < c) return false; S.cash -= c; S.ways[0].eta = 5; on('rush', c); return true; };
    me.buy = (k, gift) => { const c = cost(k); if (c === null || me.locked(k) || S.cash < c) { on('no', k); return false; }
      if (k.startsWith('card')) { const t = +k[4]; if (!joins(t) && boxN() >= 8) { on('full'); return false; } load1({ k: 'card', t, g: 0, n: 1 }, c); }
      else if (k === 'mystery') { if (boxN() >= 8) { on('full'); return false; } const m = me.best(), r = rnd(); let t = m, g = 0; if (r < .25) t = Math.max(1, m - 1); else if (r < .37) t = Math.min(6, m + 1); else if (r < .43) g = 1;
        // a special card with twice the output: about one box in three, always in the first one, never three misses in a row
        let s = 0; if (rnd() < .35 || S.pty >= 2 || S.pty === undefined) { s = 1 + Math.floor(rnd() * 16); g = 0; t = Math.max(t, m); } S.pty = s ? 0 : (S.pty || 0) + 1;
        const b = { k: 'mystery', t, g, s, n: 1 }; gift ? S.boxes.push(b) : load1(b, c); }
      else if (k === 'rack') S.racks.push({ p: 0, c: Array(6).fill(null) });
      else if (k === 'power') S.pow++; else if (k === 'cooler') S.cool++; else if (k === 'racklv') S.rackLv++; else if (k === 'tune') S.tune = (S.tune || 0) + 1; else if (k === 'desk') S.desk++; else if (k === 'robot') S.robot = 1; else if (k === 'autosell') S.auto = 1; else if (k === 'autoswitch') S.swt = 1; else if (k === 'mist') S.mist = 1; else if (k === 'move') { S.stage++; }
      S.cash -= c; on('buy', k); return true; };
    me.open = i => { const b = S.boxes[i]; if (!b) return null; const room = 6 - S.hand.length; if (room <= 0) { on('handfull'); return null; } const n = Math.min(room, b.n); for (let j = 0; j < n; j++) S.hand.push({ t: b.t, g: b.g, ...(b.s && { s: b.s }) }); b.n -= n; if (b.n <= 0) S.boxes.splice(i, 1); st.open++; if (b.k === 'mystery') st.myst++; on('open', b, n); collect(b); return b; };
    // satu kartu ke satu rak: isi yang kosong, atau ganti yang lebih lemah
    me.install = i => { const r = S.racks[i]; if (!r || !S.hand.length) return -1; S.hand.sort((a, b) => hashOf(a) - hashOf(b)); const c = S.hand[S.hand.length - 1]; let j = r.c.findIndex(x => !x); if (j < 0) { let w = 0; for (let k = 1; k < 6; k++) if (hashOf(r.c[k]) < hashOf(r.c[w])) w = k; if (hashOf(r.c[w]) >= hashOf(c)) return -1; const back = Math.round(CARD[r.c[w].t].c * .4); S.cash += back; on('swap', i, w, back); j = w; } S.hand.pop(); r.c[j] = c; st.inst++; on('install', i, j, c); return j; };
    me.sell = () => { if (S.coins < .01) return 0; const v = S.coins * S.price * me.bonus(); S.cash += v; S.earned += v; S.led.in += v; S.coins = 0; st.sold++; if (me.rel() > 2) st.high++; on('sell', v); return v; };
    me.reset = () => { if (!trip) return; trip = false; over = 0; on('power', true); };
    me.spray = i => { const r = S.racks[i]; if (!r || !r.smoke) return false; r.smoke = 0; const v = Math.max(5, me.hash() * .05 * 20 * 4); S.cash += v; S.earned += v; on('cooled', i, v); return true; };
    me.oc = v => { ocOn = !!v && !trip && ocLock <= 0; return ocOn; };
    const drift = dt => {
      const sq = Math.sqrt(dt); COIN.forEach((c, k) => { noise[k] += (rnd() - .5) * sq * c.sd * 1.1 - noise[k] * dt * .05; let r = 1 + noise[k] + (k === 2 ? .15 : 0); if (k === 3) r += .8 * Math.cos((me.hour() - 1) / 12 * Math.PI) - .05; r = Math.max(.15, Math.min(2.6, r));
        if (ev && ev.c === k) { const u = ev.t / 20; r = ev.k === 'crash' ? .22 : u < .6 ? 1 + 4 * Math.pow(u / .6, 1.6) : 5 - 4 * ((u - .6) / .4); }
        S.px[k] = Math.max(.1 * c.p, S.px[k] + (r * c.p - S.px[k]) * Math.min(1, dt * 1.6) + (rnd() - .5) * sq * c.p * c.sd * .12); }); S.price = S.px[S.mine]; };
    // three hours of earlier prices, so the charts are never empty; a loaded game ends at its saved price
    { const px = S.px.slice(), own = S.price; for (let i = 0; i < 90; i++) { for (let n = 0; n < 5; n++) drift(.1); hists.forEach((h, k) => h[i] = S.px[k]); } if (saved) { hists.forEach((h, k) => { const m = px[k] / h[89]; for (let i = 0; i < 90; i++) h[i] *= m; }); S.px = px; S.price = own; } }
    me.step = dt => { const load = me.load(), rel = load / me.powCap();
      const h0 = Math.floor(me.time() / HOUR), d0 = me.day(); if (boot > 0) boot -= dt; else { S.coins += me.hash() * .05 * GAIN * COIN[S.mine].y * dt; due += me.power() * dt; }
      S.ways.forEach(w => { if (w.eta > 2.6 && w.eta - dt <= 2.6) on('van'); w.eta -= dt; }); while (S.ways.length && S.ways[0].eta <= 0) drop();
      S.clk += dt; if (Math.floor(me.time() / HOUR) !== h0) { pay(due); due = 0; } if (me.day() !== d0) { S.yd = S.led; S.log = [...(Array.isArray(S.log) ? S.log : []), S.led].slice(-6); S.led = { in: 0, pw: 0 }; on('day', date(d0), S.yd); }
      if (!trip && rel > 1) { over += dt * (.6 + rel); if (over > 9) { trip = true; ocOn = false; st.trips++; on('power', false); } } else over = Math.max(0, over - dt);
      const hr = load / me.coolCap(); temp += ((trip ? 0 : Math.min(1.35, hr * .75)) - temp) * dt * .25;
      if (S.mist) S.racks.forEach((r, i) => { if (r.smoke && (r.smoke = r.smoke + dt) > 4) { r.smoke = 0; on('misted', i); } });
      if (ocLock > 0) ocLock -= dt; if (ocOn) { oc += dt / 7 * (done(3) ? .6 : 1); if (oc >= 1) { oc = 1; ocOn = false; ocLock = 9; st.booms++; const g = S.racks.map((r, i) => i).filter(i => live(S.racks[i]) && S.racks[i].c.some(Boolean)); for (let k = 0; k < 2 && g.length; k++) { const i = g.splice(Math.floor(rnd() * g.length), 1)[0]; S.racks[i].smoke = 1; } on('boom'); } } else oc = Math.max(0, oc - dt / 5);
      // racks only overheat while the cards make more than 80% of the heat the cooling can take
      if (temp > .6) smokeT -= dt * (.8 + (temp - .6) * 7); else smokeT = Math.min(60, smokeT + dt); if (smokeT <= 0 && !trip) { smokeT = 50 + rnd() * 40; const g = S.racks.filter(r => live(r) && r.c.filter(Boolean).length > 1); if (g.length && me.cards() > 3) { const r = g[Math.floor(rnd() * g.length)]; r.smoke = 1; st.smokes++; on('smoke', S.racks.indexOf(r)); } }
      evT -= dt; if (!ev && !nx && evT <= 25) { nx = { k: rnd() < .72 ? 'moon' : 'crash', c: rnd() < .6 ? S.mine : Math.floor(rnd() * COIN.length) }; const u = rnd();
        if (S.goal > 3 && u < .85) { const s = u < .5 ? 0 : 1, ok = rnd() < SRC[s].p, n = { t: Math.floor(me.time() / HOUR), s, c: ok ? nx.c : (nx.c + 1 + Math.floor(rnd() * 3)) % 4, up: ok ? +(nx.k === 'moon') : +(rnd() < .5), x: Math.floor(rnd() * 2), r: 0 }; S.news = [n, ...S.news].slice(0, 5); on('news', n); } }
      if (!ev && nx && evT <= 0) { ev = { k: nx.k, t: 0, c: nx.c }; nx = null; const n = me.news(); if (n) n.r = n.c === ev.c && n.up === +(ev.k === 'moon') ? 1 : 2; if (ev.k === 'moon') st.moons++; on(ev.k, ev.c); }
      if (ev) { ev.t += dt; if (ev.t > (ev.k === 'moon' ? 20 : 12)) { evT = ev.k === 'moon' ? 95 + rnd() * 60 : 40 + rnd() * 40; ev = null; on('evend'); } }
      drift(dt);
      ht += dt; if (ht > .5) { ht = 0; hists.forEach((h, k) => { h.push(S.px[k]); h.shift(); }); }
      if (S.auto) { autoT += dt; if (autoT > 2) { autoT = 0; if (me.rel() >= 1 && (!ev || ev.c !== S.mine || ev.k !== 'moon' || ev.t > 11)) me.sell(); } }
      if (S.swt && !trip) { swT -= dt; if (swT <= 0) { swT = 2; let b = S.mine; COIN.forEach((_, k) => { if (me.rate(k) > me.rate(b)) b = k; }); if (me.rate(b) - me.rate() > me.hash() * .35) me.mine(b); } }
      if (S.robot) { robT += dt; if (robT > 1.1) { robT = 0; me.robotStep(); } }
      if (!S.cat && S.goal > 5) { S.cat = { n: 'Miso', c: Math.floor(rnd() * 4), d: -1, p: 0 }; on('cat'); }
      if (S.job) { if ((S.job.eta -= dt) <= 0) endJob(); } else if (S.goal > 7 && (jobT -= dt) <= 0) newJob();
      const g = me.goal(); if (g[1](me)) { S.goal++; S.cash += g[2]; on('goal', g, S.goal === WING); } };
    // somebody wants a rig: n plain cards of one kind. The pay covers the cards and leaves a profit, and nothing is lost when time runs out
    const newJob = () => { jobT = 30; const st = S.stage; let t = Math.max(1, me.best() - (rnd() < .35 ? 1 : 0)), n = 2 + Math.floor(rnd() * (st + 2)); while (t > 0 && CARD[t].c * n > S.cash * .9) { if (n > 2) n--; else { t--; n = 3; } } if (t < 1) return;
      const seen = WHO.map((_, i) => i).filter(i => S.reg[i] && i !== S.lw), dear = seen.filter(i => S.reg[i] < 5), from = dear.length ? dear : seen; let w = from.length && rnd() < .6 ? from[Math.floor(rnd() * from.length)] : Math.floor(rnd() * WHO.length); if (w === S.lw) w = (w + 1) % WHO.length; S.lw = w; const lv = Math.min(5, S.reg[w]); if (lv > 1 && n < 6 && CARD[t].c * (n + 1) <= S.cash * .9) n++; const c = CARD[t].c * n, v = c + Math.max(c * .5, calm() * 45) * (1 + lv * .15), k = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) - 1)); S.job = { w, t, n, got: 0, pay: Math.ceil(v / k) * k, eta: 90, st: 0 }; on('job', S.job); };
    const endJob = () => { const j = S.job, back = j.got * CARD[j.t].c; S.job = null; jobT = 100 + rnd() * 80; S.cash += back; on('jobend', j, back); };
    me.takeJob = () => { const j = S.job; if (!j || j.st) return false; j.st = 1; j.eta = 240; on('jobon', j); return true; }; me.noJob = () => { if (S.job) endJob(); }; me.jobCost = () => S.job ? CARD[S.job.t].c * S.job.n : 0;
    const fits = c => S.job && S.job.st && S.job.got < S.job.n && c.t === S.job.t && !c.g && !c.s; me.fits = () => S.hand.filter(fits).length;
    const seat = b => { const j = S.job; j.got++; on('fit', j, j.got - 1, b); if (j.got < j.n) return; const c = me.jobCost(); S.job = null; jobT = 150 + rnd() * 90; S.cash += j.pay; S.earned += j.pay - c; S.jobs = (S.jobs || 0) + 1; j.lv = S.reg[j.w]++; const three = j.lv === 2; let id = 0; if (rnd() < .4 || S.jobs === 1 || three) { const q = three || rnd() < .25 ? 1 : 0, ids = []; for (let k = 1; k <= 24; k++) if (rar(k) === q) ids.push(k); id = ids[Math.floor(rnd() * ids.length)]; } on('jobdone', j, id, id ? me.gain1(id) : null); };
    // regulars: the story goes on with every rig, the third brings a rare trading card and the fifth a keepsake
    me.story = (w, lv = S.reg[w]) => lv < 1 ? WHO[w].slice(1) : lv < 5 ? AGAIN[w][lv - 1] : USUAL[(lv + w) % 3]; me.keep = () => S.reg.map((n, i) => n > 4 ? i : -1).filter(i => i >= 0);
    // decor: bought once, then free to swap, and it moves along to every new place and city
    me.owns = (k, i) => !i || S.own.includes(k + '.' + i);
    me.deco = (k, i) => { const g = dgrp(k), it = g && g.it[i]; if (!it) return false; if (!me.owns(k, i)) { if (S.cash < it[1]) { on('no', k); return false; } S.cash -= it[1]; S.own.push(k + '.' + i); } if (i) S.dec[k] = i; else delete S.dec[k]; on('deco', k, i); return true; };
    me.fit = () => { const i = S.hand.findIndex(fits); if (i < 0) return false; S.hand.splice(i, 1); seat(null); return true; };
    // the cat moves in after the second rack. Petting it brings a present once a day
    me.pet = () => { const c = S.cat; if (!c) return null; c.p++; if (c.d === me.day()) return null; c.d = me.day(); if (c.p > 1 && boxN() < 8 && rnd() < .3) { const cash = S.cash; S.cash = Infinity; me.buy('mystery', true); S.cash = cash; return { box: 1 }; } const v = Math.max(25, Math.round(calm() * 15)); S.cash += v; S.earned += v; return { cash: v }; };
    // selling the company: everything goes except the trading cards, the cat, the rank and the stars. One star at $5M, one more for every ten times that
    me.run = () => S.earned - S.base; me.worth = () => me.run() < WIN ? 0 : 1 + Math.floor(Math.log10(me.run() / WIN) + 1e-9); me.cityOf = n => n % 4;
    me.sellUp = () => { const n = me.worth(); if (!n) return 0; const k = { px: S.px, price: S.price, mine: S.mine, clk: S.clk, led: S.led, yd: S.yd, log: S.log, news: S.news, tr: S.tr, tk: S.tk, inv: S.inv, bg: S.bg, show: S.show, jobs: S.jobs, lw: S.lw, own: S.own, dec: S.dec, reg: S.reg, col: S.col, pk: S.pk, pty: S.pty, cat: S.cat, sec: S.sec, at: S.at, earned: S.earned, base: S.earned, stars: S.stars + n, runs: S.runs + 1 }; for (const x in S) delete S[x]; Object.assign(S, fresh(), k, { cash: 200, goal: 4, boxes: [], racks: [{ p: 2, c: [{ t: 1 }, null, null, null, null, null] }] });
      for (const x in st) st[x] = 0; trip = ocOn = false; over = oc = ocLock = temp = boot = due = 0; smokeT = 60; on('sold', n); return n; };
    // packs of three from the card shop: two common, the third may be rare or holo. Five spares buy any missing card
    const rar = id => Math.max(0, (id - 1) % 6 - 3), fin = (f, id) => { const g = (id - 1) / 6 | 0; if (!f.includes(g) && done(g)) f.push(g); };
    me.packCost = () => [0, 30, 150, 800, 5000, 30000, 200000][me.best()]; me.spares = () => Object.values(S.col).reduce((a, n) => a + n - 1, 0);
    me.pack = () => { const c = me.packCost(); if (S.cash < c) { on('no'); return null; } S.cash -= c; const first = !S.pk; S.pk = (S.pk || 0) + 1; const out = [], sets = [], was = [0, 1, 2, 3].map(done), full = me.got() === 24;
      for (let i = 0; i < 3; i++) { const u = rnd(), q = i < 2 ? 0 : first ? 1 : u < .1 ? 2 : u < .4 ? 1 : 0, ids = []; for (let k = 1; k <= 24; k++) if (rar(k) === q && !out.some(o => o.id === k)) ids.push(k); const miss = ids.filter(k => !S.col[k]), from = miss.length && rnd() < .5 ? miss : ids, id = from[Math.floor(rnd() * from.length)]; out.push({ id, fresh: !S.col[id] }); S.col[id] = (S.col[id] || 0) + 1; }
      out.forEach(o => { if (!was[(o.id - 1) / 6 | 0]) fin(sets, o.id); }); on('pack'); return { cards: out, sets, all: !full && me.got() === 24 }; };
    me.trade = id => { if (!(id >= 1 && id <= 24) || S.col[id] || me.spares() < 5) return null; for (let i = 0; i < 5; i++) { const k = Object.keys(S.col).reduce((a, b) => S.col[b] > S.col[a] ? b : a); S.col[k]--; } S.col[id] = 1; const sets = []; fin(sets, id); on('pack'); return { sets, all: me.got() === 24 }; };
    // one card in, with the sets it finishes; one spare out, for a trade with a friend
    me.gain1 = id => { const g = (id - 1) / 6 | 0, was = done(g), full = me.got() === 24, fresh = !S.col[id], sets = []; S.col[id] = (S.col[id] || 0) + 1; if (!was) fin(sets, id); return { id, fresh, sets, all: !full && me.got() === 24 }; };
    me.lose1 = id => { if (!(S.col[id] > 1)) return false; S.col[id]--; return true; };
    // the display case: what the player chose, or else the best six
    me.show = () => { const own = Object.keys(S.col).map(Number); return Array.isArray(S.show) ? S.show.map(k => S.col[k] ? k : 0).slice(0, 6) : own.sort((a, b) => rar(b) - rar(a) || a - b).slice(0, 6); };
    me.tro = () => [...[0, 1, 2, 3].filter(i => S.bg[i] > 4).map(i => 'g' + i), ...(S.stars ? ['star'] : []), ...(me.got() === 24 ? ['all'] : []), ...((S.jobs || 0) > 9 ? ['reg'] : [])];
    me.news = () => S.news[0] && !S.news[0].r ? S.news[0] : null; // the story still waiting to come true
    me.plug = i => { const r = S.racks[i]; if (!r || plugged(r)) return false; r.p = (r.p || 0) + 1; on('plug', i, r.p); return true; };
    // five checks, one grade step each
    me.checks = () => { const idle = !me.live(), empty = S.racks.reduce((a, r) => a + r.c.filter(c => !c).length, 0), loose = S.racks.findIndex(r => !plugged(r)), smoke = S.racks.findIndex(r => r.smoke), pow = me.load() / me.powCap(), heat = me.load() / me.coolCap(), out = Math.round(S.racks.reduce((a, r) => a + r.c.reduce((b, c) => b + (c ? hashOf(c) : 0), 0), 0) * boost()), need = NEED[S.stage];
      return [['Cables', !trip && loose < 0, trip ? 'Reset the breaker' : loose < 0 ? 'Every rack is plugged in' : 'Plug in rack ' + (loose + 1)], ['Racks', !empty, empty ? empty + (empty > 1 ? ' empty slots' : ' empty slot') + ' to fill' : 'Every slot is filled'],
        ['Power', !idle && pow <= .9 && !trip, idle ? 'Nothing is running' : 'Using ' + Math.round(pow * 100) + '% of the panel' + (pow > .9 ? ', needs 90% or less' : '')], ['Heat', !idle && smoke < 0 && heat <= 1, smoke >= 0 ? 'Rack ' + (smoke + 1) + ' is smoking' : idle ? 'Nothing is running' : heat <= 1 ? 'Cooling keeps up' : 'Needs better cooling'], ['Output', out >= need, out.toLocaleString('en-US') + ' of ' + need.toLocaleString('en-US') + ' needed here']]; };
    me.grade = () => Math.max(1, me.checks().filter(c => c[1]).length);
    me.test = () => { const g = me.grade(), old = S.gr[S.stage] || 0, pay = g > old ? (STEP[g - 1] - STEP[Math.max(0, old - 1)]) * PRIZE[S.stage] : 0; if (g > old) S.gr[S.stage] = g; S.bg[S.stage] = Math.max(S.bg[S.stage], g); S.cash += pay; return { g, pay }; };
    me.place = () => 1 + RIVALS.filter(r => r[1] > S.earned).length;
    // what a purchase adds per in-game hour while the coin sits at its usual price; null when it does not add income
    me.gain = k => { let b = 0, low = Infinity; S.racks.forEach(r => r.c.forEach(c => { const h = c ? hashOf(c) : 0; b += h; low = Math.min(low, h); })); const net = (GAIN * me.bonus() - COIN[S.mine].e * me.tariff() * thrift()) * HOUR;
      if (k.startsWith('card')) return Math.max(0, CARD[+k[4]].h - low) * boost() * net; if (k === 'tune') return b * boost() * .25 * net; if (k === 'racklv') return b * boost() / (1 + (S.rackLv - 1) * .25) * .25 * net; if (k === 'desk') return b * boost() * .15 * (done(0) ? 1.1 : 1) * GAIN * HOUR; return null; };
    me.robotStep = () => { const u = S.racks.findIndex(r => !plugged(r)); if (u >= 0) { S.racks[u].p = 2; on('plug', u, 2, true); return; } if (!S.boxes.length) return; { const k = S.boxes.findIndex(b => b.k === 'card' && fits(b)); if (k >= 0) { const b = S.boxes[k]; st.open++; if (--b.n <= 0) S.boxes.splice(k, 1); seat(b); return; } } const b = S.boxes[0], c = { t: b.t, g: b.g, ...(b.s && { s: b.s }) }; let best = -1, bj = -1, bv = hashOf(c); S.racks.forEach((r, i) => r.c.forEach((x, j) => { const v = x ? hashOf(x) : 0; if (v < bv) { bv = v; best = i; bj = j; } })); if (best < 0) return; const old = S.racks[best].c[bj]; if (old) S.cash += Math.round(CARD[old.t].c * .4); S.racks[best].c[bj] = c; st.inst++; st.open++; if (b.k === 'mystery') st.myst++; if (--b.n <= 0) S.boxes.shift(); on('robot', best, bj, c, b); collect(b); };
    return me;
  }
  const api = { create, WHO, KEEP, DECOR, HI, WIN, STAR, date, SETS, ALLB, SRC, STORY, special, look, CARD, COIN, SLOTS, GOALS, POW, MOVEC, RIVALS, LETTER, short, house }; if (typeof window !== 'undefined') window.HESim = api; if (typeof module !== 'undefined') module.exports = api;
})();
