'use strict';
const T = window.__TAURI__, call = T.core.invoke;
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter((k) => k != null)); return e; };
const aria = (e, attrs) => { for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };

let values = {}, info = {}, page = 'display', undos = [], sizes = null;
const TABS = PAGES;

// ---- values ----
const number = (v) => (v === 'off' ? 0 : Number(v));
const same = (k, a, b) => (CATALOG[k].t === 'slider' ? number(a) === number(b) : a === b);
const get = (k) => values[k] ?? CATALOG[k]?.d; // (None: it isn't for this system.)
const changed = (k) => !same(k, get(k), CATALOG[k].d);
const shown = (k, v) => {
  const c = CATALOG[k];
  if (c.t === 'slider') return v === 'off' || (c.d === 'off' && number(v) === 0) ? 'Off' : v + (c.u || '');
  if (c.t === 'key') return v.split('|')[0].trim().replaceAll('+', ' + ');
  return (c.o.find((o) => o[0] === v) || [0, v])[1];
};
const keys = (p) => p[2].flatMap((g) => g[1]);

function take(s) {
  info = s;
  // (Only where the file for it is there.)
  for (const [there, k] of [[s.mfg, '@mfg_unlocker'], [s.keyboard, '@keyboard'], [s.keyboard, '@skip_start'], [s.keyboard, '@mods']]) if (!there && CATALOG[k]) {
    delete CATALOG[k];
    for (const [, , gs] of PAGES) { for (const g of gs) g[1] = g[1].filter((x) => x !== k); gs.splice(0, Infinity, ...gs.filter((g) => g[1].length)); }
  }
  tabs[TABS.findIndex((t) => t[0] === 'mods')].hidden = !s.keyboard;
  // (The screens there are now. Two of the same name are numbered; one that was picked and is gone is still shown.)
  const named = (s.screens || []).map((x) => `${x.name} (${x.width} × ${x.height})`), picked = s.own.filter((o) => !o[0] && o[1] === 'screen').at(-1)?.[2];
  CATALOG['@screen'].o = [['main', 'Main Display'], ...(s.screens || []).map((x, i) => [x.id, named.filter((n) => n === named[i]).length > 1 ? `${i + 1}: ${named[i]}` : named[i]])];
  if (picked && !CATALOG['@screen'].o.some((o) => o[0] === picked)) CATALOG['@screen'].o.push([picked, 'Not Connected']);
  values = {};
  const from = (k, list, sec, name) => { for (const [a, b, v] of list) if (a === sec && b === name) values[k] = v; };
  for (const k in CATALOG) CATALOG[k].s === '@' ? from(k, s.own, '', k.slice(1)) : from(k, s.settings, CATALOG[k].s, k);
}
// One after the other. What is clicked while the answer is on its way isn't overwritten by it: it is asked for again.
let reading = Promise.resolve(), edits = 0;
function reload() {
  reading = reading.then(async () => {
    try {
      for (let s, n = -1; n !== edits;) { n = edits; await writing; s = await call('state'); if (n === edits) take(s); }
    } catch (e) { info = { ...info, trouble: String(e) }; }
    draw();
  });
  return reading;
}

// Everything goes to the file at once. The writes wait for each other.
let writing = Promise.resolve();
function save(map, undo = true) {
  const old = {};
  for (const k in map) if (values[k] === undefined || !same(k, get(k), map[k])) old[k] = get(k);
  if (!Object.keys(old).length) return writing;
  const seen = Object.keys(old).some((k) => !same(k, old[k], map[k]));
  edits++;
  const changes = Object.keys(old).map((k) => ({ section: CATALOG[k].s, key: k.replace('@', ''), value: map[k] }));
  for (const k in old) values[k] = map[k];
  if (undo && seen) undos.push(old);
  draw();
  writing = writing.then(() => call('set_values', { changes })).catch((e) => { undos = undos.filter((u) => u !== old); toast(e); reload(); });
  return writing;
}
function undo() { const last = undos.pop(); if (last) save(last, false); draw(); }

// ---- controls ----
// A control is made once. sync() then moves it to the value there is, so that the move can be seen.
const keyPart = (k, v) => (CATALOG[k].t === 'key' ? v.split('|')[0].trim() : v);
function optionsOf(k) {
  const c = CATALOG[k], now = keyPart(k, get(k));
  return c.o.some((o) => o[0] === now) ? c.o : [...c.o, [now, now]];
}
function kind(k) {
  const c = CATALOG[k], v = get(k);
  if (c.t === 'slider') return 'slider';
  return c.t === 'toggle' && (v === 'on' || v === 'off') ? 'toggle' : 'list ' + optionsOf(k).length + optionsOf(k).at(-1)[0];
}
// The lit part behind the chosen one of a row of buttons. The first time it is simply there.
function glide(box, chosen) {
  let g = box.querySelector(':scope > .glide');
  if (!g) box.prepend(g = el('span', { className: 'glide' }));
  g.style.opacity = chosen ? 1 : 0;
  if (!chosen || !chosen.offsetWidth) return;
  const first = !g.style.width;
  if (first) g.style.transition = 'none';
  g.style.width = chosen.offsetWidth + 'px';
  g.style.transform = `translateX(${chosen.offsetLeft}px)`;
  if (first) { g.offsetWidth; g.style.transition = ''; }
}
function control(k) {
  const c = CATALOG[k], is = kind(k);
  if (is === 'toggle') {
    const b = aria(el('button', { className: 'sw', onclick: () => save({ [k]: get(k) === 'on' ? 'off' : 'on' }) }), { role: 'switch', 'aria-label': c.label });
    b.sync = () => b.setAttribute('aria-checked', get(k) === 'on');
    return b;
  }
  if (is === 'slider') {
    const out = el('output');
    const text = (i) => (c.d === 'off' && Number(i.value) === 0 ? 'off' : String(Number(i.value)));
    const i = aria(el('input', { type: 'range', min: c.min, max: c.max, step: c.step }), { 'aria-label': c.label });
    const at = (v) => { i.style.setProperty('--at', (100 * (i.value - c.min)) / (c.max - c.min) + '%'); out.textContent = shown(k, v); };
    i.oninput = () => at(text(i));
    i.onchange = () => save({ [k]: text(i) });
    const box = el('div', { className: 'slide' }, i, out);
    box.sync = () => { i.value = number(get(k)); at(get(k)); };
    return box;
  }
  // (A shortcut's gamepad half stays as it is.)
  const options = optionsOf(k);
  const set = (x) => { const pad = c.t === 'key' ? get(k).split('|')[1]?.trim() : null; save({ [k]: pad ? `${x} | ${pad}` : x }); };
  if (options.length <= 5 && options.reduce((n, o) => n + o[1].length, 0) < 36) {
    const seg = aria(el('div', { className: 'seg' }), { role: 'radiogroup', 'aria-label': c.label });
    const all = options.map(([x, name]) => aria(el('button', { textContent: name, onclick: () => set(x) }), { role: 'radio' }));
    seg.append(...all);
    seg.onkeydown = (e) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], from = all.indexOf(e.target);
      if (!step || from < 0) return;
      e.preventDefault();
      const to = (from + step + options.length) % options.length;
      set(options[to][0]); all[to].focus();
    };
    seg.sync = () => {
      const now = keyPart(k, get(k));
      all.forEach((b, i) => { const on = options[i][0] === now; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; if (on) glide(seg, b); });
    };
    return seg;
  }
  const s = aria(el('select', { className: 'pick', onchange: () => set(s.value) }), { 'aria-label': c.label });
  for (const [x, name] of options) s.append(el('option', { value: x, textContent: name }));
  s.sync = () => { s.value = keyPart(k, get(k)); };
  return s;
}

// What a setting needs first, if that is not so; or what that one needs in turn.
const lacks = (k) => { const n = CATALOG[k].n; return !n ? null : n[1].includes(get(n[0])) ? lacks(n[0]) : n[2]; };

function row(k) {
  const c = CATALOG[k];
  const back = aria(el('button', { className: 'back', textContent: 'Reset', onclick: () => save({ [k]: c.d }) }), { 'aria-label': `Reset ${c.label}` });
  const why = el('small', { textContent: '' }), ctl = el('div', { className: 'ctl' });
  const e = el('div', { className: 'row' }, el('div', { className: 'name' }, el('span', { textContent: c.label }), why), el('div', { className: 'end' }, back, ctl));
  let is = null;
  e.sync = () => {
    const lack = lacks(k), unmet = !!lack;
    if (lack) why.textContent = lack;
    e.classList.toggle('changed', changed(k)); e.classList.toggle('off', unmet); why.hidden = !unmet;
    if (is !== kind(k)) { is = kind(k); ctl.replaceChildren(control(k)); }
    ctl.firstChild.sync();
  };
  e.dataset.key = k;
  e.onmouseenter = () => about(k);
  e.addEventListener('focusin', () => about(k));
  return e;
}

let told = null, telling = null;
function about(k) {
  if (k !== told) {
    document.querySelector('.row.at')?.classList.remove('at');
    told = k;
  }
  document.querySelector(`.row[data-key="${k}"]`)?.classList.add('at');
  const c = CATALOG[k], a = $('about');
  if (!c || telling === k) return;
  telling = k;
  a.scrollTop = 0;
  a.replaceChildren(el('div', { className: 'told' }, el('b', { textContent: c.label }), el('span', { textContent: `Default: ${shown(k, c.d)}` }), el('p', { textContent: c.desc }), c.c ? el('p', { textContent: c.c }) : null));
}

// ---- pages ----
const gb = (n) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : `${(n / 1e6).toFixed(1)} MB`);
function gamePage() {
  const line = (name, text, ...buttons) => el('div', { className: 'row' }, el('div', { className: 'name' }, el('span', { textContent: name }), text ? el('small', { textContent: text }) : null), el('div', { className: 'buttons' }, ...buttons));
  const b = (name, go) => el('button', { className: 'quiet', textContent: name, onclick: async () => { try { await go(); } catch (e) { toast(e); } } });
  const open = (what) => () => call('open', { what });
  const group = (name, ...rows) => el('section', { className: 'group' }, el('h3', { textContent: name }), el('div', { className: 'rows' }, ...rows));
  return [
    group('Shaders', line('Shader Cache', `${sizes ? `${gb(sizes.shaders)}. ` : ''}Prepare builds missing shaders before you play. Clear deletes them all, if graphics look wrong.`, b('Prepare Shaders', prepare), b('Clear Shader Cache', clearShaders))),
    group('This Launcher', line(`Version ${short(info.version)}`, newer ? `Version ${newer} is ready.` : '', newer ? b('Update', update) : b('Check Now', async () => { if (!(await look())) toast('This is the newest version.', true); }), b('Release Notes', news))),
    group('Game', line('Game Folder', info.game ? info.game.replace(/[\\/][^\\/]*$/, '') : 'Not chosen yet', b('Change', async () => { if (await call('pick_game')) await reload(); })),
      info.stutter ? line('Stutter Fix', 'For stutter every few seconds. NVIDIA cards only. Gives cnf.exe a larger shader heap.', b('Fix Stutter', fixStutter)) : ''),
    info.players ? group('Play Time', ...info.players.list.map((p) => { const t = info.played?.[p.id]; return line(p.name, t ? `Total: ${long(t.total)}. Last time: ${long(t.last)}.` : 'Not played yet.'); })) : '',
    group('Saves', line(info.players?.list.length > 1 ? `CNF Saves: ${playing().name}` : 'CNF Saves', sizes ? gb(sizes.saves) : '', b('Open Folder', open('saves'))),
      line('Backups', 'Back Up makes one now. Restore puts one back.', b('Back Up', async () => toast(await call('backup_saves'), true)), b('Restore', backups), b('Open Backups', open('backups'))),
      line('Saves From Another PC', 'Unpack them into a folder first. Then F11 in the game, System, Import saves, and pick that folder.')),
    group('Folders', line('Photos', 'The photos you save on the phone in the game.', b('Open Folder', open('photos'))), line('Play Folder', info.root, b('Open Folder', open('root'))), line('Logs', 'One for each run.', b('Open Folder', open('logs'))),
      line('Settings and Caches', sizes ? `Textures ${gb(sizes.texture)}, game data ${gb(sizes.data)}` : 'Measuring…', b('Open Folder', open('data')))),
  ];
}
// ---- keys: a click on one, then the new one. What was on that goes to the old one. ----
let bound = null, hearing = null;
const SAY = { CapsLock: 'Caps Lock', PageUp: 'Page Up', PageDown: 'Page Down', LShift: 'Left Shift', RShift: 'Right Shift', LCtrl: 'Left Ctrl', RCtrl: 'Right Ctrl', LAlt: 'Left Alt', RAlt: 'Right Alt', Semicolon: ';', Equals: '=', Comma: ',', Minus: '-', Period: '.', Slash: '/', Grave: '`', LBracket: '[', Backslash: '\\', RBracket: ']', Quote: "'", Left: 'Left Arrow', Right: 'Right Arrow', Up: 'Up Arrow', Down: 'Down Arrow', Mouse3: 'Middle Mouse', Mouse4: 'Mouse 4', Mouse5: 'Mouse 5', NumMul: 'Num *', NumAdd: 'Num +', NumSub: 'Num -', NumDecimal: 'Num .', NumDiv: 'Num /' };
const keyName = (n) => (!n ? 'Changed by Hand' : SAY[n] ?? n.replace(/^Num(\d)$/, 'Num $1'));
async function keysRead() { try { bound = await call('keys_read'); draw(); } catch (e) { toast(e); } }
function deaf() { if (!hearing) return; const b = hearing.button; b.classList.remove('hears'); b.textContent = b.dataset.name; hearing = null; }
function hear(row, label, button) {
  const again = hearing?.button === button;
  deaf();
  if (again) return;
  hearing = { row, label, button }; button.classList.add('hears'); button.textContent = 'Press a Key';
}
async function rebind(key) {
  const { row, label } = hearing, named = `F${key - 111}`;
  deaf();
  // (A shortcut of cnf's own, without a second key held.)
  const taken = Object.keys(CATALOG).find((k) => CATALOG[k].t === 'key' && keyPart(k, get(k)) === named);
  if (taken) return toast(`${named} is CNF's own key: ${CATALOG[taken].label}.`);
  if (named === 'F7' && get('@mods') === 'on') return toast("F7 opens Kerosene's menu.");
  if (named === 'F12' && get('@mods') === 'on' && (await call('mods_read')).menyoo.on) return toast("F12 opens Menyoo's menu.");
  await keysSet(row, label, key);
}
async function keysSet(row, label, key) {
  try {
    const names = await call('keys_set', { row, key });
    if (names) toast(`${label} is on ${keyName(names[1])} now. What ${keyName(names[1])} did is on ${keyName(names[0])}.`, true);
  } catch (e) { toast(e); }
  await keysRead();
}
// (Before anything else hears them. Left and right Shift, Ctrl and Alt are keys of their own in the file.)
const SIDES = { 16: [0xA0, 0xA1], 17: [0xA2, 0xA3], 18: [0xA4, 0xA5] };
addEventListener('keydown', (e) => {
  if (!hearing) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (e.repeat) return;
  if (e.keyCode === 27) return deaf();
  rebind(SIDES[e.keyCode]?.[e.location === 2 ? 1 : 0] ?? e.keyCode);
}, true);
for (const kind of ['mousedown', 'mouseup', 'auxclick']) addEventListener(kind, (e) => {
  if (e.button === 3 || e.button === 4) e.preventDefault();
  if (!hearing || kind !== 'mousedown') return;
  if (e.button === 0) { if (e.target !== hearing.button) deaf(); return; }
  e.preventDefault(); e.stopImmediatePropagation();
  rebind({ 1: 4, 2: 2, 3: 5, 4: 6 }[e.button]);
}, true);
addEventListener('blur', deaf);

function keysPage() {
  if (!bound) return [];
  const sec = (name, ...rows) => el('section', { className: 'group' }, el('h3', { textContent: name }), el('div', { className: 'rows' }, ...rows));
  const line = (label, now, usual, reset, ctl, small) => el('div', { className: `row${now !== usual ? ' changed' : ''}` }, el('div', { className: 'name' }, el('span', { textContent: label }), small ? el('small', { textContent: small }) : null),
    el('div', { className: 'end' }, reset ? aria(el('button', { className: 'back', textContent: 'Reset', onclick: reset }), { 'aria-label': `Reset ${label}` }) : null, el('div', { className: 'ctl' }, ctl)));
  const mouse = (what, label) => {
    const [now, usual] = bound.mouse[what], put = async (value) => { try { await call('keys_mouse', { what, value }); } catch (e) { toast(e); } await keysRead(); };
    if (what === 'invert_y') return line(label, now, usual, () => put(usual), aria(el('button', { className: 'sw', onclick: () => put(now === 'true' ? 'false' : 'true') }), { role: 'switch', 'aria-label': label, 'aria-checked': now === 'true' }));
    const out = el('output'), i = aria(el('input', { type: 'range', min: 0.1, max: Math.max(4, Number(now)), step: 0.05 }), { 'aria-label': label });
    const at = () => { i.style.setProperty('--at', (100 * (i.value - i.min)) / (i.max - i.min) + '%'); out.textContent = `${Number(i.value)}x`; };
    i.value = now; at(); i.oninput = at; i.onchange = () => put(String(Number(i.value)));
    return line(label, Number(now), Number(usual), () => put(usual), el('div', { className: 'slide' }, i, out));
  };
  const key = ({ row, label, key: now, usual }) => {
    const b = aria(el('button', { className: 'quiet bind', textContent: keyName(now), disabled: !now, onclick: () => hear(row, label, b) }), { 'aria-label': `${label}: ${keyName(now)}` });
    b.dataset.name = keyName(now); b.dataset.row = row;
    return line(label, now, usual, now ? () => keysSet(row, label, null) : null, b);
  };
  const b = (name, go) => el('button', { className: 'quiet', textContent: name, onclick: async () => { try { await go(); } catch (e) { toast(e); } } });
  return [
    sec('Mouse', mouse('sensitivity', 'Mouse Speed'), mouse('aim_sensitivity', 'Speed While Aiming'), mouse('vehicle_sensitivity', 'Speed in Vehicles'), mouse('invert_y', 'Invert Up and Down')),
    ...bound.groups.map(([name, rows]) => sec(name, ...rows.map(key))),
    sec('All Keys', el('div', { className: 'row' }, el('div', { className: 'name' }, el('span', { textContent: 'Keys File' }), el('small', { textContent: 'Everything else the keys do. What you save there works right away, even in the game.' })),
      el('div', { className: 'end' }, b('Open File', () => call('open', { what: 'keys' })), b('Reset All Keys', async () => {
        if (!(await ask('Go back to the usual keys?\n\nYour keys and mouse speeds are kept in truekeys-old.ini, in the keyboard folder.'))) return;
        await call('keys_reset'); await keysRead(); toast('The usual keys are back.', true);
      })))),
  ];
}

// ---- mods: Kerosene, Menyoo, which needs it, and what else is in the mods folder ----
let mods = null, kerosene = null, menyoo = null, busy = '', whose = '';
async function modsRead() {
  mods = await call('mods_read'); draw();
  // (Once, and only as the launcher's own updates are.)
  if (get('@check_updates') !== 'on') return;
  if (mods.installed && mods.version && !kerosene) { kerosene = await call('mods_newest', { menyoo: false }).catch(() => null); draw(); }
  if (mods.menyoo.version && !menyoo) { menyoo = await call('mods_newest', { menyoo: true }).catch(() => null); draw(); }
}
// (`go` is given time, and what it says while it works is on the button.)
async function modsDo(name, says, go) {
  whose = name; busy = says; draw();
  try { await writing; await go(); } catch (e) { toast(e); }
  busy = whose = ''; await modsRead().catch(toast);
}
const MODS = {
  Kerosene: { menyoo: false, key: 'F7', text: 'A menu for story mode: vehicles, weapons, teleport, weather, outfits and more. Free, by ACDevkit.', pad: 'RB and D-Pad Left',
    ask: 'While you play, Kerosene asks GitHub and its own website for updates and a list of known bad files. You can turn that off in its menu, in Settings, Advanced.' },
  Menyoo: { menyoo: true, key: 'F12', text: 'Online co-op: each player needs their own PC and game. Free, by joeplenty.', pad: 'RB and D-Pad Down',
    ask: 'It only works while Kerosene is installed and Load Mods is on.\n\nWhen you open its Online page, Windows asks whether CNF may use your network. Playing together needs that. Sessions with a code go through servers that are run for Menyoo, not by this launcher.' },
};
async function modInstall(name) {
  const m = MODS[name], first = !(m.menyoo ? mods.menyoo : mods).installed;
  if (!(await ask(`${first ? `Install ${name}` : `Put the newest ${name} in place`}?\n\nIt is downloaded from its page on GitHub, and your saves are backed up first.${first ? '' : ` Your ${name} settings stay.`}\n\n${m.ask}`))) return;
  await modsDo(name, first ? 'Installing…' : 'Updating…', async () => {
    await call('mods_install', { menyoo: m.menyoo }); if (m.menyoo) menyoo = null; else kerosene = null;
    if (first) { save({ '@mods': 'on' }, false); await writing; }
    toast(first ? `${name} is installed. ${m.key} opens its menu in the game.` : `${name} is up to date.`, true);
  });
}
async function modRemove(name) {
  const m = MODS[name];
  if (!(await ask(`Remove ${name}?\n\nIts settings and your other mods stay in the mods folder.${!m.menyoo && mods.menyoo.on ? ' Menyoo needs Kerosene, so it is turned off.' : ''}`))) return;
  await modsDo(name, 'Removing…', async () => { await call('mods_remove', { menyoo: m.menyoo }); toast(`${name} is removed.`, true); });
}
function modsPage() {
  if (!mods) return [];
  const line = (name, text, ...end) => el('div', { className: 'row' }, el('div', { className: 'name' }, el('span', { textContent: name }), text ? el('small', { textContent: text }) : null), el('div', { className: 'buttons' }, ...end));
  const b = (name, go, of = '', off = false) => { const e = el('button', { className: 'quiet', textContent: name, disabled: !!busy || off, onclick: async () => { try { await go(); } catch (e) { toast(e); } } }); return of ? aria(e, { 'aria-label': `${name} ${of}` }) : e; };
  const group = (name, ...rows) => el('section', { className: 'group' }, el('h3', { textContent: name }), el('div', { className: 'rows' }, ...rows));
  const flip = ([name, on], off = false) => aria(el('button', { className: 'sw', disabled: !!busy || off, onclick: () => modsDo(name, ' ', () => call('mods_switch', { name, on: !on })) }), { role: 'switch', 'aria-label': name, 'aria-checked': on });
  const mod = (name, is, newest) => {
    const m = MODS[name], old = newest && is.version && newest !== is.version, lacks = m.menyoo && !mods.installed;
    const needs = !m.menyoo ? '' : lacks ? ' Needs Kerosene. Install that first.' : get('@mods') !== 'on' ? ' Needs Kerosene and Load Mods, which is off.' : ' Needs Kerosene.';
    const at = is.installed ? `${is.version ? `Version ${is.version}. ` : ''}${old ? `Version ${newest} is ready. ` : ''}${m.key} opens its menu in the game, or ${m.pad} on a controller.` : m.text;
    const does = busy.trim() && whose === name ? [b(busy, () => {})] : is.installed ? [b(old ? 'Update' : 'Reinstall', () => modInstall(name), name, lacks), b('Remove', () => modRemove(name), name)] : [b('Install', () => modInstall(name), name, lacks)];
    return group(name, line(name, at + needs, ...does, b('Website', () => call('open', { what: name.toLowerCase() }), name), ...(m.menyoo && is.installed ? [flip([name, is.on], lacks)] : [])));
  };
  return [
    mod('Kerosene', mods, kerosene), mod('Menyoo', mods.menyoo, menyoo),
    group('Other Mods', ...mods.others.map((m) => line(m[0], '', flip(m))),
      line('Mods Folder', mods.hook ? 'Put .asi mods here. They load with Kerosene.' : 'Install Kerosene first. It brings what loads .asi mods.', b('Open Folder', () => call('open', { what: 'mods' })))),
  ];
}

const long = (s) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return [h && `${h} hr`, m && `${m} min`].filter(Boolean).join(' ') || 'less than a minute'; };

// ---- backups: the list, and putting one back ----
const day = ({ when }) => { const [y, mo, d, h, m, s] = when.match(/\d+/g); return new Date(y, mo - 1, d, h, m, s).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }); };
async function backups() {
  if (!info.players) return toast(info.trouble);
  const all = await call('backups'), mine = info.players.list.length > 1 ? `${playing().name}'s saves` : 'your saves';
  $('backupsfor').textContent = all.length ? `A backup takes the place of ${mine}. Those are backed up first, so you can go back.` : 'There are no backups yet.';
  $('copies').replaceChildren(...(all.length ? [el('div', { className: 'rows' }, ...all.map((c) => el('div', { className: 'row' },
    el('div', { className: 'name' }, el('span', { textContent: day(c) }), el('small', { textContent: [c.who, c.automatic ? 'Automatic' : 'Made by you'].filter(Boolean).join(' · ') })),
    el('div', { className: 'buttons' }, aria(el('button', { className: 'quiet', textContent: 'Restore', onclick: () => restore(c, mine) }), { 'aria-label': `Restore ${day(c)}` })))))] : []));
  if (!$('backups').open) $('backups').showModal();
  $('copies').scrollTop = 0;
}
async function restore(c, mine) {
  $('backups').close();
  const other = info.players.list.length > 1 && c.who && c.who !== playing().name ? `\n\nIts name says "${c.who}", and you are playing as ${playing().name}.` : '';
  if (!(await ask(`Put back the saves from ${day(c)}?\n\nThey take the place of ${mine}, which are backed up first.${other}`))) return;
  try {
    await call('backup_restore', { name: c.name, automatic: c.automatic });
    sizes = await call('sizes'); draw();
    toast(`The saves from ${day(c)} are back.`, true);
  } catch (e) { toast(e); }
}

async function prepare() {
  if (info.problem) return toast(info.problem);
  if (!(await ask(`Build the shaders now?\n\nThe game opens. ${info.keyboard ? '' : 'Press the button on its start screen, then wait. '}When the shaders are ready, it closes by itself.\n\nThe first time can take 10 minutes or more. Later it is quick.`))) return;
  await writing;
  const trouble = await call('shaders_prepare'); if (trouble) toast(trouble);
  info.running = true; info.last = null; draw();
}
async function clearShaders() {
  if (!(await ask('Delete the shader cache?\n\nThe game builds its shaders again, so the next start is as slow as the first one. Saves and settings stay.'))) return;
  await call('shaders_clear');
  sizes = await call('sizes'); draw();
  toast('The shader cache is cleared.', true);
}
async function fixStutter() {
  if (await ask("Only needed if the game stutters every few seconds.\n\nThis sets NVIDIA's shader heap for cnf.exe to 1024 MB in the driver's profiles. Windows will ask for admin rights.")) await call('fix_stutter');
}

// ---- updates: found by themselves or by Check Now, installed only by a click ----
let newer = null;
const short = (v) => (v || '').replace(/^(\d+\.\d+)\.0$/, '$1');
async function look() { newer = await call('update_find'); draw(); return newer; }
async function update() {
  if (!(await ask(`Update the launcher to version ${newer}?\n\nIt closes and opens again by itself. Saves, settings and players stay as they are.`))) return;
  const b = $('update');
  b.disabled = true; b.textContent = 'Updating…';
  try { await writing; await call('update_install'); } catch (e) { toast(e); b.disabled = false; draw(); }
}
$('update').onclick = update;

// Once: the tabs and the presets.
const tabs = TABS.map(([id, name, groups]) => {
  const t = aria(el('button', { textContent: name, onclick: () => go(id) }, groups.length ? el('i') : null), { role: 'tab' });
  t.sync = (on) => { t.setAttribute('aria-selected', on); t.tabIndex = id === page ? 0 : -1; t.classList.toggle('has', groups.some((g) => g[1].some(changed))); };
  return t;
});
$('tabs').append(...tabs);
const presets = Object.keys(PRESETS).map((n) => el('button', { textContent: n, onclick: () => save({ ...PRESETS[n] }) }));
$('presets').append(...presets);

let starting = false; // (Play was pressed, and the game isn't there yet.)
let there = null, word = ''; // (word: what Play is doing before the game is there)
const mineOf = (id) => keys(PAGES.find((x) => x[0] === id)).filter((k) => changed(k) && k !== '@keyboard');
function draw(way = 0) {
  const q = $('search').value.trim().toLowerCase(), only = $('only').checked, list = $('list');
  const all = Object.keys(CATALOG).filter(changed);
  $('count').textContent = all.length || '';
  $('undo').disabled = !undos.length;
  tabs.forEach((t, i) => t.sync(TABS[i][0] === page && !q && !only));
  glide($('tabs'), tabs.find((t) => t.getAttribute('aria-selected') === 'true'));

  const fits = (k, g, p) => (!only || changed(k)) && q.split(/\s+/).every((w) => `${CATALOG[k].label} ${k} ${g} ${p} ${CATALOG[k].desc}`.toLowerCase().includes(w));
  const named = (k) => q.split(/\s+/).every((w) => CATALOG[k].label.toLowerCase().includes(w));
  const p = PAGES.find((x) => x[0] === page);
  let groups = [], mine = [];
  if (q || only) {
    for (const [, name, gs] of PAGES) for (const [g, ks, part = ''] of gs) {
      const hit = ks.filter((k) => fits(k, g, `${name} ${part}`));
      if (hit.length) groups.push([hit.some(named) ? 0 : 1, `${name}: ${g}`, hit]);
    }
    groups = groups.sort((a, b) => a[0] - b[0]).map(([, g, ks]) => [g, ks]);
  } else if (p) { groups = p[2]; mine = mineOf(page); }
  // The rows are made anew only when other ones are to be shown.
  const game = page === 'game' && !q && !only, keyed = page === 'controls' && !q && !only, modded = page === 'mods' && !q && !only, want = JSON.stringify([keyed ? bound : modded ? [mods, kerosene, menyoo, busy, whose, get('@mods')] : game ? [info.game, info.root, info.stutter, info.players, info.played, sizes, newer] : 0, groups, !!q]);
  if (want !== there) {
    const top = list.scrollTop, held = list.contains(document.activeElement) ? document.activeElement.closest('.row')?.dataset.key : null, label = list.contains(document.activeElement) ? document.activeElement.ariaLabel?.split(':')[0] : null;
    // (A key that waits for its new one goes on waiting if its list is only made anew.)
    const still = keyed && hearing;
    there = want; hearing = null;
    // (A tab of several parts: a heading for each, and buttons that go there.)
    const parts = q || only ? [] : [...new Set(groups.map((g) => g[2]).filter(Boolean))], heads = parts.map((t) => aria(el('h2', { className: 'part', textContent: t }), { 'data-part': t }));
    let out = groups.flatMap(([g, ks, part], i) => [...(part && !(q || only) && groups[i - 1]?.[2] !== part ? [heads[parts.indexOf(part)]] : []), group(g, ks)]);
    if (game) out = [...out, ...gamePage()];
    else if (keyed) out = [...out, ...keysPage()];
    else if (modded) out = [...out, ...modsPage()];
    else if (!out.length) out = [el('p', { className: 'none', textContent: q ? 'No setting matches.' : 'Every setting is at its default.' })];
    // (The keys have a reset of their own, so this one stands before them.)
    if (!game && !modded && !q && !only) {
      const last = heads.find((h) => h.textContent === 'Keyboard and Mouse'), reset = el('button', { id: 'resettab', className: 'quiet', textContent: `Reset ${keyed ? 'Controller Settings' : `${p[1]} Tab`}`, onclick: () => save(Object.fromEntries(mineOf(page).map((k) => [k, CATALOG[k].d]))) });
      out.splice(last ? out.indexOf(last) : out.length, 0, reset);
    }
    if (parts.length > 1) out.unshift(aria(el('nav', { className: 'jump' }, ...parts.map((t, i) => el('button', { className: 'quiet', textContent: t, onclick: () => heads[i].scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }) }))), { 'aria-label': 'Parts of This Tab' }));
    list.replaceChildren(...out);
    const waits = still && list.querySelector(`.bind[data-row="${still.row}"]`);
    if (waits) hear(still.row, still.label, waits);
    list.scrollTop = way ? 0 : top;
    if (way) { list.style.setProperty('--way', way * 18 + 'px'); list.classList.remove('enter'); list.offsetWidth; list.classList.add('enter'); }
    else list.classList.remove('enter');
    if (keyed && label && !held) [...list.querySelectorAll('[aria-label]')].find((e) => e.ariaLabel.split(':')[0] === label)?.focus({ preventScroll: true });
    if (held) document.querySelector(`.row[data-key="${held}"]`)?.querySelector('[aria-checked=true], .sw, input, select')?.focus({ preventScroll: true });
  }
  list.querySelectorAll('.row[data-key]').forEach((r) => r.sync());
  if ($('resettab')) $('resettab').classList.toggle('gone', !mine.length);

  const first = list.querySelector('.row[data-key]')?.dataset.key;
  if (first) about(told && list.querySelector(`.row[data-key="${told}"]`) ? told : first);
  else { telling = null; $('about').replaceChildren(el('p', { textContent: page === 'game' ? 'F10 shows the overlay in the game, F11 its settings.' : '' })); }

  const on = Object.keys(PRESETS).find((n) => Object.entries(PRESETS[n]).every(([k, v]) => same(k, get(k), v)));
  $('presetnow').textContent = on ? '' : 'Custom';
  presets.forEach((b) => b.setAttribute('aria-pressed', b.textContent === on));
  glide($('presets'), presets.find((b) => b.textContent === on));
  who();
  $('note').hidden = !info.running;
  $('update').hidden = !newer || !!info.running; $('version').hidden = !$('update').hidden;
  if (!$('update').disabled) $('update').textContent = `Update to v${newer}`;
  if (!info.running) word = '';
  still();
  $('play').disabled = !!info.running || starting;
  $('word').textContent = info.running ? 'Running' : info.problem ? 'Find the Game' : 'Play';
  $('play').classList.toggle('long', !info.running && !!info.problem);
  const bad = !info.running && (info.trouble || info.problem);
  $('status').classList.toggle('bad', !!bad || /exit code/.test(info.last || ''));
  $('status').textContent = info.running ? word || 'Have fun!' : bad || info.last || 'The first start is slow: it converts audio and builds shaders.';
}
function group(name, ks) { return el('section', { className: 'group' }, el('h3', { textContent: name }), el('div', { className: 'rows' }, ...ks.map(row))); }
function go(id) {
  const at = (x) => TABS.findIndex((t) => t[0] === x), way = at(id) < at(page) ? -1 : 1;
  page = id; told = null;
  $('search').value = ''; $('only').checked = false;
  draw(way);
  if (id === 'controls' && info.keyboard) keysRead();
  if (id === 'mods') modsRead().catch(toast);
  if (id === 'game') call('sizes').then((s) => { sizes = s; if (page === 'game') draw(); });
}

// ---- messages ----
let gone;
function toast(text, good = false) {
  const t = $('toast');
  t.textContent = String(text); t.className = good ? 'good' : ''; t.hidden = false; t.offsetWidth; t.classList.add('in');
  clearTimeout(gone); gone = setTimeout(() => t.classList.remove('in'), good ? 4000 : 9000);
}
function ask(text) {
  const d = $('ask');
  d.querySelector('p').textContent = text; d.returnValue = 'no'; d.showModal();
  return new Promise((done) => { d.onclose = () => done(d.returnValue === 'yes'); });
}

// ---- release notes: as on GitHub, but only what is new. Their text is only ever put in as text. ----
const inline = (text) => text.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').split(/(\*\*.+?\*\*|`[^`]+`)/).filter(Boolean)
  .map((t) => (/^\*\*.+\*\*$/.test(t) ? el('b', {}, ...inline(t.slice(2, -2))) : /^`.+`$/.test(t) ? el('code', { textContent: t.slice(1, -1) }) : t));
function written(text) {
  const out = [];
  // (What stands before the first heading is a picture and links; how to install is no news to someone who reads it here.)
  for (const part of text.replace(/\r/g, '').split(/^## /m).slice(1)) {
    const [name, ...rest] = part.split('\n');
    if (/^(Get Started|About This Download)\s*$/.test(name)) continue;
    out.push(el('h4', {}, ...inline(name)));
    for (const block of rest.join('\n').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean)) {
      const lines = block.split('\n'), item = /^(?:[-*]|\d+\.) /;
      if (item.test(block)) {
        const items = lines.reduce((all, l) => { if (item.test(l)) all.push(l.replace(item, '')); else all[all.length - 1] += ` ${l.trim()}`; return all; }, []);
        out.push(el(/^\d/.test(block) ? 'ol' : 'ul', {}, ...items.map((t) => el('li', {}, ...inline(t)))));
      } else if (/^\|/.test(block)) {
        const rows = lines.filter((l) => !/^[|\s:-]+$/.test(l)).map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
        out.push(el('table', {}, ...rows.map((r, i) => el('tr', {}, ...r.map((c) => el(i ? 'td' : 'th', {}, ...inline(c)))))));
      } else out.push(el('p', {}, ...inline(lines.map((l) => l.replace(/^(> ?|#+ )/, '').trim()).join(' '))));
    }
  }
  return out;
}
async function news() {
  const say = (t) => $('notes').replaceChildren(el('p', { textContent: t }));
  say('Loading…'); $('news').showModal();
  try {
    const all = await call('release_notes');
    if (!all.length) return say('There are no release notes yet.');
    $('notes').replaceChildren(...all.map(([version, day, text]) => {
      const mine = short(version) === short(info.version), on = new Date(day);
      return el('section', {}, el('h3', {}, `Version ${short(version)}`, mine ? el('em', { textContent: 'Installed' }) : null, isNaN(on) ? null : el('small', { textContent: on.toLocaleDateString('en-US', { dateStyle: 'long' }) })), ...written(text));
    }));
    $('notes').scrollTop = 0;
  } catch (e) { say(String(e)); }
}

// ---- day, night and New Year's: the player's choice, kept in the play folder's webview data ----
function sky(which) {
  document.body.classList.toggle('night', which !== 'day');
  document.body.classList.toggle('party', which === 'party');
  document.querySelectorAll('[data-sky]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.sky === which));
  glide($('sky'), document.querySelector(`[data-sky=${which}]`));
  localStorage.setItem('sky', which);
}
document.querySelectorAll('[data-sky]').forEach((b) => { b.onclick = () => sky(b.dataset.sky); });
sky(['night', 'party'].find((s) => s === localStorage.getItem('sky')) ?? 'day');

// ---- players: each has their own saves and settings ----
const playing = () => info.players.list.find((p) => p.id === info.players.active);
let editing = null, listed = null;
function who() {
  const b = $('whonow'), m = $('whomenu');
  if (!info.players) { b.disabled = true; menu(false); return; }
  b.querySelector('span').textContent = playing().name;
  b.disabled = !!info.running;
  if (info.running) menu(false);
  if (m.hidden || editing !== null) return;
  // (Made anew only if it changed: a click on it may be under way.)
  const want = JSON.stringify(info.players);
  if (want === listed && m.querySelector('.one')) return;
  listed = want;
  m.replaceChildren(...info.players.list.map((p) => el('div', { className: 'one' },
    aria(el('button', { className: 'name', onclick: () => choose(p.id) }, el('i'), el('span', { textContent: p.name })), { 'aria-pressed': p.id === info.players.active }),
    aria(el('button', { className: 'pen', title: 'Rename', innerHTML: '<svg viewBox="0 0 14 14"><path d="M2 12l.7-3 6.8-6.8 2.3 2.3L5 11.3z"/></svg>', onclick: () => edit(p) }), { 'aria-label': `Rename ${p.name}` }))),
    el('button', { className: 'add', textContent: 'Add Player', onclick: () => edit(null) }),
    el('p', { textContent: 'Everyone has their own saves and settings.' }));
}
function menu(open) {
  editing = null;
  $('whomenu').hidden = !open; $('whonow').setAttribute('aria-expanded', open);
  if (open) who();
}
function edit(p) {
  const box = aria(el('input', { value: p ? p.name : '', maxLength: 16, placeholder: 'Name', spellcheck: false, autocomplete: 'off' }), { 'aria-label': 'Player name' });
  const back = () => { editing = null; who(); };
  let busy = false;
  const form = el('form', { onsubmit: async (e) => {
    e.preventDefault();
    if (busy) return;
    busy = true;
    try {
      if (p) { await call('player_rename', { id: p.id, name: box.value }); await reload(); back(); } else await choose(await call('player_add', { name: box.value }));
    } catch (x) { toast(x); box.focus(); }
    busy = false;
  } }, el('b', { textContent: p ? `Rename ${p.name}` : 'New Player' }), box, el('div', {}, el('button', { type: 'button', className: 'quiet', textContent: 'Cancel', onclick: back }), el('button', { className: 'solid', textContent: p ? 'Save' : 'Add' })));
  editing = p ? p.id : 0;
  $('whomenu').replaceChildren(form);
  box.focus(); box.select();
}
async function choose(id) {
  menu(false);
  if (id === info.players.active) return;
  // (Nothing is changed meanwhile: it would go to the other player's settings.)
  const shut = (on) => { document.querySelector('main').inert = $('desk').inert = on; };
  shut(true);
  await writing;
  try {
    await call('player_choose', { id });
    // (What could be undone was the other player's.)
    undos = []; sizes = null;
    await reload();
    toast(`Now playing as ${playing().name}.`, true);
  } catch (e) { toast(e); await reload(); } finally { shut(false); }
  if (page === 'game') call('sizes').then((s) => { sizes = s; draw(); });
}
$('whonow').onclick = () => menu($('whomenu').hidden);
addEventListener('pointerdown', (e) => { if (!$('whomenu').hidden && !e.target.closest('#who')) menu(false); });
$('who').onkeydown = (e) => { if (e.key === 'Escape') { menu(false); $('whonow').focus(); } };

// ---- rest: no animation at all while the game runs or the window cannot be seen ----
function still() { document.body.classList.toggle('still', !!info.running || document.hidden); }
document.addEventListener('visibilitychange', still);

// ---- start ----
$('play').onclick = async () => {
  if (info.problem) { try { await call('pick_game'); } catch (e) { toast(e); } return reload(); }
  if (starting) return;
  starting = $('play').disabled = true;
  await writing;
  document.body.classList.add('still');
  try { const trouble = await call('play'); if (trouble) toast(trouble); info.running = true; info.last = null; } catch (e) { toast(e); await reload(); }
  starting = false; draw();
};
$('undo').onclick = undo;
$('search').oninput = () => { draw(); $('list').scrollTop = 0; };
$('only').onchange = () => { draw(); $('list').scrollTop = 0; };
$('tabs').onkeydown = (e) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!step) return;
  const seen = TABS.filter((_, i) => !tabs[i].hidden);
  go(seen[(seen.findIndex((t) => t[0] === page) + step + seen.length) % seen.length][0]);
  document.querySelector('#tabs [aria-selected=true]').focus();
};
addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (e.ctrlKey && key === 'f') { e.preventDefault(); $('search').select(); }
  if (e.ctrlKey && key === 'z' && !e.target.matches('input:not([type=range], [type=checkbox])')) { e.preventDefault(); undo(); }
  if (e.key === 'Escape' && document.activeElement === $('search')) { $('search').value = ''; draw(); }
  if (e.key === 'F5' || (e.ctrlKey && key === 'r')) e.preventDefault();
});
addEventListener('contextmenu', (e) => { if (!e.target.matches('input')) e.preventDefault(); });
document.querySelectorAll('[data-win]').forEach((b) => { b.onclick = () => T.window.getCurrentWindow()[b.dataset.win](); });
// The scene follows the pointer a little: the near palms more than the hotel, the sun the least.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
addEventListener('pointermove', (e) => {
  if (calm.matches || info.running) return;
  const s = $('scene').style;
  s.setProperty('--mx', (e.clientX / innerWidth - .5).toFixed(3)); s.setProperty('--my', (e.clientY / innerHeight - .5).toFixed(3));
});
// The launcher grows and shrinks with its window. It is drawn for 1180 x 740.
function fit() {
  const w = innerWidth, h = innerHeight, front = Math.min(h / 740, w * .3 / 304), side = Math.max(1, 1 + (Math.min(h / 740, w / 1180) - 1) * .7);
  const s = document.documentElement.style; s.setProperty('--front', front.toFixed(4)); s.setProperty('--side', side.toFixed(4));
  document.body.classList.toggle('slim', (w - 304 * front) / side < 846);
}
fit();
addEventListener('resize', () => {
  fit();
  glide($('tabs'), $('tabs').querySelector('[aria-selected=true]')); glide($('presets'), $('presets').querySelector('[aria-pressed=true]'));
});
T.event.listen('game', () => reload());
T.event.listen('note', (e) => { word = e.payload; if (info.running) draw(); });
// The game's own menu may have changed the file meanwhile. An open list or a slider in use is not drawn over.
addEventListener('focus', () => writing.then(() => { if (!document.activeElement?.matches('select, input[type=range]')) { reload(); if (page === 'controls' && info.keyboard) keysRead(); if (page === 'mods' && !busy) modsRead().catch(toast); } }));
setInterval(async () => { const r = await call('running').catch(() => info.running); if (r !== info.running) reload(); }, 3000);
reload().then(() => { if (get('@check_updates') === 'on') look().catch(() => {}); });
