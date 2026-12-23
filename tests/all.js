/* Runs every scene test and the character test, at most 3 at a time (this PC has 2 cores).
   node tests/all.js            everything, one line each
   node tests/all.js pitch      only the names that contain "pitch" */
const { spawn } = require('child_process'), path = require('path'), only = process.argv[2] || '';
const st = style => ['stadium', { style, palette: ['#ffffff', '#cccccc', '#222222', '#b8943c'], led: 'TEST', night: true }];
const list = [['character'], ['journey', { part: 'plane' }], ['journey', { part: 'airport' }], ['pitch', { style: 'nacional' }], ['pitch', { style: 'andorinha' }], ['street'], ['home'], ['journey', { part: 'lisbon' }], ['gym'], ['training'],
  ...['oldtrafford', 'bernabeu', 'turin', 'portugal', 'riyadh', 'final'].map(st), ...['united', 'madrid', 'goat'].map(theme => ['gallery', { theme, exhibits: [] }])]
  .map(([n, o]) => ({ name: n + (o ? ' ' + (o.part || o.style || o.theme) : ''), args: [n, ...(o ? [JSON.stringify(o)] : [])] })).filter(t => t.name.includes(only));
if (!list.length) { console.log('No test has that name.'); process.exit(1); }
const t0 = Date.now(); let failed = 0;
const run = t => new Promise(done => { const s = Date.now(), c = spawn(process.execPath, [path.join(__dirname, 'smoke.js'), ...t.args]); let out = ''; const kill = setTimeout(() => { out += '\nFAIL\n- took over 90 seconds'; c.kill(); }, 90000);
  c.stdout.on('data', d => out += d); c.stderr.on('data', d => out += d);
  c.on('close', code => { clearTimeout(kill); const ok = code === 0 && /^PASS$/m.test(out); if (!ok) failed++; const info = (out.match(/\d+ triangles.*$/m) || [''])[0];
    console.log(`${ok ? 'PASS' : 'FAIL'} ${t.name} (${((Date.now() - s) / 1000).toFixed(1)} s) ${info}`); if (!ok) console.log(out.slice(out.lastIndexOf('FAIL')).slice(0, 900)); done(); }); });
(async () => { const first = list.shift(); await run(first); await Promise.all([0, 1, 2].map(async () => { while (list.length) await run(list.shift()); })); console.log(failed ? `${failed} FAILED` : 'ALL PASS', `in ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(failed ? 1 : 0); })();
