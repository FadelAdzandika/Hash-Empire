// Hash Empire — Chunky two-tone SVG icon library (32x32 viewBox, no emoji)
(() => {
  'use strict';

  const svg = (body) =>
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    body +
    '</svg>';

  // Consistent chunky two-tone palette:
  // Dark graphite stroke #181d22, base slate #39444e / #5d6b76, highlight #d7dfe6, accent per icon
  const INK = '#161b20';
  const BODY = '#4a5661';
  const BODY_DK = '#2c343c';
  const STEEL = '#a7b5c0';
  const CREAM = '#efe4cf';
  const GOLD = '#ffc93c';
  const GOLD_DK = '#d98f1e';
  const ORANGE = '#ff8a3c';
  const MINT = '#43d9a3';
  const DANGER = '#ff4d3d';

  function gpuCard(accent, fans, exotic) {
    let fanSvg = '';
    if (fans === 1) {
      fanSvg =
        `<circle cx="15" cy="16" r="5.2" fill="${BODY_DK}" stroke="${INK}" stroke-width="1.7"/>` +
        `<circle cx="15" cy="16" r="2" fill="${accent}"/>` +
        `<path d="M15 11.5v2.3M15 18.2v2.3M10.5 16h2.3M17.2 16h2.3" stroke="${STEEL}" stroke-width="1.5"/>` +
        `<rect x="22.2" y="11.5" width="3.2" height="9" rx="1" fill="${BODY_DK}"/>` +
        `<path d="M23.8 12.8v6.4" stroke="${accent}" stroke-width="1.6"/>`;
    } else if (fans === 2) {
      fanSvg =
        `<circle cx="11.5" cy="16.2" r="4.1" fill="${BODY_DK}" stroke="${INK}" stroke-width="1.6"/>` +
        `<circle cx="11.5" cy="16.2" r="1.5" fill="${accent}"/>` +
        `<circle cx="21.2" cy="16.2" r="4.1" fill="${BODY_DK}" stroke="${INK}" stroke-width="1.6"/>` +
        `<circle cx="21.2" cy="16.2" r="1.5" fill="${accent}"/>`;
    } else {
      fanSvg =
        `<circle cx="9.6" cy="16.4" r="3" fill="${BODY_DK}" stroke="${INK}" stroke-width="1.5"/>` +
        `<circle cx="9.6" cy="16.4" r="1.1" fill="${accent}"/>` +
        `<circle cx="16.5" cy="16.4" r="3" fill="${BODY_DK}" stroke="${INK}" stroke-width="1.5"/>` +
        `<circle cx="16.5" cy="16.4" r="1.1" fill="${accent}"/>` +
        `<circle cx="23.4" cy="16.4" r="3" fill="${BODY_DK}" stroke="${INK}" stroke-width="1.5"/>` +
        `<circle cx="23.4" cy="16.4" r="1.1" fill="${accent}"/>`;
    }
    const extra = exotic
      ? `<path d="M8 9.2h16M7 22.8h18" stroke="${accent}" stroke-width="2.1"/>` +
        `<path d="M11 6.5h10" stroke="${accent}" stroke-width="2.2"/>`
      : `<path d="M8.5 10.6h15" stroke="${accent}" stroke-width="2"/>`;
    return svg(
      // Bracket + PCIe pins
      `<path d="M4.5 7.5v17.5" stroke="${STEEL}" stroke-width="2.6"/>` +
      `<path d="M9.5 23.8h10.5" stroke="${GOLD}" stroke-width="2.6"/>` +
      // Shroud body
      `<rect x="5.2" y="8.2" width="22.8" height="15.2" rx="3" fill="${BODY}" stroke="${INK}" stroke-width="2"/>` +
      `<path d="M6.5 9.6h20.2v2.4H6.5z" fill="${BODY_DK}"/>` +
      extra +
      fanSvg
    );
  }

  window.HEIcons = {
    card1: gpuCard('#8fd16a', 1, false),
    card2: gpuCard('#38bdf8', 2, false),
    card3: gpuCard('#ff7a2f', 2, true),
    card4: gpuCard('#e858c8', 3, false),
    card5: gpuCard('#7df9ff', 3, true),

    mystery: svg(
      `<path d="M5 11.5L16 6l11 5.5v12.5L16 28.5 5 24V11.5z" fill="#7c5b37" stroke="${INK}" stroke-width="2"/>` +
      `<path d="M5 11.5L16 16.8l11-5.3" fill="#a87c4b" stroke="${INK}" stroke-width="2"/>` +
      `<path d="M16 16.8v11.7" stroke="${INK}" stroke-width="2"/>` +
      `<path d="M10.5 8.8l11 5.3v3.8l-3.2 1.5v-3.8l-11-5.3z" fill="${GOLD}" stroke="${INK}" stroke-width="1.3"/>` +
      `<path d="M9.8 18.2c0-1.3 1.1-2.2 2.4-2.2 1.2 0 2.1.7 2.1 1.7 0 .9-.6 1.4-1.4 1.8-.5.3-.7.6-.7 1.2" stroke="${GOLD}" stroke-width="2.1"/>` +
      `<circle cx="12.2" cy="23.4" r="1.1" fill="${GOLD}"/>`
    ),

    rack: svg(
      `<rect x="5" y="4.5" width="22" height="23" rx="2.5" fill="${BODY_DK}" stroke="${INK}" stroke-width="2"/>` +
      `<path d="M8.5 4.5v23M23.5 4.5v23" stroke="${STEEL}" stroke-width="2"/>` +
      `<rect x="7.5" y="8.5" width="17" height="5.2" rx="1.2" fill="${BODY}" stroke="${INK}" stroke-width="1.6"/>` +
      `<rect x="7.5" y="17.3" width="17" height="5.2" rx="1.2" fill="${BODY}" stroke="${INK}" stroke-width="1.6"/>` +
      `<path d="M10.5 11.1h3M15.2 11.1h2.5M20 11.1h1.5" stroke="${MINT}" stroke-width="2.2"/>` +
      `<path d="M10.5 19.9h3M15.2 19.9h2.5M20 19.9h1.5" stroke="#38bdf8" stroke-width="2.2"/>`
    ),

    cooler: svg(
      `<rect x="4.5" y="4.5" width="23" height="23" rx="4.5" fill="${BODY}" stroke="${INK}" stroke-width="2"/>` +
      `<circle cx="16" cy="16" r="8.6" fill="${BODY_DK}" stroke="${INK}" stroke-width="1.8"/>` +
      `<path d="M16 16c-1-4.2 1.2-7.2 4.2-6.6 1.8.4 1.6 3.5-1 5.2M16 16c4.2-1 7.2 1.2 6.6 4.2-.4 1.8-3.5 1.6-5.2-1M16 16c1 4.2-1.2 7.2-4.2 6.6-1.8-.4-1.6-3.5 1-5.2M16 16c-4.2 1-7.2-1.2-6.6-4.2.4-1.8 3.5-1.6 5.2 1" fill="#7df9ff" stroke="${INK}" stroke-width="1.4"/>` +
      `<circle cx="16" cy="16" r="2.7" fill="${CREAM}" stroke="${INK}" stroke-width="1.6"/>`
    ),

    power: svg(
      `<rect x="6" y="4.5" width="20" height="23" rx="3" fill="${STEEL}" stroke="${INK}" stroke-width="2"/>` +
      `<rect x="9.5" y="8" width="13" height="16" rx="1.6" fill="${BODY_DK}" stroke="${INK}" stroke-width="1.6"/>` +
      `<path d="M17.4 10.2L12.6 16.5h3.5l-1.5 5.3 5-6.6h-3.5l1.3-5z" fill="${GOLD}" stroke="${INK}" stroke-width="1.3"/>` +
      `<circle cx="22.8" cy="7.5" r="1.4" fill="${MINT}"/>`
    ),

    desk: svg(
      `<rect x="5" y="6" width="22" height="13.5" rx="2.5" fill="${BODY_DK}" stroke="${INK}" stroke-width="2"/>` +
      `<rect x="7.5" y="8.4" width="17" height="8.6" rx="1" fill="#233742"/>` +
      `<path d="M9.5 14.8l3.5-3 3.2 2 4.2-4.2" stroke="${MINT}" stroke-width="2.1"/>` +
      `<path d="M16 19.5v4M11 23.5h10" stroke="${STEEL}" stroke-width="2.4"/>` +
      `<path d="M4.5 26.5h23" stroke="#b97f4b" stroke-width="3"/>`
    ),

    robot: svg(
      `<path d="M16 4.5v3.5" stroke="${STEEL}" stroke-width="2.2"/>` +
      `<circle cx="16" cy="4.3" r="1.9" fill="${GOLD}" stroke="${INK}" stroke-width="1.4"/>` +
      `<rect x="6" y="8.5" width="20" height="15.5" rx="4.5" fill="${STEEL}" stroke="${INK}" stroke-width="2"/>` +
      `<rect x="9.2" y="11.8" width="13.6" height="8.4" rx="2.2" fill="${BODY_DK}" stroke="${INK}" stroke-width="1.6"/>` +
      `<circle cx="13" cy="16" r="1.8" fill="#7df9ff"/>` +
      `<circle cx="19" cy="16" r="1.8" fill="#7df9ff"/>` +
      `<path d="M4 14.5v3.5M28 14.5v3.5" stroke="${ORANGE}" stroke-width="2.6"/>` +
      `<path d="M11 24v3.2M21 24v3.2" stroke="${BODY}" stroke-width="3"/>`
    ),

    autosell: svg(
      `<path d="M24.8 12.2A9.5 9.5 0 0 0 8.4 9.5" stroke="${MINT}" stroke-width="2.6"/>` +
      `<path d="M25.5 7.6v5h-5" stroke="${MINT}" stroke-width="2.4"/>` +
      `<path d="M7.2 19.8a9.5 9.5 0 0 0 16.4 2.7" stroke="${MINT}" stroke-width="2.6"/>` +
      `<path d="M6.5 24.4v-5h5" stroke="${MINT}" stroke-width="2.4"/>` +
      `<circle cx="16" cy="16" r="5.6" fill="${GOLD}" stroke="${INK}" stroke-width="1.9"/>` +
      `<path d="M14.2 13.5v5M17.8 13.5v5M14.2 16h3.6" stroke="${INK}" stroke-width="1.8"/>`
    ),

    move: svg(
      `<path d="M5 15.5L16 6.2l11 9.3" stroke="${ORANGE}" stroke-width="2.8"/>` +
      `<path d="M8 14.2v12.3h16V14.2" fill="${BODY}" stroke="${INK}" stroke-width="2"/>` +
      `<path d="M16 23.2v-7.5M12.6 18.8L16 15.4l3.4 3.4" stroke="${GOLD}" stroke-width="2.5"/>`
    ),

    sell: svg(
      `<rect x="4.5" y="9.5" width="23" height="13.5" rx="3" fill="${GOLD}" stroke="${INK}" stroke-width="2"/>` +
      `<rect x="7.5" y="12.2" width="17" height="8" rx="1.6" fill="${GOLD_DK}" stroke="${INK}" stroke-width="1.4"/>` +
      `<circle cx="16" cy="16.2" r="3.1" fill="${CREAM}" stroke="${INK}" stroke-width="1.5"/>` +
      `<path d="M16 14.7v3" stroke="${INK}" stroke-width="1.6"/>` +
      `<path d="M21.5 6.8l4.5-2.3-1.2 4.8" stroke="${MINT}" stroke-width="2.2"/>`
    ),

    coin: svg(
      `<circle cx="16" cy="16" r="11.5" fill="${GOLD}" stroke="${INK}" stroke-width="2.2"/>` +
      `<circle cx="16" cy="16" r="8.4" fill="${GOLD_DK}" stroke="${CREAM}" stroke-width="1.4"/>` +
      `<path d="M12.7 11.4v9.2M19.3 11.4v9.2M12.7 16h6.6" stroke="${CREAM}" stroke-width="2.6"/>`
    ),

    bolt: svg(
      `<path d="M18.2 4L7.8 17.4h7.1L13.5 28l10.7-13.6h-7.1L18.2 4z" fill="${GOLD}" stroke="${INK}" stroke-width="2.1"/>`
    ),

    heat: svg(
      `<path d="M19 17.5V8a3 3 0 0 0-6 0v9.5a5.8 5.8 0 1 0 6 0z" fill="${BODY}" stroke="${INK}" stroke-width="2"/>` +
      `<path d="M16 12v8.2" stroke="${ORANGE}" stroke-width="2.6"/>` +
      `<circle cx="16" cy="22.1" r="3.4" fill="${DANGER}"/>` +
      `<path d="M22.5 9.5h2.5M22.5 13h2" stroke="${CREAM}" stroke-width="1.8"/>`
    ),

    overclock: svg(
      `<path d="M6.2 22.8A11.2 11.2 0 1 1 25.8 22.8" stroke="${ORANGE}" stroke-width="3.2"/>` +
      `<path d="M10.5 23.2h11" stroke="${STEEL}" stroke-width="2.2"/>` +
      `<path d="M16 17.6l5.6-6.2" stroke="${GOLD}" stroke-width="2.8"/>` +
      `<circle cx="16" cy="17.8" r="2.8" fill="${CREAM}" stroke="${INK}" stroke-width="1.8"/>`
    ),

    sound: svg(
      `<path d="M6 12.6h4.5L17 7.5v17l-6.5-5.1H6a1.5 1.5 0 0 1-1.5-1.5v-3.8A1.5 1.5 0 0 1 6 12.6z" fill="${STEEL}" stroke="${INK}" stroke-width="2"/>` +
      `<path d="M21 12.2a5.4 5.4 0 0 1 0 7.6" stroke="${GOLD}" stroke-width="2.3"/>` +
      `<path d="M24.2 9.2a9.4 9.4 0 0 1 0 13.6" stroke="${CREAM}" stroke-width="2.1"/>`
    ),

    full: svg(
      `<path d="M6 12V6h6M26 12V6h-6M6 20v6h6M26 20v6h-6" stroke="${CREAM}" stroke-width="2.8"/>` +
      `<path d="M6.5 6.5l5 5M25.5 6.5l-5 5M6.5 25.5l5-5M25.5 25.5l-5-5" stroke="${GOLD}" stroke-width="2.2"/>`
    )
  };
})();
