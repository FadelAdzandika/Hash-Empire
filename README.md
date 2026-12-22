# Hash Empire

A first-person tycoon game about building a mining rig empire. Start with one card in a bedroom, order parts from the computer on your desk, and grow into a 24-rack data hall. The coin and the market are made up.

## Play

Open `index.html` in a desktop browser. It is one self-contained file, with no install and no network needed. Progress is saved in the browser.

| Input | Action |
| --- | --- |
| Click | Lock the cursor, then use whatever you are looking at |
| WASD | Walk |
| Mouse | Look around |
| Hold Space or right mouse | Overclock |
| Q | Sell coins |
| B | Use the computer |
| Esc | Free the cursor |
| F3 | Show the frame rate |

Touch screens get a joystick and drag-to-look.

## Develop

Needs Node 22 or newer. There are no packages to install.

```
node build.js            # bundle src/ into index.html
node tests/test-sim.js   # economy simulation
node tests/flow.js       # full playthrough in headless Chrome
node tests/ctl.js        # mouse and keyboard controls in headless Chrome
```

The browser tests look for Chrome at its default Windows path. Set `CHROME` to use another one.

| File | Contents |
| --- | --- |
| `src/sim.js` | Economy and rules, no graphics |
| `src/game.js` | Rendering, controls, HUD, in-game computer |
| `src/world.js` | Rooms, lighting, textures |
| `src/models.js` | Racks, cards, props |
| `src/layout.js` | Room sizes and object positions |

3D rendering uses [three.js](https://threejs.org) r160 (MIT), included in `vendor/`.
