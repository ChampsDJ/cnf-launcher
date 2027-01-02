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
let releases = [], file = Buffer.alloc(0);
const hub = http.createServer((q, a) => { if (q.url === '/releases') a.end(JSON.stringify(releases)); else if (q.url === '/file') a.end(file); else { a.statusCode = 404; a.end(); } });
await new Promise((r) => hub.listen(0, '127.0.0.1', r));
const port = 9377, here2 = `http://127.0.0.1:${hub.address().port}/`;
const env = { ...process.env, CNF_LAUNCHER_ROOT: root, CNF_LAUNCHER_UPDATES: here2, ...(linux ? { XDG_DATA_HOME: path.join(base, 'appdata'), TAURI_WEBVIEW_AUTOMATION: 'true' } : { LOCALAPPDATA: path.join(base, 'appdata'), WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: `--remote-debugging-port=${port}` }) };
if (linux) delete env.LOCALAPPDATA;
const app = linux ? spawn('WebKitWebDriver', [`--port=${port}`], { env, stdio: 'inherit' }) : spawn(exe, [], { env });
const problems = []; let failed = 0, checks = 0;
const check = (ok, what) => { checks++; if (!ok) { failed++; console.log('FAIL', what); } };
// Only what runs from this test's own folder is stopped.
const stop = () => { app.kill(); try { if (linux) execFileSync('pkill', ['-f', `^${base}/`]); else execFileSync('powershell', ['-NoProfile', '-Command', `Get-Process cnf-launcher -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq '${exe}' } | Stop-Process -Force`]); } catch {} };
const end = async (code) => { stop(); await sleep(1500); try { fs.rmSync(cnfFolder, { force: true }); fs.rmSync(base, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 }); } catch {} process.exit(code); };
process.on('unhandledRejection', (e) => { console.log('FAIL', e); end(1); });
setTimeout(() => { console.log('FAIL took too long'); end(1); }, 12 * 60_000).unref();

// The launcher's page: through the browser's own tools on Windows, through WebDriver on Linux.
let js, shot, size;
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
  const cdp = (method, params = {}) => new Promise((r) => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
  js = async (s) => { const r = await cdp('Runtime.evaluate', { expression: s, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(`${s.slice(0, 90)} -> ${r.result.exceptionDetails.exception?.description}`); return r.result.result.value; };
  shot = async (n) => fs.writeFileSync(path.join(out, `${n}.png`), Buffer.from((await cdp('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'));
  size = (width, height) => cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await cdp('Runtime.enable'); await cdp('Log.enable');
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
const t=[...document.querySelectorAll('#tabs button')];for(let i=1;i<t.length;i++)if(R(t[i]).left<R(t[i-1]).right-1)o.push('tabs overlap');
if(document.documentElement.scrollWidth>W||document.documentElement.scrollHeight>H)o.push('page scrolls');return o.join('; ')})()`;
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
  for (const n of ['day', 'night', 'party']) { await js(`document.querySelector('[data-sky=${n}]').click()`); await sleep(700); const r = await js(fits); check(!r, `${w}x${h} ${n}: ${r}`); if (w === 1180 || h === 640 || h === 540) await shot(`${w}x${h}-${n}`); }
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
await js(`save({ '@vram_cap': '6144', '@skip_intro': 'on' }); writing`); await js(`for (let i = 0; i < 3; i++) document.querySelector('#play').click()`);
await until(`document.querySelector('#word').textContent === 'Running'`, 'Running is not shown');
if (linux) await until(`document.querySelector('#status').textContent.includes('Downloading Proton')`, 'the download is not shown');
check(await js(`!document.querySelector('#toast').classList.contains('in') || !document.querySelector('#toast').textContent.includes('already')`), 'a double click on Play is an error');
for (let i = 0; i < (real ? 4000 : 100) && !fs.existsSync(at('bin/seen.txt')); i++) await sleep(100);
check((await js(`call('play').then(() => '', (e) => e)`)).includes('already running'), 'could be started twice');
check((await js(`call('backup_saves').then(() => '', (e) => e)`)).includes('Close the game first'), 'saves could be copied during the game');
check((await js(`call('player_choose', { id: 2 }).then(() => '', (e) => e)`)).includes('Close the game first'), 'the player could be changed during the game');
check(await js(`document.body.classList.contains('still') && document.getAnimations().filter((a) => a.playState === 'running').length === 0`), 'something is animated during the game');
await until(`document.querySelector('#status').textContent.includes('exit code 7')`, 'the exit code is not shown', real ? 120000 : 30000);
check(text('logs/launcher-intro.txt').trim() === 'shortened' && text('bin/after.txt') === 'intro=shortened', `Skip Intro Video: ${text('logs/launcher-intro.txt').trim()}, ${text('bin/after.txt')}`);
if (!linux || real) check(text('data/GameSave/from-cnf/save') === 'cnf', 'a save of cnf did not end up in the data folder');
const seen = text('bin/seen.txt'); for (const s of ['game_scarlett_master.exe', 'CNF_PIPELINE_WAIT_MS=0', 'CNF_LOCAL_BUDGET_MIB=6144']) check(seen.includes(s), `cnf.exe was started without ${s}`);
check(fs.realpathSync(cnfFolder).toLowerCase() === fs.realpathSync(at('data')).toLowerCase(), 'the folder link leads elsewhere');
await js(`call('backup_saves')`); const b = fs.readdirSync(at('save-backups')); await js(`document.querySelector('#toast').classList.remove('in')`); check(b.length === 1 && fs.readFileSync(at('save-backups', b[0], 'one/save'), 'utf8') === 'one', 'the backup is not complete');
console.log('play and backup: checked');

if (real) {
  // A second start, with the prefix there and the link in it.
  fs.rmSync(at('bin/seen.txt')); await js(`document.querySelector('#play').click()`);
  for (let i = 0; i < 1000 && !fs.existsSync(at('bin/seen.txt')); i++) await sleep(100);
  await until(`document.querySelector('#status').textContent.includes('exit code 7')`, 'the second start went wrong', 120000);
  check(text('data/GameSave/from-cnf/save') === 'cnf' && fs.lstatSync(cnfFolder).isSymbolicLink(), 'the folder link did not last');
}

// ---- opened twice: the second one leaves ----
const second = spawn(exe, [], { env }); let left = false; second.on('exit', () => { left = true; });
for (let i = 0; i < 80 && !left; i++) await sleep(100); check(left, 'two launchers on one folder'); if (!left) second.kill();

// ---- updates: nothing new, a download that isn't right, then a good one ----
const asset = linux ? 'cnf-launcher-linux-x64.tar.gz' : 'cnf-launcher.exe', before = fs.readFileSync(exe), later = Buffer.concat([before, Buffer.from('newer')]);
const release = (sum) => { releases = [{ tag_name: linux ? 'v99.0' : 'linux-v99.0', assets: [] }, { tag_name: `${linux ? 'linux-' : ''}v9.9`, assets: [{ name: asset, browser_download_url: `${here2}file`, digest: `sha256:${sum}` }] }]; };
check(await js('look()') === null && await js(`document.querySelector('#update').hidden`), 'an update is offered without one');
if (linux) { fs.mkdirSync(path.join(base, 'pack')); fs.writeFileSync(path.join(base, 'pack/cnf-launcher'), later, { mode: 0o755 }); execFileSync('tar', ['-czf', path.join(base, 'pack.tar.gz'), '-C', path.join(base, 'pack'), 'cnf-launcher']); file = fs.readFileSync(path.join(base, 'pack.tar.gz')); } else file = later;
release('0'.repeat(64)); check(await js('look()') === '9.9', 'the newer version is not found');
await js(`document.querySelector('[data-sky=day]').click()`);
for (const [w, h] of [[1020, 540], [1180, 740]]) { await size(w, h); await sleep(300); const r = await js(fits); check(!r, `with an update, ${w}x${h}: ${r}`); await shot(`update-${w}`); }
await js(`go('game')`); await sleep(400); await shot('game-tab'); await js(`go('display')`);
await js(`document.querySelector('#update').click()`); check(await js(`document.querySelector('#ask').open`), 'it updates without asking'); await shot('update-ask'); await js(`document.querySelector('#ask [value=yes]').click()`);
await until(`document.querySelector('#toast').textContent.includes("isn't the file")`, 'a wrong download is not refused');
check(fs.readFileSync(exe).equals(before) && !fs.existsSync(path.join(base, 'cnf-launcher-update')), 'a wrong download changed something');
check(await js(`!document.querySelector('#update').disabled`), 'the update can\'t be tried again');
const kept = text(ini); if (linux) problems.push(...await js('__bad'));
release(crypto.createHash('sha256').update(file).digest('hex'));
await js(`document.querySelector('#update').click()`); await js(`setTimeout(() => document.querySelector('#ask [value=yes]').click(), 50)`);
const old = path.join(base, linux ? 'cnf-launcher-old' : 'cnf-launcher-old.exe'); let fresh = false;
for (let i = 0; i < 300 && !fresh; i++) { await sleep(100); try { fresh = fs.readFileSync(exe).equals(later) && !fs.existsSync(old); } catch {} }
check(fresh, 'the update was not installed, or the new launcher did not open'); await sleep(1500);
check(text(ini) === kept && !fs.existsSync(path.join(base, 'cnf-launcher-update')), 'the update changed more than the launcher');
console.log('updates: checked');

check(!problems.length, `errors on the page: ${problems.join('\n')}`);
console.log(`\n${checks} checks, ${failed} failed`);
await end(failed ? 1 : 0);
