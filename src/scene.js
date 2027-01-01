// The hotel by the beach, drawn from code. .night and .lit show in the night theme. New Year's (.fest) is a picture of its own, in front of both.
(() => {
  const r = (x, y, w, h, f, q = 0, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${f}" ${more}/>`;
  const PL = '#fff6ee', SH = '#f3dccf', MT = '#86d1c1', FL = '#ef6a92', GL = '#4f9fb0';
  const palm = (x, y, h, lean, s) => {
    const tx = x + lean, ty = y - h;
    let d = `<g class="sway"><path d="M${x - 5} ${y}Q${x + lean * .1} ${y - h * .5} ${tx - 2.5} ${ty}H${tx + 2.5}Q${x + lean * .1 + 9} ${y - h * .5} ${x + 6} ${y}Z" fill="#9b6b56"/>`;
    for (const [a, l] of [[-172, 1], [-150, 1.06], [-122, .95], [-94, .82], [-62, .95], [-32, 1.06], [-8, 1]]) {
      const c = Math.cos(a * Math.PI / 180) * s * l, v = Math.sin(a * Math.PI / 180) * s * l, ex = tx + c, ey = ty + v * .45 + s * .42;
      d += `<path d="M${tx} ${ty}Q${tx + c * .5} ${ty + v * .9 - s * .18} ${ex} ${ey}Q${tx + c * .42} ${ty + v * .45 + s * .06} ${tx} ${ty + 4}Z" fill="${a % 4 ? '#1d7f6c' : '#2b9a80'}"/>`;
    }
    return d + '</g>';
  };
  // The sign: one letter a storey, each a tube with a line down its middle.
  const C = 'M31 9Q28 2 18 2Q4 2 4 18V26Q4 42 18 42Q28 42 31 35', N = 'M5 43V2L31 42V1', F = 'M6 43V2H31M6 21H25';
  const sign = (glow) => [C, N, F].map((d, i) => `<g transform="translate(134 ${128 + i * 57})" fill="none" stroke-linejoin="bevel">${glow
    ? `<path d="${d}" stroke="#ff5c93" stroke-width="17" opacity=".35"/><path d="${d}" stroke="#ff7fab" stroke-width="8"/><path d="${d}" stroke="#fff3f7" stroke-width="3"/>`
    : `<path d="${d}" stroke="#d4316b" stroke-width="9"/><path d="${d}" stroke="${PL}" stroke-width="2"/>`}</g>`).join('');
  const windows = (f, lit) => { let o = ''; for (let s = 0; s < 3; s++) for (const x of [32, 68, 206, 242]) if (!lit || (s * 5 + x) % 3) o += r(x, 283 + s * 62, 30, 32, f, 3); return o; };
  let wings = '';
  for (let s = 0; s < 3; s++) { const y = 274 + s * 62; wings += r(18, y, 268, 5, FL, 2.5) + r(24, y + 5, 256, 4, SH); }
  const clouds = (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 20Q2 8 16 10Q22 -4 38 2Q52 -4 58 10Q74 8 76 20Z" fill="#fff" opacity=".8"/>`;
  // ---- New Year's ----
  const now = new Date(), year = now.getFullYear() + (now.getMonth() > 5 ? 1 : 0);
  const burst = (x, y, size, color, tip, wait, every) => {
    let d = `<g class="burst" style="animation-delay:${wait}s;animation-duration:${every}s">`;
    for (let i = 0; i < 24; i++) {
      const a = i * Math.PI / 12 + .1, l = size * (i % 2 ? .68 : 1), at = (k) => `${(x + Math.cos(a) * l * k).toFixed(1)} ${(y + Math.sin(a) * l * k + k * k * size * .1).toFixed(1)}`;
      const [ex, ey] = at(1.1).split(' ');
      d += `<path d="M${at(.3)}L${at(.92)}" stroke="${i % 2 ? tip : color}" stroke-width="1.2" stroke-linecap="round"/><circle cx="${ex}" cy="${ey}" r="1.3" fill="${i % 2 ? color : tip}"/>`;
    }
    return d + `<circle cx="${x}" cy="${y}" r="${size}" fill="url(#flash)" opacity=".3"/><circle cx="${x}" cy="${y}" r="2.4" fill="#fff"/></g>`;
  };
  // A house of its own: black lacquer, ivory and gold, built in steps up to a sunburst.
  const GOLD = 'url(#gold)', INK = '#131019', IVORY = '#f6ecd6';
  const gala = (() => {
    const mid = 152;
    const far = [[-6, 270, 26], [18, 236, 20], [40, 292, 24], [238, 286, 22], [262, 244, 20], [284, 274, 26]].map(([x, y, w], n) => { let o = r(x, y, w, 190, '#17142a', 1); for (let i = 0; i < 15; i++) if ((i * 7 + n * 3) % 4 === 1) o += r(x + 4 + (i % 3) * (w - 10) / 2, y + 10 + Math.floor(i / 3) * 14, 2, 4, '#f3d9a0', 0, 'opacity=".55"'); return o; }).join('');
    // One step of the tower: a gold cornice, gold ribs, lit windows between them.
    let steps = 0;
    const step = (w, y, h, ribs, rows) => {
      const x = mid - w / 2, gap = w / ribs; let o = r(x, y, w, h, INK) + r(x - 3, y, w + 6, 3.5, GOLD) + r(x, y + 6, w, 1, GOLD, 0, 'opacity=".7"');
      for (let i = 0; i <= ribs; i++) o += r(x + i * gap - .75, y + 7, 1.5, h - 7, GOLD, 0, 'opacity=".8"');
      for (let i = 0; i < ribs; i++) for (let k = 0; k < rows; k++) o += r(x + i * gap + gap / 2 - 3, y + 14 + k * 17, 6, 11, (i * 5 + k * 3 + ribs) % 7 === 0 ? '#3a3241' : '#ffe6ae', .5);
      // (The light that runs down the house when the ball lands.)
      return o + `<g class="wave" style="animation-delay:${(.13 * ++steps).toFixed(2)}s">${r(x, y, w, h, '#ffd98a', 0, 'opacity=".55"')}${r(x - 3, y, w + 6, 3.5, '#fff8e2')}</g>`;
    };
    // The crown: three fans, one in the other, and the rays of a sun.
    let crown = '';
    for (const [q, f] of [[35, INK], [25, '#221b26'], [14, '#3a2c1f']]) crown += `<path d="M${mid - q} 158A${q} ${q * 1.25} 0 0 1 ${mid + q} 158Z" fill="${f}" stroke="${GOLD}" stroke-width="2"/>`;
    for (let i = 1; i < 10; i++) { const a = Math.PI * i / 10, c = Math.cos(a), v = Math.sin(a) * 1.25; crown += `<path d="M${(mid + c * 15).toFixed(1)} ${(158 - v * 15).toFixed(1)}L${(mid + c * 34).toFixed(1)} ${(158 - v * 34).toFixed(1)}" stroke="${GOLD}" stroke-width="1.3"/>`; }
    crown += `<path d="M${mid - 9} 158A9 11 0 0 1 ${mid + 9} 158Z" fill="#ffe6ae"/><path d="M${mid - 3} 115L${mid - .8} 26H${mid + .8}L${mid + 3} 115Z" fill="${GOLD}"/>`;
    const letters = [C, N, F].map((d, i) => `<g transform="translate(${mid - 14.5} ${206 + i * 47}) scale(.8)" fill="none" stroke-linejoin="bevel"><path d="${d}" stroke="#ffb93b" stroke-width="15" opacity=".16"/><path d="${d}" stroke="${GOLD}" stroke-width="7.5"/><path d="${d}" stroke="#fffaf0" stroke-width="1.8"/></g>`).join('');
    const text = (t, y, size, gap, f, weight = 400) => `<text x="${mid + gap / 2}" y="${y}" text-anchor="middle" font-family="Bahnschrift, Segoe UI, sans-serif" font-weight="${weight}" font-size="${size}" letter-spacing="${gap}" fill="${f}">${t}</text>`;
    const door = `<path d="M128 472V446A24 24 0 0 1 176 446V472Z" fill="#ffe6ae" stroke="${GOLD}" stroke-width="2.5"/>` + [-60, -30, 0, 30, 60].map((a) => `<path d="M152 446L${(152 + Math.sin(a * Math.PI / 180) * 23).toFixed(1)} ${(446 - Math.cos(a * Math.PI / 180) * 23).toFixed(1)}" stroke="#a9782a" stroke-width="1.3"/>`).join('') + r(128, 445, 48, 1.5, '#a9782a') + r(151.2, 446, 1.6, 26, '#a9782a') + r(139, 446, 1, 26, '#a9782a') + r(164, 446, 1, 26, '#a9782a');
    const tower = crown + `<g class="wave">${crown.replaceAll(GOLD, '#fff3cf').replaceAll(INK, '#c9913a')}</g>` + step(84, 158, 314, 4, 0) + step(118, 196, 276, 6, 11) + step(164, 262, 210, 8, 9) + step(210, 330, 142, 10, 6) + step(252, 398, 74, 12, 3)
      + r(122, 190, 60, 282, INK) + r(122, 190, 60, 160, INK, 0, `stroke="${GOLD}" stroke-width="2"`) + r(126.5, 194.5, 51, 151, 'none', 0, `stroke="${IVORY}" stroke-width=".7" opacity=".6"`) + letters
      + r(110, 358, 84, 38, INK, 0, `stroke="${GOLD}" stroke-width="2"`) + r(113.5, 361.5, 77, 31, 'none', 0, `stroke="${IVORY}" stroke-width=".7" opacity=".6"`) + `<g class="bulb b1">${text(year, 386.5, 27, 4, '#ffb93b', 600).replace('<text', '<text opacity=".35" stroke="#ffb93b" stroke-width="5"')}</g>` + text(year, 386.5, 27, 4, '#ffe9b4', 600)
      + `<g class="wave" style="animation-delay:.8s">${r(104, 352, 96, 50, '#ffcf6b', 6, 'opacity=".3"')}${r(110, 358, 84, 38, INK, 0, 'stroke="#fff8e2" stroke-width="2.5"')}${text(year, 386.5, 27, 4, '#ffc34d', 600).replace('<text', '<text opacity=".75" stroke="#ffc34d" stroke-width="7" stroke-linejoin="round"')}${text(year, 386.5, 27, 4, '#fffdf2', 600)}</g>`
      + r(72, 402, 160, 19, INK, 0, `stroke="${GOLD}" stroke-width="2"`) + text('HAPPY NEW YEAR', 415.7, 11.5, 3, IVORY) + r(80, 421, 144, 3, GOLD)
      + r(104, 424, 96, 48, INK) + [108, 118, 182, 192].map((x) => r(x, 424, 4, 48, GOLD)).join('') + door;
    const ball = `<g class="drop"><circle cx="152" cy="70" r="17" fill="#ffcf6b" opacity=".2"/><circle cx="152" cy="70" r="9" fill="${GOLD}" stroke="#fff3d0" stroke-width="1"/><path d="M143.5 67H160.5M143.5 73H160.5M152 61Q145 70 152 79Q159 70 152 61" fill="none" stroke="#8a5a16" stroke-width=".8"/><circle cx="148.8" cy="66.3" r="1.6" fill="#fff"/></g>`;
    // Where it lands, on top of the crown at 114: a flash, two rings and a fountain of sparks; then two great fireworks.
    let sparks = '';
    for (let i = 0; i < 26; i++) {
      const a = Math.PI * (i + .5) / 26, l = 62 + (i * 37 % 41), c = Math.cos(a) * l, v = Math.sin(a) * l;
      sparks += `<path d="M${(mid + c * .35).toFixed(1)} ${(114 - v * .35).toFixed(1)}Q${(mid + c * .8).toFixed(1)} ${(114 - v * .95).toFixed(1)} ${(mid + c * 1.1).toFixed(1)} ${(114 - v * .8).toFixed(1)}" fill="none" stroke="${i % 3 ? '#f3cf7d' : '#fffaf0'}" stroke-width="1.5" stroke-linecap="round"/><circle cx="${(mid + c * 1.16).toFixed(1)}" cy="${(114 - v * .74).toFixed(1)}" r="1.7" fill="#fff6dc"/>`;
    }
    const landing = `<g class="flash"><circle cx="152" cy="114" r="74" fill="url(#flash)"/></g><g class="ring"><circle cx="152" cy="114" r="66" fill="none" stroke="#fff3cf" stroke-width="2"/></g><g class="ring two"><circle cx="152" cy="114" r="92" fill="none" stroke="#e8c277" stroke-width="1.5"/></g><g class="sparks">${sparks}</g>`;
    const grand = [[58, 168, 74, '#f3cf7d', '#fffaf0', 0], [246, 150, 78, '#fff1cf', '#e9bd62', .45]].map(([x, y, q, c, e, w]) => burst(x, y, q, c, e, w, 14).replace('class="burst"', 'class="grand"')).join('');
    const dust = Array.from({ length: 14 }, (_, i) => `<g class="flake" style="animation-delay:${-(i * 2.37 % 16).toFixed(2)}s;animation-duration:${14 + i % 5}s"><circle cx="${(i * 71 + 13) % 300}" cy="-12" r="${i % 3 ? .9 : 1.5}" fill="#ffe1a0" opacity=".8"/></g>`).join('');
    const shine = [[2, 436, 22], [10, 444, 13], [0, 453, 24], [280, 435, 22], [284, 445, 12], [279, 454, 24]].map(([x, y, w]) => r(x, y, w, 1.5, '#e9c27a', .7, 'opacity=".6"')).join('');
    let floor = r(0, 472, 304, 290, '#0d0b12') + r(0, 472, 304, 2, GOLD);
    for (let i = -7; i <= 7; i++) floor += `<path d="M${mid + i * 20} 474L${mid + i * 46} 560" stroke="#c99a45" stroke-width="1" opacity=".35"/>`;
    // A feathered palm: each tree has its own height, lean, size and fronds [angle, length]. Its lights climb it once the house is lit.
    const royal = (x, y, h, lean, q, fronds, thick, late) => {
      const tx = x + lean, ty = y - h, bx = x + lean * .05, by = y - h * .55;
      const on = (k) => { const u = 1 - k; return [u * u * x + 2 * u * k * bx + k * k * tx, u * u * y + 2 * u * k * by + k * k * ty]; };
      let trunk = `<path d="M${x - thick} ${y}Q${bx - thick * .7} ${by} ${tx - thick * .42} ${ty}H${tx + thick * .42}Q${bx + thick * .9} ${by} ${x + thick} ${y}Z" fill="#40332c"/>`;
      for (let k = .06; k < .97; k += 7 / h) { const [cx, cy] = on(k), w = thick * (1 - .55 * k); trunk += `<path d="M${(cx - w).toFixed(1)} ${cy.toFixed(1)}q${w.toFixed(1)} 2.5 ${(2 * w).toFixed(1)} 0" fill="none" stroke="#6b5542" stroke-width=".8"/>`; }
      const leaves = (dark, light, wide) => fronds.map(([deg, k], n) => {
        const a = deg * Math.PI / 180, l = q * k, ex = tx + Math.cos(a) * l, ey = ty - Math.sin(a) * l * .62 + l * .34, mx = tx + Math.cos(a) * l * .55, my = ty - Math.sin(a) * l * .8 - l * .2;
        let feather = '';
        for (let s = .14; s < 1; s += .065) {
          const u = 1 - s, px = u * u * tx + 2 * u * s * mx + s * s * ex, py = u * u * ty + 2 * u * s * my + s * s * ey;
          let dx = u * (mx - tx) + s * (ex - mx), dy = u * (my - ty) + s * (ey - my); const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m;
          const len = q * .3 * Math.sin(Math.PI * (.18 + s * .78));
          for (const side of [1, -1]) feather += `M${px.toFixed(1)} ${py.toFixed(1)}l${((dx * .75 - dy * side * .7) * len).toFixed(1)} ${((dy * .75 + dx * side * .7) * len + len * .35).toFixed(1)}`;
        }
        return `<path d="${feather}" stroke="${n % 2 ? dark : light}" stroke-width="${wide}" stroke-linecap="round" fill="none"/><path d="M${tx} ${ty}Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" stroke="${light}" stroke-width="1.1" fill="none"/>`;
      }).join('');
      // (Lights wound round the trunk, in four lengths that flare one after the other, from the ground up.)
      const count = Math.round(h / 13), lamps = [[], [], [], []];
      let small = '';
      for (let i = 1; i < count; i++) {
        const k = i / count, [cx, cy] = on(k), px = (cx + (i % 2 ? 1 : -1) * thick * .6 * (1 - .5 * k)).toFixed(1), py = cy.toFixed(1);
        small += `<g class="bulb b${i % 3}"><circle cx="${px}" cy="${py}" r="3.6" fill="#ffdf9c" opacity=".25"/><circle cx="${px}" cy="${py}" r="1.4" fill="#fff1cf"/></g>`;
        lamps[Math.floor(k * 4)].push(`<circle cx="${px}" cy="${py}" r="9" fill="url(#flash)"/><circle cx="${px}" cy="${py}" r="2.3" fill="#fffdf2"/>`);
      }
      const flare = lamps.map((l, i) => `<g class="wave" style="animation-delay:${(late + i * .14).toFixed(2)}s">${l.join('')}</g>`).join('');
      return `<g class="sway">${trunk}${leaves('#123c36', '#21594d', 1.3)}${small}${flare}<g class="wave" style="animation-delay:${(late + .6).toFixed(2)}s"><circle cx="${tx}" cy="${ty}" r="${q * 1.15}" fill="url(#flash)" opacity=".5"/>${leaves('#d9ae55', '#ffe9b4', 1.3)}</g></g>`;
    };
    const palms = royal(271, 520, 92, 9, 27, [[168, .95], [128, .9], [88, .85], [47, .95], [8, 1], [-24, .8], [205, .8]], 3.2, .95)
      + royal(299, 520, 178, -19, 45, [[186, 1], [160, 1.05], [134, .92], [108, .95], [80, .85], [55, .95], [28, 1], [2, .95], [212, .85], [-26, .8]], 5.5, .8)
      + royal(3, 520, 276, 21, 49, [[174, .9], [143, 1], [112, .8], [72, .92], [38, 1.05], [10, .98], [-20, .78], [200, .75]], 5, .8);
    return `<g class="fest"><defs><linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbe7b2"/><stop offset=".5" stop-color="#d9ae55"/><stop offset="1" stop-color="#a87a2c"/></linearGradient><radialGradient id="flash"><stop offset="0" stop-color="#fffdf4"/><stop offset=".3" stop-color="#ffe19a" stop-opacity=".85"/><stop offset="1" stop-color="#ffc65a" stop-opacity="0"/></radialGradient>
      <linearGradient id="midnight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#07060f"/><stop offset=".62" stop-color="#17122b"/><stop offset=".85" stop-color="#3b2845"/><stop offset="1" stop-color="#8d6552"/></linearGradient></defs>
      ${r(0, -200, 304, 680, 'url(#midnight)')}${r(-20, -3000, 344, 2802, '#07060f')}<g class="far">${[[20, 96], [98, 78], [64, 190], [206, 30], [284, 50], [222, 128], [14, 168], [290, 168], [180, 52], [110, 120]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".9" fill="#fff6e0" opacity=".8"/>`).join('')}
      ${burst(54, 134, 46, '#f3cf7d', '#fff3d6', 0, 6.5)}${burst(248, 96, 50, '#fff1cf', '#e9bd62', 2.1, 7)}${burst(262, 204, 28, '#e9bd62', '#fff3d6', 4, 6)}${burst(34, 218, 24, '#e8b49a', '#ffe9dc', 3.2, 6.8)}</g>
      <g class="mid">${far}</g>${r(0, 428, 304, 44, '#100e1d')}${shine}${floor}<g class="far">${grand}</g><g class="hotel">${tower}${landing}${ball}</g>
      <g class="near">${palms}</g>${dust}</g>`;
  })();
  const svg = `<svg viewBox="0 0 304 740" preserveAspectRatio="xMidYMax meet"><defs>
    <linearGradient id="day" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#58bfd0"/><stop offset=".6" stop-color="#c6ebe2"/><stop offset="1" stop-color="#ffe9cf"/></linearGradient>
    <linearGradient id="eve" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16244f"/><stop offset=".7" stop-color="#5b3f80"/><stop offset="1" stop-color="#e8828f"/></linearGradient></defs>
    ${r(0, -200, 304, 680, 'url(#day)')}${r(-20, -3000, 344, 2802, '#58bfd0')}<g class="far"><circle class="sun" cx="246" cy="86" r="30" fill="#ffd774"/></g><g class="mid"><g class="drift">${clouds(10, 62, .9)}</g><g class="drift slow">${clouds(206, 176, .7)}</g></g>
    <g class="night">${r(0, -200, 304, 680, 'url(#eve)')}${r(-20, -3000, 344, 2802, '#16244f')}<g class="far"><circle class="moon" cx="246" cy="86" r="17" fill="#fdeecb"/>${[[30, 40], [84, 90], [60, 150], [215, 34], [280, 150], [236, 190], [20, 210], [110, 24]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3" fill="#fff"/>`).join('')}</g></g>
    ${r(0, 428, 304, 34, '#2fa3a8')}${r(0, 440, 304, 2, '#8fdcd6')}${r(0, 458, 304, 300, '#f4dcb4')}<g class="night">${r(0, 428, 304, 330, '#1a2450', 0, 'opacity=".55"')}</g>
    <g class="hotel">${r(24, 262, 256, 210, PL, 16)}${r(24, 300, 256, 172, PL)}${windows(GL)}${wings}
    ${r(108, 104, 88, 368, SH)}${r(114, 92, 76, 380, PL)}${r(122, 74, 60, 30, MT, 4)}${r(132, 60, 40, 20, PL, 4)}${r(150, 18, 4, 44, '#d4316b')}
    ${r(114, 110, 5, 362, MT)}${r(185, 110, 5, 362, MT)}${sign(false)}
    ${[330, 352, 374].map((y) => `<circle cx="152" cy="${y}" r="7" fill="${GL}" stroke="${FL}" stroke-width="3"/>`).join('')}
    ${r(92, 398, 120, 9, FL, 4.5)}${r(100, 407, 104, 4, SH)}${r(128, 411, 48, 61, GL)}${r(150, 411, 4, 61, PL)}
    <g class="night"><path d="M108 262V104H114V92H122V74H132V60H172V74H182V92H190V104H196V262H264Q280 262 280 278V472H24V278Q24 262 40 262Z" fill="#33306b" opacity=".5"/></g>
    <g class="lit">${windows('#ffd98a', true)}${r(128, 411, 48, 61, '#ffd98a')}${sign(true)}${r(92, 398, 120, 9, '#ff86ad', 4.5)}<circle cx="152" cy="18" r="4" fill="#ff5c5c"/></g></g>
    <g class="near">${palm(16, 520, 236, 14, 54)}${palm(292, 520, 176, -12, 46)}</g>${gala}</svg>`;
  document.getElementById('scene').innerHTML = svg;
})();
