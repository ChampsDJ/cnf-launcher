// node tests/run.mjs <launcher> [<cnf.exe stand-in for the real Proton>] : opens the real launcher on a temporary play folder, with a stand-in for cnf.exe, and drives its page.
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs'; import http from 'node:http'; import crypto from 'node:crypto'; import os from 'node:os'; import path from 'node:path';
const here = import.meta.dirname, out = path.join(here, 'out'), linux = process.platform === 'linux', real = process.argv[3]; // (real: a cnf.exe to run under the real Proton)
const running = () => (linux ? execFileSync('ps', ['-eo', 'comm'], { encoding: 'utf8' }) : execFileSync('tasklist', ['/fo', 'csv', '/nh'], { encoding: 'utf8' }));
if (/^"?cnf\.exe/im.test(running())) { console.log('Close CNF first.'); process.exit(2); }
const sleep = (n) => new Promise((r) => setTimeout(r, n));
const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'cnf-launcher-test-'))), root = path.join(base, 'play'), at = (...p) => path.join(root, ...p);
fs.mkdirSync(out, { recursive: true });
for (const d of ['bin', 'data/GameSave/one', '../game', '../appdata']) fs.mkdirSync(at(d), { recursive: true });
fs.writeFileSync(at('data/GameSave/one/save'), 'one'); fs.writeFileSync(at('data/settings.ini'), 'hdr = auto\n');
for (const f of ['game_scarlett_master.exe', 'shaders.rpf']) fs.writeFileSync(at('../game', f), '');
if (real) fs.copyFileSync(real, at('bin/cnf.exe')); else execFileSync('rustc', [path.join(here, 'stand-in.rs'), '-o', at('bin/cnf.exe')], { stdio: 'inherit' });
if (linux) fs.copyFileSync(path.join(here, real ? 'proton-real.sh' : 'proton-stand-in.sh'), at('proton.sh'));
// (A copy of the launcher, as the update at the end replaces it.)
const exe = path.join(base, linux ? 'cnf-launcher' : 'cnf-launcher.exe'); fs.copyFileSync(path.resolve(process.argv[2] ?? path.basename(exe)), exe); fs.chmodSync(exe, 0o755);
const cnfFolder = linux ? path.join(base, 'appdata/cnf/prefix/pfx/drive_c/users/steamuser/AppData/Local/cnf') : path.join(base, 'appdata/cnf'), gameTxt = linux ? path.join(base, 'appdata/cnf/game.txt') : at('data/game.txt');

// What stands in for GitHub: no release at first.
let releases = [], file = Buffer.alloc(0), kero = {}, keroZip = Buffer.alloc(0), meny = {}, menyZip = Buffer.alloc(0);
const hub = http.createServer((q, a) => { if (q.url === '/releases') a.end(JSON.stringify(releases)); else if (q.url === '/file') a.end(file); else if (q.url === '/kerosene') a.end(JSON.stringify(kero)); else if (q.url === '/kerosene.zip') a.end(keroZip); else if (q.url === '/menyoo') a.end(JSON.stringify(meny)); else if (q.url === '/menyoo.zip') a.end(menyZip); else { a.statusCode = 404; a.end(); } });
await new Promise((r) => hub.listen(0, '127.0.0.1', r));
const port = 9377, here2 = `http://127.0.0.1:${hub.address().port}/`;
const env = { ...process.env, CNF_LAUNCHER_ROOT: root, CNF_LAUNCHER_UPDATES: here2, ...(linux ? { XDG_DATA_HOME: path.join(base, 'appdata'), TAURI_WEBVIEW_AUTOMATION: 'true' } : { LOCALAPPDATA: path.join(base, 'appdata'), WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: `--remote-debugging-port=${port}` }) };
if (linux) delete env.LOCALAPPDATA;
// (What systemd is asked, written down: GitHub's machines have nobody logged in to ask it for.)
if (linux) { fs.mkdirSync(path.join(base, 'tools')); fs.writeFileSync(path.join(base, 'tools/systemd-inhibit'), `#!/usr/bin/env bash\necho "$@" >> '${base}/awake.txt'\nwhile [[ $1 == --* ]]; do shift; done\n"$@"\necho over >> '${base}/awake.txt'\n`, { mode: 0o755 }); env.PATH = `${path.join(base, 'tools')}:${env.PATH}`; }
// A folder as cnf is told of it: on Linux it is in Wine's drive Z. And a zip of what is in a folder.
const told = (p) => (linux ? `Z:${p.replaceAll('/', '\\')}` : p), zip = (to, from) => (linux ? execFileSync('python3', ['-m', 'zipfile', '-c', to, ...fs.readdirSync(from)], { cwd: from }) : execFileSync(path.join(process.env.SystemRoot, 'System32/tar.exe'), ['-a', '-cf', to, '-C', from, ...fs.readdirSync(from)]));
const app = linux ? spawn('WebKitWebDriver', [`--port=${port}`], { env, stdio: 'inherit' }) : spawn(exe, [], { env });
const problems = []; let failed = 0, checks = 0;
const check = (ok, what) => { checks++; if (!ok) { failed++; console.log('FAIL', what); } };
// Only what runs from this test's own folder is stopped.
const stop = () => { app.kill(); try { if (linux) execFileSync('pkill', ['-f', `^${base}/`]); else execFileSync('powershell', ['-NoProfile', '-Command', `Get-Process cnf-launcher -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq '${exe}' } | Stop-Process -Force`]); } catch {} };
let ending = false; const end = async (code) => { ending = true; stop(); await sleep(1500); try { fs.rmSync(cnfFolder, { force: true }); fs.rmSync(base, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }); } catch {} process.exit(code); };
process.on('unhandledRejection', (e) => { console.log('FAIL', e); end(1); });
process.on('exit', () => { if (!ending) stop(); });
setTimeout(() => { console.log('FAIL took too long'); end(1); }, 12 * 60_000).unref();

// The launcher's page: through the browser's own tools on Windows, through WebDriver on Linux.
let js, shot, size, cdp, act;
if (linux) {
  const ask = async (way, what, body) => { const r = await (await fetch(`http://127.0.0.1:${port}${way}`, { method: what, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) })).json(); if (r.value?.error) throw new Error(`${way}: ${r.value.error} ${r.value.message}`); return r.value; };
  let session; for (let i = 0; i < 40 && !session; i++) { await sleep(500); try { session = (await ask('/session', 'POST', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: exe, args: [] } } } })).sessionId; } catch (e) { if (i === 39 || !/fetch failed/.test(e)) { console.log('FAIL the launcher did not open.', e); await end(1); } } }
  const s = `/session/${session}`; await ask(`${s}/timeouts`, 'POST', { script: 120000 });
  // (The page allows no eval. So the last statement is given a return, as a script's value would be.)
  const script = (t) => {
    t = t.trim(); if (/^\{[^]*\}$/.test(t)) t = t.slice(1, -1);
    let deep = 0, quote = '', from = 0;
    for (let i = 0; i < t.length; i++) { const c = t[i]; if (quote) { if (c === '\\') i++; else if (c === quote) quote = ''; } else if ('\'"`'.includes(c)) quote = c; else if ('([{'.includes(c)) deep++; else if (')]}'.includes(c)) deep--; else if (c === ';' && !deep && t.slice(i + 1).trim()) from = i + 1; }
    const last = t.slice(from).trim(); return /^(for|if|const|let)\b/.test(last) ? t : `${t.slice(0, from)} return ${last}`;
  };
  act = (actions) => ask(`${s}/actions`, 'POST', { actions });
  js = async (t) => { const r = await ask(`${s}/execute/async`, 'POST', { script: `const done = arguments[arguments.length - 1]; (async () => { ${script(t)} })().then((v) => done({ v: v === undefined ? null : JSON.stringify(v) }), (e) => done({ e: String(e && e.stack || e) }));`, args: [] }); if (r.e) throw new Error(`${t.slice(0, 90)} -> ${r.e}`); return r.v == null ? undefined : JSON.parse(r.v); };
  shot = async (n) => fs.writeFileSync(path.join(out, `linux-${n}.png`), Buffer.from(await ask(`${s}/screenshot`, 'GET'), 'base64'));
  size = async (width, height) => { await ask(`${s}/window/rect`, 'POST', { x: 0, y: 0, width, height }); for (let i = 0; i < 20; i++) { await sleep(100); if (await js('innerWidth') === width && await js('innerHeight') === height) return; } check(false, `the window is ${await js('innerWidth')}x${await js('innerHeight')}, not ${width}x${height}`); };
  await js(`window.__bad = []; addEventListener('error', (e) => __bad.push(e.message)); addEventListener('unhandledrejection', (e) => __bad.push(String(e.reason))); addEventListener('securitypolicyviolation', (e) => __bad.push(e.violatedDirective + ' ' + e.blockedURI)); 1`);
} else {
  let page; for (let i = 0; i < 240 && !page; i++) { await sleep(250); try { page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page'); } catch {} }
  if (!page) { console.log('FAIL the launcher did not open. Its exit code:', app.exitCode); await end(1); }
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
  let id = 0; const wait = {};
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) wait[d.id](d); else if (/exceptionThrown|entryAdded/.test(d.method)) problems.push(JSON.stringify(d.params).slice(0, 400)); };
  cdp = (method, params = {}) => new Promise((r) => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
  js = async (s) => { const r = await cdp('Runtime.evaluate', { expression: s, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(`${s.slice(0, 90)} -> ${r.result.exceptionDetails.exception?.description}`); return r.result.result.value; };
  shot = async (n) => fs.writeFileSync(path.join(out, `${n}.png`), Buffer.from((await cdp('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'));
  size = (width, height) => cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await cdp('Runtime.enable'); await cdp('Log.enable');
  // (The page counts as the one in use, also while the PC is used for something else: a key that is waited for would be given up then.)
  await cdp('Emulation.setFocusEmulationEnabled', { enabled: true });
  ws.onclose = () => { if (!ending) { console.log('FAIL the launcher was closed during the test'); end(1); } };
}
const until = async (s, what, ms = 15000) => { for (const t = Date.now(); Date.now() - t < ms; await sleep(100)) if (await js(s)) return check(true); check(false, `${what} (status: ${await js(`document.querySelector('#status').textContent`)})`); };
const text = (p) => fs.readFileSync(at(p), 'utf8');
const read = (p) => { let s = ''; const o = {}; for (const l of text(p).replace('\ufeff', '').split(/\r?\n/)) { const h = l.match(/^\[(.+)\]/); if (h) s = h[1]; else { const m = l.match(/^(\w+) = (.*)$/); if (m) o[`${s}/${m[1]}`] = m[2]; } } return o; };
for (let i = 0; i < 100 && !(await js(`typeof info !== 'undefined' && !!info.players`)); i++) await sleep(100);
const fits = `(()=>{const o=[],W=innerWidth,H=innerHeight,R=(e)=>e.getBoundingClientRect(),q=(s)=>document.querySelector(s);
const g=R(q('#scene svg')),k=Math.min(g.width/304,g.height/740),m=${linux}?{a:k,d:k,e:g.left+(g.width-304*k)/2,f:g.bottom-740*k}:q('#scene svg').getScreenCTM(),x=(k)=>k*m.a+m.e,f=R(q('#front'));
if(x(0)<f.left-1||x(304)>f.right+1||m.f<-1||Math.abs(740*m.d+m.f-H)>1.5)o.push('scene cut off');
for(const s of ['#sky','#who','#desk','#play','#search','#version','#win','#about','#tabs button:last-child','#undo'])for(const e of document.querySelectorAll(s)){const r=R(e);if(r.left<-1||r.top<-1||r.right>W+1||r.bottom>H+1)o.push(s+' outside');}
for(const e of document.querySelectorAll('#desk, #presets button, #play, #tabs, #list, #about, header'))if(e.scrollWidth>e.clientWidth+1)o.push((e.id||e.className)+' too narrow');
if(R(q('#sky')).right>R(q('#whonow')).left)o.push('theme switch over the player');
for(const e of document.querySelectorAll('.row'))for(const c of e.querySelectorAll('*')){const r=R(c),b=R(e);if(r.width&&(r.right>b.right+1||r.left<b.left-1||r.bottom>b.bottom+1||r.top<b.top-1)){o.push(e.dataset.key+' sticks out');break;}}
const t=[...document.querySelectorAll('#tabs button')].filter((b)=>!b.hidden);for(let i=1;i<t.length;i++)if(R(t[i]).left<R(t[i-1]).right-1)o.push('tabs overlap');
if(document.documentElement.scrollWidth>W||document.documentElement.scrollHeight>H)o.push('page scrolls');return o.join('; ')})()`;
// (On a slow PC, what slides and fades is not where it goes yet after that time. What never ends doesn't count.)
const settled = async (ms) => { await sleep(ms); for (let i = 0; i < 100 && await js(`document.getAnimations().some((a) => a.playState === 'running' && a.effect.getComputedTiming().endTime !== Infinity)`); i++) await sleep(100); };
const ini = 'data/settings.ini';
if (!real) {

// ---- every value of every setting, by its own control, into the file ----
const cat = await js('CATALOG'), pages = await js('TABS.map((t) => t[0])'); let values = 0;
for (const p of pages) {
  await js(`go('${p}')`);
  for (const k of await js(`[...document.querySelectorAll('.row[data-key]')].map((r) => r.dataset.key)`)) {
    const c = cat[k], f = c.s === '@' ? 'launcher.ini' : ini, name = c.s === '@' ? `/${k.slice(1)}` : `${c.s}/${k}`, q = `document.querySelector('.row[data-key="${k}"] .ctl')`;
    for (const v of [...(c.t === 'slider' ? [c.min, c.max, c.min + c.step] : c.o.map((o) => o[0])), c.d]) {
      if (c.t === 'slider') await js(`{const i=${q}.querySelector('input');i.value=${JSON.stringify(v === 'off' ? 0 : v)};i.dispatchEvent(new Event('input'));i.dispatchEvent(new Event('change'));writing}`);
      else if (c.t === 'toggle') await js(`{const b=${q}.querySelector('.sw');if((b.getAttribute('aria-checked')==='true')!==${v === 'on'})b.click();writing}`);
      else await js(`{const s=${q}.querySelector('select'),v=${JSON.stringify(c.t === 'key' ? v.split('|')[0].trim() : v)};if(s){s.value=v;s.dispatchEvent(new Event('change'))}else [...${q}.querySelectorAll('[role=radio]')][CATALOG['${k}'].o.findIndex((o)=>o[0]===v)].click();writing}`);
      const got = (fs.existsSync(at(f)) ? read(f)[name] : undefined) ?? c.d; values++;
      check(c.t === 'slider' ? Math.abs((got === 'off' ? 0 : +got) - (v === 'off' ? 0 : +v)) < 1e-6 : c.t === 'key' ? got.split(' | ')[0] === v.split(' | ')[0] && got.split(' | ')[1] === c.d.split(' | ')[1] : got === v, `${k}: wanted ${v}, file has ${got}`);
    }
  }
}
// ---- the screens: this PC's, two of one name, and a picked one that is gone ----
{
  const pick = `document.querySelector('.row[data-key="@screen"] select')`, names = () => js(`[...${pick}.options].map((o) => o.textContent)`);
  const given = async (screens, own = '') => { await js(`(async () => { await writing; const s = await call('state'); s.screens = ${JSON.stringify(screens)}; ${own ? `s.own.push(['', 'screen', ${JSON.stringify(own)}]);` : ''} take(s); draw(); })()`); };
  const one = (id, name, width, height) => ({ id, name, x: 0, y: 0, width, height, main: false }), two = [one('A#1', 'LG', 2560, 1440), one('B#2', 'AOC', 1920, 1080), one('C#3', 'AOC', 1920, 1080)];
  await js(`go('display')`); check((await js('info.screens')).every((s) => s.id && s.name && s.width > 0), 'this PC\'s screens are read wrong');
  await given(two); check(JSON.stringify(await names()) === JSON.stringify(['Main Display', 'LG (2560 × 1440)', '2: AOC (1920 × 1080)', '3: AOC (1920 × 1080)']), `the screens are shown as ${await names()}`);
  check(await js(`${pick}.value`) === 'main', 'the main display is not the default');
  await js(`${pick}.value = 'B#2'; ${pick}.dispatchEvent(new Event('change')); writing`); check(read('launcher.ini')['/screen'] === 'B#2', 'the picked screen is not kept');
  for (const sky of ['day', 'night', 'party']) { await js(`document.querySelector('[data-sky=${sky}]').click()`); await sleep(200); await shot(`screens-${sky}`); } await js(`document.querySelector('[data-sky=day]').click()`);
  await given([two[0]], 'B#2'); check((await names()).at(-1) === 'Not Connected' && await js(`${pick}.value`) === 'B#2', 'a screen that is gone is not shown as that');
  await js(`save({ '@screen': 'main' }, false); writing`); await js('reload()');
}
console.log(`settings: ${Object.keys(cat).length}, values set and read back: ${values}`);
const presets = await js('PRESETS');
for (const name in presets) {
  await js(`[...document.querySelectorAll('#presets button')].find((b) => b.textContent === '${name}').click(); writing`);
  const f = read(ini); for (const [k, v] of Object.entries(presets[name])) { const got = f[`${cat[k].s}/${k}`] ?? cat[k].d; check(got === v || +got === +v, `${name}: ${k} is ${got}`); }
  check(await js(`document.querySelector('#presets [aria-pressed=true]')?.textContent`) === name, `${name} is not shown as chosen`);
}
await js(`save(Object.fromEntries(Object.keys(CATALOG).map((k) => [k, CATALOG[k].d]))); writing`);
fs.appendFileSync(at(ini), 'stick_calibration = 1, 2\n'); await js('reload()'); await js(`save({ bloom: '0.5' }); writing`);
check(/stick_calibration = 1, 2/.test(text(ini)), 'a line that is not the launcher\'s was lost');

// ---- a file marked by another editor, many changes at once with the page being read anew, and undo ----
fs.writeFileSync(at(ini), '\ufeff[picture]\r\nbloom = 0.5\r\n'); await js('undos = []; reload()');
check(await js(`get('bloom')`) === '0.5', 'a marked file is not read');
await js(`save({ bloom: '0.25', hdr: 'off' }); writing`);
check(text(ini).startsWith('\ufeff') && read(ini)['picture/bloom'] === '0.25' && text(ini).match(/\[picture\]/g).length === 1, 'a marked file is not kept in order');
const quick = await js(`(async () => {
  const ks = Object.keys(CATALOG).filter((k) => k[0] !== '@' && CATALOG[k].t !== 'slider' && CATALOG[k].t !== 'key'), want = {};
  for (let i = 0; i < 400; i++) { const k = ks[(i * 7) % ks.length], o = CATALOG[k].o, v = o[(i * 5 + 1) % o.length][0]; want[k] = v; save({ [k]: v }); if (i % 9 === 0) reload(); if (i % 40 === 0) await new Promise((r) => setTimeout(r, 15)); }
  await writing; await reload(); return Object.entries(want).filter(([k, v]) => get(k) !== v).map((x) => x[0]); })()`);
check(!quick.length, `lost while clicking fast: ${quick}`);
await js(`(async () => { while (undos.length) undo(); await writing; await reload(); })()`);
check(await js(`get('bloom')`) === '0.5', 'undo does not lead back to the start');
await js(`save(PRESETS['Series X']); writing`); await js(`undos = []; save(PRESETS['Series X']); writing`);
check(await js(`document.querySelector('#undo').disabled`), 'Undo is offered where nothing changed');
console.log('fast clicks and undo: checked');

// ---- nothing moves with the pointer ----
for (const [w, h] of [[1180, 740], [1020, 640]]) {
  await size(w, h); await sleep(400);
  const moved = await js(`(()=>{const out=[];for(const [id] of TABS){go(id);document.getElementById('list').classList.remove('enter');const at=()=>JSON.stringify([...document.querySelectorAll('.row,#tabs button,#play,#about,.ctl>*')].map((e)=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)}));const first=at();for(const k of [...document.querySelectorAll('.row[data-key]')].map((r)=>r.dataset.key)){document.querySelector('[data-key="'+k+'"]').dispatchEvent(new MouseEvent('mouseenter'));if(at()!==first)out.push(k)}}return out})()`);
  check(!moved.length, `moved at ${w}x${h}: ${moved}`);
}
console.log('hover: checked');

// ---- window sizes and themes ----
await js(`go('display')`);
for (const [w, h] of [[1020, 540], [1097, 570], [1020, 640], [1180, 740], [1600, 900], [1920, 1032], [2560, 1392], [3440, 1392], [1020, 1392]]) {
  await size(w, h);
  for (const n of ['day', 'night', 'party']) { await js(`document.querySelector('[data-sky=${n}]').click()`); await settled(700); const r = await js(fits); check(!r, `${w}x${h} ${n}: ${r}`); if (w === 1180 || h === 640 || h === 540) await shot(`${w}x${h}-${n}`); }
}
await size(1180, 740); await sleep(300);
console.log('window sizes: 9, in 3 themes');

// ---- players ----
const click = (s) => js(`document.querySelector(${JSON.stringify(s)}).click()`), playing = (n) => until(`document.querySelector('#whonow span').textContent === '${n}'`, `${n} is not playing`);
const type = async (t) => { await js(`document.querySelector('#whomenu input').select()`); await js(`document.execCommand('insertText', false, ${JSON.stringify(t)})`); await click('#whomenu .solid'); };
const mine = text(ini); await playing('Player 1');
await click('#whonow'); await click('#whomenu .add'); await type('Guest'); await playing('Guest');
check(!fs.existsSync(at('data/GameSave')) && fs.readFileSync(at('players/1/GameSave/one/save'), 'utf8') === 'one', 'the first player\'s saves were not set aside');
check(text(ini) === mine, 'a new player starts with other settings');
await js(`save({ hdr: 'off' }); writing`); const theirs = text(ini); check(theirs !== mine && text('players/1/settings.ini') === mine, 'a setting of one player changed the other\'s');
fs.mkdirSync(at('data/GameSave/two'), { recursive: true });
await click('#whonow'); await shot('players'); await click('#whomenu .one:nth-child(2) .pen'); await type('player 1');
await until(`document.querySelector('#toast').textContent.includes('already')`, 'a name could be used twice'); await type('Second'); await playing('Second');
await js('menu(false)'); await click('#whonow'); await click('#whomenu .one:nth-child(1) .name'); await playing('Player 1');
check(text(ini) === mine && text('data/GameSave/one/save') === 'one' && fs.existsSync(at('players/2/GameSave/two')) && text('players/2/settings.ini') === theirs, 'saves or settings went to the wrong player');
// Ctrl+Z in the name is the name's, and a second Enter adds nobody twice
await js(`save({ hdr: 'off' }); writing`); await click('#whonow'); await click('#whomenu .add');
await js(`document.querySelector('#whomenu input').dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true })); writing`);
check(read(ini)['/hdr'] === 'off', 'Ctrl+Z in a name undid a setting');
await js(`document.querySelector('#whomenu input').value = 'Third'; for (let i = 0; i < 3; i++) document.querySelector('#whomenu form').requestSubmit()`); await playing('Third');
check(JSON.parse(text('players/players.json')).list.length === 3, 'a player was added more than once');
// back and forth, fast: everyone's saves stay their own
await js(`(async () => { for (let i = 0; i < 24; i++) await choose([1, 2, 3][i % 3]); await choose(1); })()`); await playing('Player 1');
check(text('data/GameSave/one/save') === 'one' && fs.existsSync(at('players/2/GameSave/two')) && !fs.existsSync(at('players/3/GameSave')) && !fs.existsSync(at('players/1/GameSave')), 'saves were mixed up by changing often');
// saves in two places, and a damaged list: said, nothing touched, and right again afterwards
fs.mkdirSync(at('players/1/GameSave/other'), { recursive: true }); await js('reload()');
await until(`document.querySelector('#status').textContent.includes('Nothing was changed')`, 'saves in two places are not mentioned');
check(await js(`get('hdr')`) === 'off' && fs.existsSync(at('players/1/GameSave/other')) && text('data/GameSave/one/save') === 'one', 'saves in two places were touched');
check((await js(`call('play').then(() => '', (e) => e)`)) !== '', 'the game starts with saves in two places');
fs.rmSync(at('players/1/GameSave'), { recursive: true });
const list = text('players/players.json'); fs.writeFileSync(at('players/players.json'), '{ "active": 1, "li'); await js('reload()');
await until(`document.querySelector('#status').textContent.includes('players.json') && document.querySelector('#whonow').disabled`, 'a damaged player list is not mentioned');
check((await js(`call('player_add', { name: 'X' }).then(() => '', (e) => e)`)) !== '' && text('players/players.json').endsWith('"li'), 'a damaged player list was written over');
fs.writeFileSync(at('players/players.json'), list); await js('reload()'); await playing('Player 1'); check(!(await js('info.trouble')), 'the trouble stays');
console.log('players: checked');
}

// ---- the folder picker, by its own keys (Linux) ----
if (linux && !real) {
  const title = 'Choose the Game.s Folder', x = (...a) => { try { return execFileSync('timeout', ['20', 'xdotool', ...a], { encoding: 'utf8' }).trim(); } catch { return ''; } };
  const choose = async (folder) => {
    await js(`window.__picked = ''; call('pick_game').then((v) => { __picked = 'ok ' + v; }, (e) => { __picked = 'no ' + e; }); 1`);
    const w = x('search', '--sync', '--onlyvisible', '--name', title).split('\n')[0]; if (!w) return 'the folder picker did not open';
    await sleep(1000); x('windowactivate', '--sync', w); x('key', 'ctrl+l'); await sleep(500); x('key', 'ctrl+a'); x('type', '--delay', '15', folder); await sleep(700);
    for (let i = 0; i < 4 && !(await js('__picked')); i++) { x('key', 'Return'); await sleep(1000); }
    return js('__picked');
  };
  fs.mkdirSync(path.join(base, 'half')); fs.writeFileSync(path.join(base, 'half/game_scarlett_master.exe'), '');
  const no = await choose(path.join(base, 'half')), yes = await choose(path.join(base, 'game'));
  check(/^no .*shaders\.rpf is missing/.test(no), `a folder without the whole game: ${no}`);
  check(yes === `ok ${path.join(base, 'game/game_scarlett_master.exe')}` && fs.readFileSync(gameTxt, 'utf8').trim() === yes.slice(3), `the game's folder: ${yes}`);
  console.log('folder picker: checked');
}

// ---- Play, with the stand-in ----
fs.mkdirSync(path.dirname(gameTxt), { recursive: true }); fs.writeFileSync(gameTxt, at('../game/game_scarlett_master.exe')); await js('reload()');
// (Linux: X is told of a main screen for the game if it has none, and no longer than that.)
// (Without the first line: newer versions of Xvfb begin with a desktop larger than its screen, and xrandr sets that right.)
const x = () => (linux ? execFileSync('xrandr', ['--current'], { encoding: 'utf8' }).replace(/^Screen .*\n/, '') : ''), xWas = x(); if (linux) check(/ connected \d/.test(xWas) && (await js('info.screens')).length === 1, `X has no screen, or a main one already: ${xWas}`);
await js(`save({ '@vram_cap': '6144', '@skip_intro': 'on' }); writing`); await js(`for (let i = 0; i < 3; i++) document.querySelector('#play').click()`);
await until(`document.querySelector('#word').textContent === 'Running'`, 'Running is not shown');
if (linux) await until(`document.querySelector('#status').textContent.includes('Downloading Proton')`, 'the download is not shown');
check(await js(`!document.querySelector('#toast').classList.contains('in') || !document.querySelector('#toast').textContent.includes('already')`), 'a double click on Play is an error');
for (let i = 0; i < (real ? 4000 : 100) && !fs.existsSync(at('bin/seen.txt')); i++) await sleep(100);
if (linux) check(/ connected primary /.test(x()), 'X knows of no main screen during the game');
check((await js(`call('play').then(() => '', (e) => e)`)).includes('already running'), 'could be started twice');
check((await js(`call('backup_saves').then(() => '', (e) => e)`)).includes('Close the game first'), 'saves could be copied during the game');
check((await js(`call('player_choose', { id: 2 }).then(() => '', (e) => e)`)).includes('Close the game first'), 'the player could be changed during the game');
check(await js(`document.body.classList.contains('still') && document.getAnimations().filter((a) => a.playState === 'running').length === 0`), 'something is animated during the game');
await until(`document.querySelector('#status').textContent.includes('exit code 7')`, 'the exit code is not shown', real ? 120000 : 30000);
if (linux) { const said = () => fs.readFileSync(path.join(base, 'awake.txt'), 'utf8'); check(/--what=idle .*--pid=\d+/.test(said()), 'the system may fall asleep during the game'); for (let i = 0; i < 50 && !/^over$/m.test(said()); i++) await sleep(100); check(/^over$/m.test(said()), 'the system is kept awake after the game'); }
if (linux) { for (let i = 0; i < 50 && x() !== xWas; i++) await sleep(100); check(x() === xWas, 'X is not as it was before the game'); }
check(text('logs/launcher-intro.txt').trim() === 'shortened' && text('bin/after.txt') === 'intro=shortened', `Skip Intro Video: ${text('logs/launcher-intro.txt').trim()}, ${text('bin/after.txt')}`);
if (!linux || real) check(text('data/GameSave/from-cnf/save') === 'cnf', 'a save of cnf did not end up in the data folder');
const seen = text('bin/seen.txt'); for (const s of ['game_scarlett_master.exe', 'CNF_PIPELINE_WAIT_MS=0', 'CNF_LOCAL_BUDGET_MIB=6144']) check(seen.includes(s), `cnf.exe was started without ${s}`);
check(fs.realpathSync(cnfFolder).toLowerCase() === fs.realpathSync(at('data')).toLowerCase(), 'the folder link leads elsewhere');
await js(`call('backup_saves')`); const byItself = () => (fs.existsSync(at('save-backups/automatic')) ? fs.readdirSync(at('save-backups/automatic')).sort() : []), b = fs.readdirSync(at('save-backups')).filter((n) => n !== 'automatic');
check(byItself().length === 1 && / Player 1$/.test(byItself()[0]) && text(`save-backups/automatic/${byItself()[0]}/one/save`) === 'one' && !fs.existsSync(at('save-backups/automatic', byItself()[0], 'from-cnf')), `before the game its saves were not backed up: ${byItself()}`); await js(`document.querySelector('#toast').classList.remove('in')`); check(b.length === 1 && fs.readFileSync(at('save-backups', b[0], 'one/save'), 'utf8') === 'one', 'the backup is not complete');
console.log('play and backup: checked');

if (!real) {
  // ---- putting a backup back, play time, photos ----
  const button = (name, n = 0) => js(`[...document.querySelectorAll('#list button')].filter((b) => b.textContent === '${name}')[${n}].click()`), rows = () => js(`[...document.querySelectorAll('#copies .row')].map((r) => r.textContent)`);
  const yes = async (way, what) => { await until(`document.querySelector('#ask').open`, what); await js(`document.querySelector('#ask [value=${way}]').click()`); };
  await js('reload()'); const time = JSON.parse(text('players/playtime.json'))['1']; check(time.last >= 5 && time.last < 60 && time.total === time.last, `the play time is ${JSON.stringify(time)}`);
  await js(`go('game')`); await until(`document.querySelector('#list').textContent.includes('Last time: less than a minute')`, 'the play time is not shown');
  await js(`info.played = { 1: { total: 11520, last: 2700 } }; draw()`); check(await js(`document.querySelector('#list').textContent.includes('Total: 3 hr 12 min. Last time: 45 min.')`), 'the play time reads wrong'); await js('reload()');
  check((await js(`call('open', { what: 'photos' }).then(() => '', (e) => e)`)).includes('no photos yet'), 'a folder without photos is opened');
  fs.writeFileSync(at('data/GameSave/one/save'), 'new'); fs.mkdirSync(at('data/GameSave/later')); fs.writeFileSync(at('data/GameSave/later/save'), 'later'); fs.mkdirSync(at('save-backups/2027-01-01 before players'), { recursive: true });
  for (let i = 1; i <= 9; i++) fs.cpSync(at('save-backups', b[0]), at(`save-backups/automatic/2020-01-0${i} 10.00.00 Somebody Else 99`), { recursive: true });
  const all = `document.querySelector('#backups').open && document.querySelectorAll('#copies .row').length === 11`, open = async () => { await js(`go('game')`); await button('Restore'); await until(all, 'the backups are not listed'); };
  for (const sky of ['day', 'night', 'party']) for (const [w, h] of [[1020, 540], [1180, 740], [2560, 1392]]) {
    await js(`document.querySelector('[data-sky=${sky}]').click()`); await size(w, h); await open(); await sleep(350);
    const r = await js(`(()=>{const d=document.querySelector('#backups').getBoundingClientRect(),c=document.querySelector('#backups form button').getBoundingClientRect(),n=document.querySelector('#copies'),o=[];if(d.top<0||d.left<0||d.right>innerWidth||d.bottom>innerHeight)o.push('outside');if(c.bottom>d.bottom||c.height<20)o.push('no Close button');if(n.scrollWidth>n.clientWidth+1)o.push('too narrow');for(const e of n.querySelectorAll('.row'))for(const x of e.querySelectorAll('*'))if(x.getBoundingClientRect().right>e.getBoundingClientRect().right+1)o.push('sticks out');return o.join('; ')})()`);
    check(!r, `backups, ${sky}, ${w}x${h}: ${r}`); await shot(`backups-${sky}-${w}`); await js(`document.querySelector('#backups form button').click()`);
  }
  await js(`document.querySelector('[data-sky=day]').click()`); await size(1180, 740); await open();
  const said = await rows(); check(/Made by you/.test(said[0]) && /Automatic/.test(said[1]) && /Jan 9, 2020/.test(said[2]) && /Somebody Else 99/.test(said[2]), `the backups read wrong: ${said.slice(0, 3)}`);
  const first = (n) => js(`document.querySelectorAll('#copies button')[${n}].click()`);
  await first(0); await yes('no', 'a backup is put back without asking'); await sleep(300); check(text('data/GameSave/one/save') === 'new', 'a backup was put back after a No');
  await open(); await first(0); await shot('backups-ask'); await yes('yes', 'a backup is put back without asking'); await until(`/are back/.test(document.querySelector('#toast').textContent)`, 'the backup was not put back');
  check(text('data/GameSave/one/save') === 'one' && !fs.existsSync(at('data/GameSave/later')) && fs.readdirSync(at('data')).filter((n) => n.startsWith('GameSave')).length === 1, 'the saves are not those of the backup');
  const made = fs.readdirSync(at('save-backups')).filter((n) => / \d\d\.\d\d\.\d\d/.test(n)).sort(); check(made.length === 2 && text(`save-backups/${made[1]}/later/save`) === 'later' && text(`save-backups/${made[0]}/one/save`) === 'one', `what was there before is not backed up: ${made}`);
  check((await js(`call('backup_restore', { name: '../data', automatic: false }).then(() => '', (e) => e)`)).includes('not there'), 'something else than a backup was put back');
  check(fs.existsSync(at('save-backups/2027-01-01 before players')), 'a folder of the user\'s own is gone');
  await js(`document.querySelector('#toast').classList.remove('in')`); console.log('backups and play time: checked');

  // ---- Prepare Shaders, and clearing them ----
  const prepared = async (how) => {
    fs.writeFileSync(at('bin/quick.txt'), how);
    await js(`window.__told = []; T.event.listen('note', (e) => __told.push(e.payload)); go('game'); [...document.querySelectorAll('#list button')].find((b) => b.textContent === 'Prepare Shaders').click()`);
    check(await js(`document.querySelector('#ask').open`), 'shaders are prepared without asking'); await js(`document.querySelector('#ask [value=yes]').click()`);
    await until(`document.querySelector('#word').textContent === 'Running'`, 'preparing is not shown');
    await until(`document.querySelector('#word').textContent === 'Play'`, 'preparing does not end', 30000); await until(`/before all|are ready/.test(document.querySelector('#status').textContent)`, 'how preparing ended is not told');
    return js(`[document.querySelector('#status').textContent, ...__told]`);
  };
  const half = await prepared('half'); check(half[0].startsWith('The game was closed before') && half.includes('Building shaders: 50%') && half.some((t) => t.startsWith('On the game')), `closed too early: ${half}`);
  check(text('bin/seen.txt').includes('CNF_LAUNCHER_START=always'), 'preparing does not press the start screen');
  const copies = byItself().length, one = text('players/playtime.json'); check(JSON.parse(one)['1'].last === time.last, 'preparing shaders counts as playing');
  await js(`save({ '@backup_saves': 'off' }, false); writing`); fs.writeFileSync(at('data/GameSave/one/save'), 'off');
  const whole = await prepared('whole'); check(byItself().length === copies, 'saves are backed up although that is off'); await js(`save({ '@backup_saves': 'on' }, false); writing`); fs.writeFileSync(at('data/GameSave/one/save'), 'one');
   check(whole[0] === 'The shaders are ready.', `prepared: ${whole}`);
  for (const f of ['pipelines.blobs', 'pipelines.index']) fs.writeFileSync(at('data', f), 'x'.repeat(1e6));
  fs.writeFileSync(at('bin/pipelines.cache'), 'keep'); await js(`go('display'); go('game')`);
  await until(`document.querySelector('#list').textContent.includes('2.0 MB. Prepare')`, 'the size of the shader cache is not shown');
  const clear = (yes) => js(`[...document.querySelectorAll('#list button')].find((b) => b.textContent === 'Clear Shader Cache').click(); document.querySelector('#ask [value=${yes}]').click()`);
  await clear('no'); await sleep(500); check(fs.existsSync(at('data/pipelines.blobs')), 'the shaders were cleared after a No');
  await clear('yes'); await until(`document.querySelector('#list').textContent.includes('0.0 MB. Prepare')`, 'the shaders were not cleared');
  check(!fs.existsSync(at('data/pipelines.blobs')) && !fs.existsSync(at('data/pipelines.index')) && text('bin/pipelines.cache') === 'keep' && fs.existsSync(at('data/GameSave/one/save')), 'clearing took too little or too much');
  console.log('shaders: checked');

  // ---- Keyboard and Mouse ----
  {
    const dll = at('bin/XINPUT1_4.dll'), once = async () => { fs.rmSync(at('bin/seen.txt')); await js(`document.querySelector('#play').click()`); await until(`document.querySelector('#word').textContent === 'Running'`, 'Play does nothing'); await until(`document.querySelector('#word').textContent === 'Play'`, 'the game does not end', 30000); await until(`/Keyboard|did not load|closed normally/.test(document.querySelector('#status').textContent)`, 'how the game ended is not told'); return js(`document.querySelector('#status').textContent`); };
    check(!fs.existsSync(dll), 'the keyboard add-on is there without being asked for');
    await js(`go('controls'); document.querySelector('.row[data-key="@keyboard"] .sw').click(); writing`);
    check((await once()).includes('Keyboard and Mouse did not start'), 'a keyboard add-on that did nothing is not mentioned');
    check(fs.existsSync(dll) && text('bin/seen.txt').includes(`CNF_LAUNCHER_KEYBOARD=${told(at('keyboard'))}`) && (!linux || /^WINEDLLOVERRIDES=(.*;)?xinput1_4=n,b$/m.test(text('bin/seen.txt'))), 'the keyboard add-on was not put in');
    check(fs.readFileSync(at('keyboard/truekeys.ini')).equals(fs.readFileSync(path.join(here, '../keyboard/truekeys/config/truekeys.ini'))), 'the keys are not the usual ones');
    check(text('bin/seen.txt').includes('CNF_LAUNCHER_START=0'), 'the start screen is pressed without being asked for');
    fs.writeFileSync(at('keyboard/truekeys.ini'), 'mine'); await js(`save({ '@keyboard': 'off', '@skip_start': 'on' }); writing`);
    check(await once() === 'The game closed normally.' && fs.existsSync(dll) && /KEYBOARD=(\r?\n|$)/.test(text('bin/seen.txt')) && text('bin/seen.txt').includes('CNF_LAUNCHER_START=1'), 'the start screen alone is not pressed');
    await js(`save({ '@skip_start': 'off' }); writing`);
    check(await once() === 'The game closed normally.' && !fs.existsSync(dll) && text('keyboard/truekeys.ini') === 'mine', 'turned off, the keyboard add-on stayed or the keys went');
    console.log('keyboard: checked');

    // ---- its keys: a click on one, then the new one ----
    const usual = fs.readFileSync(path.join(here, '../keyboard/truekeys/config/truekeys.ini'), 'utf8'), keysFile = () => text('keyboard/truekeys.ini');
    fs.writeFileSync(at('keyboard/truekeys.ini'), usual); await js(`go('display'); go('controls')`);
    // (The list shows at once what it was, and then what the file says now.)
    await js('keysRead()');
    await until(`document.querySelectorAll('.bind').length === 34`, 'the keys are not listed');
    const shown = (row) => js(`document.querySelector('.bind[data-row=${row}]').textContent`);
    const point = (row) => js(`(()=>{const b=document.querySelector('.bind[data-row=${row}]');b.scrollIntoView({block:'center',behavior:'instant'});const r=b.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`);
    // (WebDriver has no side buttons. The window is at the screen's corner, so X can press it.)
    const mouse = linux ? async ([x, y], button = 'left') => { if (button === 'forward') { execFileSync('timeout', ['20', 'xdotool', 'mousemove', `${Math.round(x)}`, `${Math.round(y)}`, 'click', '9']); return sleep(200); } const n = { left: 0, middle: 1, right: 2 }[button]; await act([{ type: 'pointer', id: 'mouse', parameters: { pointerType: 'mouse' }, actions: [{ type: 'pointerMove', x: Math.round(x), y: Math.round(y), duration: 0 }, { type: 'pointerDown', button: n }, { type: 'pointerUp', button: n }] }]); }
      : async ([x, y], button = 'left') => { for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x, y, button, clickCount: 1 }); };
    const press = linux ? async (key, code) => { const value = { ShiftRight: '\ue050', F11: '\ue03b', Escape: '\ue00c' }[code] ?? key; await act([{ type: 'key', id: 'keys', actions: [{ type: 'keyDown', value }, { type: 'keyUp', value }] }]); }
      : async (key, code, vk, location = 0) => { for (const type of ['rawKeyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: vk, location }); };
    const hear = async (row) => {
      const at = await point(row); await mouse(at); if (await shown(row) === 'Press a Key') return check(true);
      check(false, `${row} does not listen: ${await js(`(()=>{const e=document.elementFromPoint(${at}),b=document.querySelector('.bind[data-row=${row}]').getBoundingClientRect();return JSON.stringify({at:[${at}],now:[b.left+b.width/2,b.top+b.height/2],there:e&&e.outerHTML.slice(0,160),dialog:document.querySelector('dialog[open]')?.id,seen:document.visibilityState,focus:document.hasFocus(),size:[innerWidth,innerHeight]})})()`)}`);
    };
    const has = (row, name) => until(`document.querySelector('.bind[data-row=${row}]').textContent === '${name}'`, `${row} is not on ${name}`);
    await hear('reload'); await sleep(350); await shot('keys-listening'); await press('t', 'KeyT', 84); await has('reload', 'T');
    check(/^T = RELOAD/m.test(keysFile()) && /^R = DETONATE/m.test(keysFile()) && keysFile().split('\n').length === usual.split('\n').length, `the two keys did not trade places in the file: ${keysFile().split('\n').length} lines, not ${usual.split('\n').length}; ${keysFile().match(/^[TR] = .*/gm)}`);
    await hear('reload'); await press('n', 'KeyN', 78); await has('reload', 'N'); await has('phone', 'T');
    await js(`[...document.querySelectorAll('.row.changed .back')].find((b) => b.ariaLabel === 'Reset Phone').click()`); await has('phone', 'N'); await has('reload', 'T');
    await hear('reload'); await press('Shift', 'ShiftRight', 16, 2); await has('reload', 'Right Shift');
    await hear('reload'); await mouse(await point('reload'), 'middle'); await has('reload', 'Middle Mouse');
    await hear('reload'); await mouse(await point('reload'), 'forward'); await has('reload', 'Mouse 5');
    // What can't be one, and what stops the listening.
    const same = keysFile(), refused = async (why) => { await until(`document.querySelector('#toast').textContent.includes(${JSON.stringify(why)})`, `not refused: ${why}`); check(keysFile() === same && await shown('reload') === 'Mouse 5', `changed all the same: ${why}`); };
    await hear('reload'); await mouse(await point('reload'), 'right'); await refused('stay as they are');
    await hear('reload'); await press('F11', 'F11', 122); await refused("CNF's own key");
    await hear('reload'); await press('Escape', 'Escape', 27); check(await shown('reload') === 'Mouse 5' && keysFile() === same, 'Esc does not stop it');
    await hear('reload'); await mouse(await point('reload')); check(await shown('reload') === 'Mouse 5' && keysFile() === same, 'a second click does not stop it');
    await hear('reload'); await js(`go('display'); go('controls')`); await press('k', 'KeyK', 75); await sleep(300); check(keysFile() === same, 'it listens on after the page is left');
    await hear('reload'); fs.writeFileSync(at('keyboard/truekeys.ini'), usual); await js('keysRead()'); check(await shown('phone') === 'N' && await shown('reload') === 'Press a Key', 'it stops listening when the list is read again');
    await press('Escape', 'Escape', 27); check(await shown('reload') === 'R', 'the key that was read again is not shown'); fs.writeFileSync(at('keyboard/truekeys.ini'), same); await js('keysRead()');
    // Mouse speed, all back to the usual, and the file changed by hand.
    await js(`(()=>{const i=document.querySelector('#list [aria-label="Mouse Speed"]');i.value=2;i.dispatchEvent(new Event('input'));i.dispatchEvent(new Event('change'))})()`);
    await until(`bound.mouse.sensitivity[0] === '2'`, 'the mouse speed is not kept'); check(/^sensitivity = 2\r?$/m.test(keysFile()), 'the mouse speed is not in the file');
    const mine = keysFile(); await js(`[...document.querySelectorAll('#list button')].find((b) => b.textContent === 'Reset All Keys').click(); document.querySelector('#ask [value=yes]').click()`);
    await has('reload', 'R'); check(keysFile() === usual && text('keyboard/truekeys-old.ini') === mine, 'the usual keys are not back, or the old ones are not kept');
    fs.writeFileSync(at('keyboard/truekeys.ini'), '[native]\nK = PHONE\n'); await js(`go('display'); go('controls')`); await has('phone', 'K');
    check(await js(`document.querySelector('.bind[data-row=reload]').disabled && !document.querySelector('.bind[data-row=phone]').disabled`), 'a key missing in the file can be clicked');
    fs.writeFileSync(at('keyboard/truekeys.ini'), usual);
    for (const sky of ['day', 'night']) for (const [w, h] of [[1020, 540], [1180, 740], [2560, 1392]]) { await js(`document.querySelector('[data-sky=${sky}]').click(); go('display'); go('controls')`); await has('reload', 'R'); await size(w, h); await settled(400); const r = await js(fits); check(!r, `Controls tab, ${sky}, ${w}x${h}: ${r}`); await shot(`keys-${sky}-${w}`); }
    await js(`document.querySelector('[data-sky=day]').click()`); await size(1180, 740);
    console.log('keys: checked');

    // ---- mods: Kerosene put in, renewed and taken away, Menyoo, which needs it, and another mod switched ----
    const pack = (version, files, sum) => {
      const from = path.join(base, 'kero'); fs.rmSync(from, { recursive: true, force: true }); for (const [f, t] of Object.entries({ 'licenses/a.txt': 'a', 'install.bat': 'no', 'bin/xinput1_4.dll': 'no', ...files })) { fs.mkdirSync(path.dirname(path.join(from, f)), { recursive: true }); fs.writeFileSync(path.join(from, f), t); }
      zip(path.join(base, 'kero.zip'), from); keroZip = fs.readFileSync(path.join(base, 'kero.zip'));
      kero = { tag_name: `v${version}`, assets: [{ name: `Kerosene-${version}-larp.zip`, browser_download_url: `${here2}kerosene.zip`, digest: `sha256:${sum ?? crypto.createHash('sha256').update(keroZip).digest('hex')}` }] };
    };
    const button = (name) => js(`[...document.querySelectorAll('#list button')].find((b) => b.textContent === '${name}').click()`), yes = () => js(`document.querySelector('#ask [value=yes]').click()`);
    const listed = (t) => until(`document.querySelector('#list').textContent.includes(${JSON.stringify(t)})`, `the Mods tab does not say: ${t}`);
    const look = async (name) => { for (const sky of ['day', 'night']) for (const [w, h] of [[1020, 540], [1180, 740], [2560, 1392]]) { await js(`document.querySelector('[data-sky=${sky}]').click()`); await size(w, h); await settled(400); const r = await js(fits); check(!r, `${name}, ${sky}, ${w}x${h}: ${r}`); await shot(`${name}-${sky}-${w}`); } await js(`document.querySelector('[data-sky=day]').click()`); await size(1180, 740); };
    await js(`go('mods')`); await listed('Install Kerosene first'); await look('mods-none');
    const its = (name) => js(`document.querySelector('#list [aria-label="${name}"]').click()`), blocked = (name) => js(`document.querySelector('#list [aria-label="${name}"]').disabled`);
    await listed('Needs Kerosene. Install that first.'); check(await blocked('Install Menyoo') && !(await blocked('Install Kerosene')), 'Menyoo can be installed without Kerosene');
    check((await js(`call('mods_install', { menyoo: true }).then(() => '', (e) => e)`)).includes('needs Kerosene'), 'Menyoo was installed without Kerosene');
    pack('1.0-alpha', { 'mods/ViceHook.dll': 'h1', 'mods/Kerosene.asi': 'k1', 'mods/Kerosene/a.txt': 'a' }, '0'.repeat(64));
    const backups = () => fs.existsSync(at('save-backups')) ? fs.readdirSync(at('save-backups')).length : 0, had = backups();
    await button('Install'); check(await js(`document.querySelector('#ask').open`), 'Kerosene is installed without asking'); await js(`document.querySelector('#ask [value=no]').click()`); await sleep(300); check(!fs.existsSync(at('mods')), 'installed after a No');
    await button('Install'); await yes(); await until(`document.querySelector('#toast').textContent.includes("isn't the file")`, 'a wrong Kerosene is not refused'); check(!fs.existsSync(at('mods/Kerosene.asi')) && !fs.existsSync(at('mods-download')), 'a wrong Kerosene left something');
    pack('1.0-alpha', { 'mods/ViceHook.dll': 'h1', 'mods/Kerosene.asi': 'k1', 'mods/Kerosene/a.txt': 'a' });
    await button('Install'); await yes(); await listed('Version 1.0-alpha.');
    check(text('mods/Kerosene.asi') === 'k1' && text('mods/ViceHook.dll') === 'h1' && backups() === had + 1 && !fs.existsSync(at('mods-download')) && !fs.existsSync(at('bin/xinput1_4.dll')), 'Kerosene is not where it goes, or the saves were not backed up');
    check(await js(`get('@mods')`) === 'on' && /^mods = on/m.test(text('launcher.ini')), 'mods are not on after the first install');
    check((await once()).includes('The mods did not load') && fs.existsSync(dll) && text('bin/seen.txt').includes(`CNF_LAUNCHER_MODS=${told(at('mods'))}`), 'the mods are not given to the game, or their trouble is not told');
    fs.writeFileSync(at('mods/Kerosene/settings.ini'), 'mine'); fs.writeFileSync(at('mods/Other.asi'), 'o'); pack('1.1', { 'mods/ViceHook.dll': 'h2', 'mods/Kerosene.asi': 'k2', 'mods/Kerosene/b.txt': 'b' });
    await js(`go('display'); kerosene = null; save({ '@check_updates': 'on' }, false); go('mods')`); await listed('Version 1.1 is ready'); await listed('Other'); await look('mods');
    await button('Update'); await yes(); await listed('Version 1.1.'); check(text('mods/Kerosene.asi') === 'k2' && text('mods/Kerosene/settings.ini') === 'mine' && !fs.existsSync(at('mods/Kerosene/a.txt')), 'the update kept or took the wrong files');
    await js(`document.querySelector('#list [aria-label=Other]').click()`); await until(`document.querySelector('#list [aria-label=Other]').ariaChecked === 'false'`, 'another mod is not turned off'); check(fs.existsSync(at('mods/Other.asi.off')) && !fs.existsSync(at('mods/Other.asi')), 'another mod is still on');
    await js(`document.querySelector('#list [aria-label=Other]').click()`); await until(`document.querySelector('#list [aria-label=Other]').ariaChecked === 'true'`, 'another mod is not turned on again');
    await js(`save({ '@mods': 'off', '@check_updates': 'off' }, false); writing`); check(await once() === 'The game closed normally.' && !fs.existsSync(dll) && /MODS=(\r?\n|$)/.test(text('bin/seen.txt')), 'mods that are off are given to the game');
    // Kerosene's own installer puts ViceHook's loader where the add-on goes.
    const loader = Buffer.from('xViceHookLoader.log', 'utf16le'); fs.writeFileSync(dll, loader); await js(`save({ '@mods': 'on' }, false); writing`); await once(); check(!fs.readFileSync(dll).equals(loader) && fs.readFileSync(`${dll}.vicehook`).equals(loader), "ViceHook's own loader is in the way");
    const packM = (version) => {
      const top = `Menyoo-Online-v${version}-Windows-x64`, from = path.join(base, 'meny'); fs.rmSync(from, { recursive: true, force: true }); for (const [f, t] of [['bins/online/dxgi.dll', `m${version}`], ['LICENSE', 'l'], ['menyoo-server.exe', 'no']]) { fs.mkdirSync(path.dirname(path.join(from, top, f)), { recursive: true }); fs.writeFileSync(path.join(from, top, f), t); }
      zip(path.join(base, 'meny.zip'), from); menyZip = fs.readFileSync(path.join(base, 'meny.zip'));
      meny = { tag_name: `v${version}`, assets: [{ name: `Menyoo-DX12-v${version}-Windows-x64.zip` }, { name: `${top}.zip`, browser_download_url: `${here2}menyoo.zip`, digest: `sha256:${crypto.createHash('sha256').update(menyZip).digest('hex')}` }] };
    };
    const on = async (is) => until(`document.querySelector('#list [aria-label=Menyoo]')?.ariaChecked === '${is}' && !busy`, `Menyoo is not ${is ? 'on' : 'off'}: ${await js(`document.querySelector('#toast').textContent`)}`);
    packM('4.3.2'); await js(`go('display'); go('mods')`); await listed('Version 1.1.'); await its('Install Menyoo'); check(/Kerosene is installed and Load Mods is on/.test(await js(`document.querySelector('#ask').textContent`)), 'it is not said that Menyoo needs Kerosene'); await yes(); await on(true);
    check(text('mods/Menyoo.asi') === 'm4.3.2' && text('mods/menyooStuff/menyooConfig.ini').includes('open_key = 123') && !fs.existsSync(at('mods/menyoo-server.exe')) && !fs.existsSync(at('mods-download')), 'Menyoo is not where it goes'); await look('mods-menyoo');
    await js(`save({ '@mods': 'off' })`); await listed('Needs Kerosene and Load Mods, which is off.'); await js(`save({ '@mods': 'on' }); writing`);
    await its('Menyoo'); await on(false); check(fs.existsSync(at('mods/Menyoo.asi.off')) && !fs.existsSync(at('mods/Menyoo.asi')), 'Menyoo is still on');
    packM('4.4.0'); await js(`go('display'); menyoo = null; save({ '@check_updates': 'on' }, false); go('mods')`); await listed('Version 4.4.0 is ready'); await its('Update Menyoo'); await yes(); await listed('Version 4.4.0. F12'); check(text('mods/Menyoo.asi.off') === 'm4.4.0' && !fs.existsSync(at('mods/Menyoo.asi')), 'an update turned Menyoo on');
    await js(`save({ '@check_updates': 'off' }, false); writing`); await its('Menyoo'); await on(true);
    await js(`go('display'); go('mods')`); await listed('Version 1.1.'); await button('Remove'); check(/so it is turned off/.test(await js(`document.querySelector('#ask').textContent`)), 'it is not said that Menyoo goes off'); await yes(); await listed('A menu for story mode');
    check(!fs.existsSync(at('mods/Kerosene.asi')) && text('mods/Kerosene/settings.ini') === 'mine' && text('mods/ViceHook.dll') === 'h2' && text('mods/Other.asi') === 'o', 'Remove took or left the wrong files');
    check(fs.existsSync(at('mods/Menyoo.asi.off')) && !fs.existsSync(at('mods/Menyoo.asi')) && await blocked('Menyoo') && await blocked('Reinstall Menyoo'), 'Menyoo is on without Kerosene'); await its('Remove Menyoo'); await yes(); await listed('Online co-op');
    check(!fs.existsSync(at('mods/Menyoo.asi.off')) && fs.existsSync(at('mods/menyooStuff/menyooConfig.ini')), 'removing Menyoo took or left the wrong files');
    await js(`save({ '@mods': 'off' }, false); writing`); await once();
    console.log('mods: checked');
  }
  fs.rmSync(at('bin/quick.txt')); await js(`go('display')`);
}

if (real) {
  // A second start, with the prefix there and the link in it, and with the add-on, which Wine has to take before its own library.
  fs.writeFileSync(at('bin/xinput.txt'), ''); await js(`save({ '@keyboard': 'on' }); writing`);
  fs.rmSync(at('bin/seen.txt')); await js(`document.querySelector('#play').click()`);
  for (let i = 0; i < 1000 && !fs.existsSync(at('bin/seen.txt')); i++) await sleep(100);
  await until(`document.querySelector('#status').textContent.includes('exit code 7')`, 'the second start went wrong', 120000);
  const addon = fs.existsSync(at('logs/launcher-keyboard.txt')) ? text('logs/launcher-keyboard.txt') : 'nothing'; check(/the game was not where CNF puts it/.test(addon) && /^answer=(0|1167)$/.test(text('bin/xinput.txt')), `the add-on was not taken, or did not reach Wine's library: ${addon} ${text('bin/xinput.txt')}`);
  check(text('data/GameSave/from-cnf/save') === 'cnf' && fs.lstatSync(cnfFolder).isSymbolicLink(), 'the folder link did not last');
}

// ---- hammered: everything asked for at once, then clicks all over the place ----
if (!real) {
  await js(`go('display')`); await js(`{const t=document.querySelector('#tabs'),seen=[];for(let i=0;i<14;i++){t.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}));seen.push(page)}window.__seen=seen}`);
  const seen = new Set(await js('__seen')), visible = await js(`TABS.filter((t, i) => !tabs[i].hidden).map((t) => t[0])`); check(seen.size === visible.length && visible.every((x) => seen.has(x)), `the arrow keys lead to ${[...seen]}, and the tabs are ${visible}`);
  const ids = JSON.parse(text('players/players.json')).list.map((p) => p.id), own = { 1: 'first', 2: 'second', 3: 'third' };
  for (const id of ids) {
    await js(`(async () => { await call('player_choose', { id: ${id} }); })()`); fs.rmSync(at('data/GameSave'), { recursive: true, force: true }); fs.mkdirSync(at('data/GameSave/one'), { recursive: true });
    for (let i = 0; i < 20; i++) fs.writeFileSync(at('data/GameSave/one', `${i}`), own[id]);
  }
  fs.rmSync(at('save-backups'), { recursive: true }); await js('reload()');
  const mixed = async (when) => {
    for (const id of ids) {
      const e = await js(`call('player_choose', { id: ${id} }).then(() => '', (e) => e)`), dir = at('data/GameSave/one'), all = fs.existsSync(dir) ? fs.readdirSync(dir).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')) : [];
      check(!e && all.length === 20 && all.every((s) => s === own[id]), `${when}, player ${id} has ${all.length} saves of ${[...new Set(all)]} ${e}`);
    }
    await js(`call('player_choose', { id: 1 })`); await js('reload()');
  };
  const odd = await js(`(async () => {
    let n = 12345; const die = (k) => (n = (n * 1103515245 + 12345) % 2147483648) % k, asks = [], odd = [];
    const some = [() => call('set_values', { changes: [{ section: 'picture', key: 'bloom', value: String(die(4) / 4) }, { section: '', key: 'hdr', value: ['on', 'off'][die(2)] }, { section: '@', key: 'skip_intro', value: ['on', 'off'][die(2)] }] }),
      () => call('state'), () => call('sizes'), () => call('backups'), () => call('player_choose', { id: 1 + die(3) }), () => call('player_rename', { id: 1 + die(3), name: 'Name ' + die(9) }), () => call('player_add', { name: '..' }), () => call('player_choose', { id: 99 }),
      () => call('backup_restore', { name: '../data', automatic: false }), () => call('shaders_clear'), () => call('keys_set', { row: 'reload', key: 65 + die(26) }), () => call('keys_read'), () => call('keys_mouse', { what: 'sensitivity', value: String(1 + die(9) / 10) })];
    for (let i = 0; i < 900; i++) asks.push(some[die(some.length)]().then(() => '', (e) => String(e)));
    for (let i = 0; i < 3; i++) asks.push(call('backup_saves').then(() => '', (e) => String(e)));
    for (const e of await Promise.all(asks)) if (e && !/^(There is a Name|Type a name|There is no such player|That backup is not there)/.test(e)) odd.push(e);
    return [...new Set(odd)]; })()`);
  check(!odd.length, `asked for at once, this went wrong: ${odd}`);
  check(JSON.parse(text('players/players.json')).list.length === ids.length && [/^bloom/gm, /^hdr/gm].every((k) => (text(ini).match(k) ?? []).length <= 1), 'the files are not in order after many changes at once');
  await mixed('asked for at once'); await js(`call('keys_reset').catch(() => {})`);
  const clicks = await js(`(async () => {
    let n = 777, done = 0; const die = (k) => (n = (n * 1103515245 + 12345) % 2147483648) % k;
    const no = /^(Open|Website|Change|Fix Stutter|Update|Check Now|Prepare|Install|Reinstall|Remove|Release Notes|Back Up|Play|Find)/, until = Date.now() + 15000;
    while (Date.now() < until && done < 1500) {
      const open = document.querySelector('dialog[open]'), all = [...(open ?? document).querySelectorAll('button')].filter((b) => !b.disabled && !b.hidden && !b.dataset.win && b.id !== 'play' && !b.closest('[inert]') && (open || !no.test(b.textContent)));
      const b = all[die(all.length)]; if (!b) { await new Promise((r) => setTimeout(r, 20)); continue; }
      b.click(); done++;
      if (die(4) === 0) await new Promise((r) => setTimeout(r, die(25)));
      if (die(40) === 0) { const s = document.querySelector('#search'); s.value = ['', 'fps', 'x y', '((', 'hdr'][die(5)]; s.dispatchEvent(new Event('input')); }
      if (die(60) === 0) dispatchEvent(new Event('focus'));
    }
    document.querySelectorAll('dialog[open]').forEach((d) => d.close('no')); deaf(); menu(false); await new Promise((r) => setTimeout(r, 2500)); await writing; await reload(); return done; })()`);
  check(clicks > 300, `only ${clicks} clicks`);
  const apart = await js(`(async () => { const now = Object.fromEntries(Object.keys(CATALOG).map((k) => [k, get(k)])); take(await call('state')); return Object.keys(now).filter((k) => !same(k, now[k], get(k))); })()`);
  check(!apart.length && !(await js('info.trouble')) && !(await js(`document.querySelector('main').inert`)), `after ${clicks} clicks the page and the files differ: ${apart} ${await js('info.trouble')}`);
  await mixed(`after ${clicks} clicks`); await js(`document.querySelector('[data-sky=day]').click(); go('display')`);
  console.log(`hammered: 900 questions at once, ${clicks} clicks`);
}

// ---- opened twice: the second one leaves ----
const second = spawn(exe, [], { env }); let left = false; second.on('exit', () => { left = true; });
for (let i = 0; i < 80 && !left; i++) await sleep(100); check(left, 'two launchers on one folder'); if (!left) second.kill();

// ---- updates: nothing new, a download that isn't right, then a good one ----
const asset = linux ? 'cnf-launcher-linux-x64.tar.gz' : 'cnf-launcher.exe', before = fs.readFileSync(exe), later = Buffer.concat([before, Buffer.from('newer')]);
const other = linux ? 'cnf-launcher.exe' : 'cnf-launcher-linux-x64.tar.gz', wrong = { name: other, browser_download_url: `${here2}other`, digest: `sha256:${'1'.repeat(64)}` }; // (The other system's file is in the same release.)
const release = (sum) => { releases = [{ tag_name: 'v99.0', assets: [wrong] }, { tag_name: 'linux-v98.0', assets: [] }, { tag_name: 'v9.9', assets: [wrong, { name: asset, browser_download_url: `${here2}file`, digest: `sha256:${sum}` }] }]; };
check(await js('look()') === null && await js(`document.querySelector('#update').hidden`), 'an update is offered without one');
if (linux) { fs.mkdirSync(path.join(base, 'pack')); fs.writeFileSync(path.join(base, 'pack/cnf-launcher'), later, { mode: 0o755 }); execFileSync('tar', ['-czf', path.join(base, 'pack.tar.gz'), '-C', path.join(base, 'pack'), 'cnf-launcher']); file = fs.readFileSync(path.join(base, 'pack.tar.gz')); } else file = later;
release('0'.repeat(64)); check(await js('look()') === '9.9', 'the newer version is not found');
await js(`document.querySelector('[data-sky=day]').click()`);
for (const [w, h] of [[1020, 540], [1180, 740]]) { await size(w, h); await settled(300); const r = await js(fits); check(!r, `with an update, ${w}x${h}: ${r}`); await shot(`update-${w}`); }
for (const [w, h] of [[1020, 540], [1180, 740], [2560, 1392]]) { await size(w, h); await js(`go('game')`); await settled(400); const r = await js(fits); check(!r, `Game tab, ${w}x${h}: ${r}`); await shot(`game-tab-${w}`); await js(`document.querySelector('#list').scrollTop = 330`); await shot(`game-tab-${w}-more`); }
// ---- release notes: in the launcher, this system's only, with nothing but text from GitHub ----
{
  const mine = { name: asset }, had = releases, now = (await js('info.version')), body = fs.readFileSync(new URL('../docs/release-notes.md', import.meta.url), 'utf8');
  releases = [{ tag_name: `v${now}`, published_at: '2027-01-02T12:00:00Z', assets: [mine], body }, { tag_name: 'v9.9', published_at: '2027-02-03T12:00:00Z', assets: [mine], body: 'ahead9\n\n## New in 9.9\n\n- **Bold** and `code`\n  goes on\n- <img src=x onerror="window.__bad9=1"> [a link](https://example.com)\n\n| A | B |\n| --- | --- |\n| **1** | 2 |\n\n' + 'More text. '.repeat(400) + '\n\n## Get Started\n\nafter9' }, { tag_name: 'v9.8', assets: [wrong], body: '## Not Ours' }];
  const press = () => js(`go('game'); [...document.querySelectorAll('#list button')].find((b) => b.textContent === 'Release Notes').click()`), said = `document.querySelector('#notes').textContent`;
  for (const sky of ['day', 'night', 'party']) for (const [w, h] of [[1020, 540], [1180, 740], [2560, 1392]]) {
    await js(`document.querySelector('[data-sky=${sky}]').click()`); await size(w, h); await press(); await until(`${said}.includes('Installed')`, 'the release notes are not shown'); await sleep(350);
    const r = await js(`(()=>{const d=document.querySelector('#news').getBoundingClientRect(),b=document.querySelector('#news button').getBoundingClientRect(),n=document.querySelector('#notes');return [d.top>=0&&d.left>=0&&d.right<=innerWidth&&d.bottom<=innerHeight||'outside',b.bottom<=d.bottom&&b.height>20||'no Close button',n.scrollWidth<=n.clientWidth+1||'too narrow',n.scrollHeight>n.clientHeight||'does not scroll'].filter((x)=>x!==true).join()})()`);
    check(!r, `release notes, ${sky}, ${w}x${h}: ${r}`); await shot(`news-${sky}-${w}`); await js(`document.querySelector('#notes section:last-child').scrollIntoView()`); await shot(`news-${sky}-${w}-more`);
    await js(`document.querySelector('#news button').click()`); check(!await js(`document.querySelector('#news').open`), 'the release notes do not close');
  }
  await press(); await until(`${said}.includes('Installed')`, 'the release notes are not shown again');
  const t = await js(said); check(t.indexOf('Version 9.9') === 0 && t.includes('Bold and code goes on') && t.includes('<img src=x') && t.includes('a link') && !/ahead9|after9|Not Ours|Get Started|https:|\*\*|---|SHA/.test(t), `the release notes read wrong: ${t.replace(/(More text\. )+/, '').slice(0, 300)}`);
  check(await js(`!document.querySelector('#notes img, #notes a') && !window.__bad9 && document.querySelectorAll('#notes td').length === 2`), 'the release notes are more than text');
  await js(`document.querySelector('#news button').click()`); releases = {}; await press(); await until(`${said}.includes("doesn't understand")`, 'trouble with the release notes is not told'); await js(`document.querySelector('#news button').click()`);
  releases = had; await js(`document.querySelector('[data-sky=day]').click()`); console.log('release notes: checked');
}
await size(1180, 740); await js(`go('display')`);
await js(`document.querySelector('#update').click()`); check(await js(`document.querySelector('#ask').open`), 'it updates without asking'); await shot('update-ask'); await js(`document.querySelector('#ask [value=yes]').click()`);
await until(`document.querySelector('#toast').textContent.includes("isn't the file")`, 'a wrong download is not refused');
check(fs.readFileSync(exe).equals(before) && !fs.existsSync(path.join(base, 'cnf-launcher-update')), 'a wrong download changed something');
check(await js(`!document.querySelector('#update').disabled`), 'the update can\'t be tried again');
const kept = text(ini); if (linux) problems.push(...await js('__bad'));
release(crypto.createHash('sha256').update(file).digest('hex'));
ending = true; await js(`document.querySelector('#update').click()`); await js(`setTimeout(() => document.querySelector('#ask [value=yes]').click(), 50)`);
const old = path.join(base, linux ? 'cnf-launcher-old' : 'cnf-launcher-old.exe'); let fresh = false;
for (let i = 0; i < 300 && !fresh; i++) { await sleep(100); try { fresh = fs.readFileSync(exe).equals(later) && !fs.existsSync(old); } catch {} }
check(fresh, 'the update was not installed, or the new launcher did not open'); await sleep(1500);
check(text(ini) === kept && !fs.existsSync(path.join(base, 'cnf-launcher-update')), 'the update changed more than the launcher');
console.log('updates: checked');

check(!problems.length, `errors on the page: ${problems.join('\n')}`);
console.log(`\n${checks} checks, ${failed} failed`);
await end(failed ? 1 : 0);
