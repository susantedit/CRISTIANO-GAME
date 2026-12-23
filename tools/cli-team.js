/* Runs the Claude CLI helpers ONE BY ONE on Opus 5.6 with extra high effort.
   node tools/cli-team.js                     all jobs that are not finished yet
   node tools/cli-team.js audio               one job again
   Each job's brief is context/briefs/<job>.md. If the usage limit is reached it waits for the reset and goes on.
   Close the window or press Ctrl+C to stop. Finished jobs are remembered in context/agents/cli-status.json. */
const { spawn } = require('child_process'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), brief = n => fs.readFileSync(path.join(root, 'context/briefs', n + '.md'), 'utf8'), SF = path.join(root, 'context/agents/cli-status.json');
const status = fs.existsSync(SF) ? JSON.parse(fs.readFileSync(SF, 'utf8')) : {}, save = (n, s) => { status[n] = { state: s, at: new Date().toString().slice(0, 21) }; fs.writeFileSync(SF, JSON.stringify(status, null, 1)); };
const asked = process.argv.slice(2), jobs = asked.length ? asked : ['audio', 'gameplay', 'graphics', 'review'].filter(n => !(status[n] && status[n].state === 'finished'));
const time = () => new Date().toTimeString().slice(0, 5), say = (...a) => console.log(time(), ...a), wait = ms => new Promise(r => setTimeout(r, ms));
const args = ['-p', '--model', 'claude-opus-5-6', '--effort', 'xhigh', '--permission-mode', 'acceptEdits', '--strict-mcp-config', '--no-session-persistence', '--verbose', '--output-format', 'stream-json',
  '--allowedTools', 'Read,Glob,Grep,Edit,Write,Bash(node *)', '--disallowedTools', 'Bash(git *),WebSearch,WebFetch,Agent'];
function untilReset(text) { // "resets 3:15pm" -> milliseconds from now
  const m = /resets\s+(\d{1,2})(?::(\d\d))?\s*(am|pm)/i.exec(text); if (!m) return 15 * 60000;
  const d = new Date(); d.setHours(+m[1] % 12 + (/pm/i.test(m[3]) ? 12 : 0), +(m[2] || 0) + 1, 0, 0); let w = d - Date.now(); if (w < 0) w += 86400000; return w;
}
function run(n) {
  return new Promise(done => {
    const c = spawn('claude', args, { cwd: root, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] }); let buf = '', err = '', last = null, tail = '';
    c.stdin.end(brief('_common') + '\n' + brief(n));
    c.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); let e; try { e = JSON.parse(l); } catch (_) { tail = l; continue; }
      if (e.type === 'assistant') for (const b of e.message.content || []) { if (b.type === 'text' && b.text.trim()) say(`[${n}]`, b.text.trim().split('\n')[0].slice(0, 150)); if (b.type === 'tool_use') { const p = b.input.file_path || b.input.command || b.input.pattern || ''; say(`[${n}]   ${b.name}`, String(p).split('\n')[0].slice(0, 100)); } }
      if (e.type === 'result') last = e; } });
    c.stderr.on('data', d => { err += d; });
    c.on('error', e => done({ ok: false, text: e.message }));
    c.on('close', code => { const text = (last && last.result) || err || tail || ''; done({ ok: !!last && !last.is_error && code === 0, text }); });
  });
}
(async () => {
  if (!jobs.length) return say('Every job is finished. Name a job to run it again: audio, gameplay, graphics, review.');
  say('Jobs, one by one:', jobs.join(', '));
  for (const n of jobs) {
    for (let tries = 0; tries < 6; tries++) {
      say(`[${n}] starting on Opus 5.6, extra high effort`); save(n, 'running'); const r = await run(n);
      if (r.ok) { save(n, 'finished'); say(`[${n}] finished\n${r.text}\n`); break; }
      if (/limit/i.test(r.text)) { const ms = untilReset(r.text); save(n, 'waiting for the usage limit'); say(`[${n}] usage limit reached. Waiting until`, new Date(Date.now() + ms).toTimeString().slice(0, 5)); await wait(ms); tries--; continue; }
      save(n, 'failed'); say(`[${n}] stopped: ${r.text.slice(-300)}`); if (tries >= 1) break; await wait(30000);
    }
  }
  say('All done.');
})();
