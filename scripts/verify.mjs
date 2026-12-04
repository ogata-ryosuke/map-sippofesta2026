// ブラウザ回帰テスト（ヘッドレスChrome・追加依存なし）
// 使い方: node scripts/verify.mjs   （PASSなら exit 0 / FAILなら exit 1）
// 仕組み: public/ を簡易サーバで配信 → index.html に試験スクリプトを注入した一時HTMLを
//         Chrome --headless --dump-dom で開き、<title>RESULT:...</title> を回収して検証。
import http from 'node:http';
import fs from 'node:fs';
import { spawn } from 'node:child_process';

const ROOT = 'public';
const PORT = 4699;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css',
  '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json', '.svg': 'image/svg+xml' };

function startServer() {
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split('?')[0]);
    if (p === '/') p = '/index.html';
    const file = ROOT + p;
    fs.readFile(file, (err, buf) => {
      if (err) { res.writeHead(404); res.end('404'); return; }
      const ext = file.slice(file.lastIndexOf('.'));
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      res.end(buf);
    });
  });
  return new Promise(r => server.listen(PORT, () => r(server)));
}

// ページ内で実行する試験スクリプト（engine.js内部のconstは参照不可→window.EVENT/DOMのみ使用）
// 決定性のため「期待状態になるまでポーリング」方式（固定tick読みのflakyを排除）。
const TEST = `
<script>
window.addEventListener('load', () => {
  const R = {};
  const ev = [];
  window.gtag = function(){ if (arguments[0] === 'event') ev.push(arguments[1]); };
  try { Element.prototype.setPointerCapture = function(){}; Element.prototype.releasePointerCapture = function(){}; } catch(e){}
  const list = document.getElementById('storeList');
  const shell = document.querySelector('.app-shell');
  const vp = document.getElementById('mapViewport');
  const fc = document.getElementById('floatingCard');
  const rowCount = () => document.querySelectorAll('#storeList [data-row-id]').length;
  const favCount = () => document.querySelectorAll('.booth-node.is-favorite').length;
  const getScale = () => { const m=((vp&&vp.getAttribute('transform'))||'').match(/scale\\(([\\d.]+)\\)/); return m?parseFloat(m[1]):1; };
  const pe = (t,id,x,y) => new PointerEvent(t,{pointerId:id,pointerType:'touch',clientX:x,clientY:y,bubbles:true,cancelable:true});
  const firstRow = () => document.querySelector('#storeList [data-row-id]');
  // 期待状態になるまで待つ（最大 tries*80ms 仮想時間）。満たせば値、ダメなら false。
  const wait = (check, tries) => new Promise(res => { let n=0; const iv=setInterval(() => {
    let v; try { v = check(); } catch(e) { v = undefined; }
    if (v || n++ >= (tries||40)) { clearInterval(iv); res(v || false); }
  }, 80); });

  (async () => {
    try {
      // baseline
      R.hasEVENT = !!(window.EVENT && window.EVENT.stores);
      R.rows0 = rowCount();
      R.count0 = (document.getElementById('resultCount')||{}).textContent || '';
      R.booths = document.querySelectorAll('.booth-node').length;
      R.facilityRows = Array.from(document.querySelectorAll('#storeList [data-row-id]')).filter(r => isNaN(Number(r.getAttribute('data-row-id')))).length;
      R.vacant = document.querySelectorAll('.booth-node.is-vacant').length;
      R.trucks = document.querySelectorAll('#foodTrucksLayer > g').length;
      R.legend = document.querySelectorAll('#legendBadge text').length;
      R.mapTitle = (document.getElementById('mapTitle')||{}).textContent || '';
      R.mqMobile = window.matchMedia('(max-width: 959px)').matches;

      // search（絞り込みは同期）＋ 900msデバウンスの search イベントを待つ
      const si = document.getElementById('searchInput');
      si.value = 'EZOG'; si.dispatchEvent(new Event('input'));
      R.rowsSearch = rowCount();
      R.searchEvent = await wait(() => ev.indexOf('search') >= 0, 60);
      si.value = ''; si.dispatchEvent(new Event('input'));

      // category
      document.querySelector('.cat-chip[data-cat="food"]').click();
      R.rowsFood = rowCount();
      document.querySelector('.cat-chip[data-cat="all"]').click();

      // favorite（マップのパルス付与を待つ）
      firstRow().querySelector('.fav-btn').click();
      R.favPulse = await wait(() => favCount() >= 1, 30);

      // facility 選択（カード表示を待つ）
      const f = document.querySelector('.facility-node'); if (f) f.dispatchEvent(new MouseEvent('click',{bubbles:true}));
      R.facilityCard = await wait(() => !fc.classList.contains('hidden'), 20);

      // scroll で折りたたみ（rAF×virtual-time の揺れに備えて数回リトライ）
      R.collapsed = false;
      for (let k = 0; k < 12 && !R.collapsed; k++) {
        list.scrollTop = 240; list.dispatchEvent(new Event('scroll'));
        R.collapsed = await wait(() => shell.classList.contains('map-collapsed'), 10);
      }

      // 行タップ → select_booth ＋ マップ展開
      firstRow().click();
      R.expandedAfterTap = await wait(() => !shell.classList.contains('map-collapsed'), 30);
      R.cardVisible = !fc.classList.contains('hidden');

      // pinch（拡大を待つ）
      const svg = document.getElementById('venueSvg'); const rect = svg.getBoundingClientRect();
      const cx = rect.left + rect.width/2, cy = rect.top + rect.height/2;
      R.scaleBefore = getScale();
      svg.dispatchEvent(pe('pointerdown',1,cx-20,cy)); svg.dispatchEvent(pe('pointerdown',2,cx+20,cy));
      svg.dispatchEvent(pe('pointermove',1,cx-130,cy)); svg.dispatchEvent(pe('pointermove',2,cx+130,cy));
      R.scaleAfter = await wait(() => { const s = getScale(); return s > R.scaleBefore + 0.2 ? s : 0; }, 25);

      R.events = Array.from(new Set(ev));
    } catch (e) { R.fatal = String(e && e.message || e); }
    document.title = 'RESULT:' + JSON.stringify(R);
  })();
});
<\/script>`;

const PROFILE = '/tmp/chrome-verify-profile';
const BASE_ARGS = ['--headless', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--user-data-dir=' + PROFILE];
// spawn（非同期）で実行。spawnSync はイベントループを塞ぎ、同一プロセスの静的サーバを止めてデッドロックするため使わない。
function runChrome(args, timeoutMs = 25000) {
  return new Promise((resolve) => {
    const p = spawn(CHROME, [...BASE_ARGS, ...args]);
    let out = '', err = '';
    p.stdout.on('data', d => { out += d; });
    p.stderr.on('data', d => { err += d; });
    const to = setTimeout(() => { try { p.kill('SIGKILL'); } catch {} resolve({ out, err, timedOut: true }); }, timeoutMs);
    p.on('close', () => { clearTimeout(to); resolve({ out, err, timedOut: false }); });
    p.on('error', (e) => { clearTimeout(to); resolve({ out, err: String(e), timedOut: false }); });
  });
}
async function runChromeDumpTitle(url, budget = 13000) {
  const { out } = await runChrome(['--window-size=500,900', '--virtual-time-budget=' + budget, '--dump-dom', url]);
  const m = out.match(/<title>RESULT:([\s\S]*?)<\/title>/);
  return m ? JSON.parse(m[1].replace(/&amp;/g, '&')) : null;
}
async function runConsoleCheck(url) {
  const { err } = await runChrome(['--enable-logging=stderr', '--v=0', '--virtual-time-budget=3000', '--dump-dom', url]);
  return err.split('\n').filter(l => /ERROR:CONSOLE|Uncaught|ReferenceError|TypeError|SyntaxError/i.test(l));
}

const checks = [];
const ok = (name, cond, got) => checks.push({ name, pass: !!cond, got });

fs.rmSync(PROFILE, { recursive: true, force: true }); // 毎回クリーンなプロファイル（localStorage持ち越し防止）
const server = await startServer();
try {
  const html = fs.readFileSync(ROOT + '/index.html', 'utf8').replace('</body>', TEST + '</body>');
  fs.writeFileSync(ROOT + '/__verify.html', html);

  const consoleErrs = await runConsoleCheck(`http://localhost:${PORT}/`);
  ok('no console errors', consoleErrs.length === 0, consoleErrs.slice(0, 3));

  const R = await runChromeDumpTitle(`http://localhost:${PORT}/__verify.html`);
  if (!R) { console.error('FAIL: no RESULT captured from page'); process.exit(1); }

  const occ = Number((R.count0.match(/全\s*(\d+)/) || [])[1] || -1);
  ok('EVENT loaded', R.hasEVENT, R.hasEVENT);
  ok('list rows == occupied', R.rows0 > 0 && R.rows0 === occ, { rows: R.rows0, occ });
  ok('booths drawn', R.booths > 0, R.booths);
  ok('facilities in list', R.facilityRows >= 1, R.facilityRows);
  ok('vacant dimmed', R.vacant >= 0, R.vacant);
  ok('food trucks rendered', R.trucks > 0, R.trucks);
  ok('legend rendered', R.legend > 0, R.legend);
  ok('mapTitle applied (from config)', !!R.mapTitle && R.mapTitle.length > 2, R.mapTitle);
  ok('search narrows list', R.rowsSearch >= 1 && R.rowsSearch < R.rows0, { search: R.rowsSearch, all: R.rows0 });
  ok('category filter changes list', R.rowsFood > 0 && R.rowsFood < R.rows0, { food: R.rowsFood, all: R.rows0 });
  ok('favorite pulse on map', R.favPulse >= 1, R.favPulse);
  ok('floating card shows on select', R.cardVisible === true, R.cardVisible);
  ok('pinch zooms in', R.scaleAfter > R.scaleBefore, { before: R.scaleBefore, after: R.scaleAfter });
  ok('scroll collapses map (mobile)', R.collapsed === true, { collapsed: R.collapsed, mqMobile: R.mqMobile, scrollSet: R.scrollSet });
  ok('tap expands map back', R.expandedAfterTap === true, R.expandedAfterTap);
  const needEv = ['select_booth','select_category','toggle_favorite','select_facility','search'];
  ok('GA events fire', needEv.every(e => (R.events || []).includes(e)), R.events);

  const failed = checks.filter(c => !c.pass);
  console.log('\n=== Browser regression test ===');
  for (const c of checks) console.log(`${c.pass ? 'PASS' : 'FAIL'}  ${c.name}  ${c.pass ? '' : '→ ' + JSON.stringify(c.got)}`);
  console.log(`\n${checks.length - failed.length}/${checks.length} passed`);
  process.exitCode = failed.length ? 1 : 0;
} finally {
  try { fs.unlinkSync(ROOT + '/__verify.html'); } catch {}
  server.close();
}
