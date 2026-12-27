const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const trace = require('./trace.js');

test('synthetic fixture: overlapping, normal and unclosed requests', () => {
  const reports = trace.summarize(trace.parse(fs.readFileSync(__dirname + '/demo.json', 'utf8')));
  assert.deepEqual(reports.map(x => [x.elapsedMs, x.slow, x.incomplete]), [[4490, 3, 0], [483, 0, 0], [1430, 1, 1]]);
  assert.equal(reports[0].longestSlow.stage, 'pc_work');
  assert.equal(reports[2].spans[1].duration, null);
});

test('JSONL: BOM, empty lines, interleaved IDs and exact threshold', () => {
  const input = '\uFEFF{"requestId":"second","stage":"render","startMs":100,"endMs":300}\n\n' +
    '{"requestId":"first","stage":"relay_queue","startMs":5,"endMs":6}\n' +
    '{"requestId":"second","stage":"pc_work","startMs":0,"endMs":90,"warnMs":100}';
  const [second, first] = trace.summarize(trace.parse(input));
  assert.equal(second.slow, 1);
  assert.equal(second.elapsedMs, 300);
  assert.equal(second.spans[0].stage, 'pc_work');
  assert.equal(first.elapsedMs, 1);
});

test('invalid records fail before any request analysis', () => {
  for (const row of [
    {requestId: 'one', stage: 'render', startMs: 4, endMs: 3},
    {requestId: 'one', stage: '__proto__', startMs: 0},
    {requestId: '<img>', stage: 'render', startMs: 0},
    {requestId: 'one', stage: 'render', startMs: '0'},
    {requestId: 'one', stage: 'render', startMs: 0, warnMs: -1}
  ]) assert.throws(() => trace.parse(JSON.stringify([row])));
  assert.throws(() => trace.parse(''), /기록/);
  assert.throws(() => trace.parse('[]'), /5,000/);
  assert.throws(() => trace.parse('{}\n{broken'), /2행/);
  assert.throws(() => trace.parse(' '.repeat(trace.limits.bytes + 1)), /2MiB/);
});
