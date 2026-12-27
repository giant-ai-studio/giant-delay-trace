const fs = require('node:fs');
const trace = require('./trace.js');
try {
  const path = process.argv[2];
  if (!path) throw Error('사용법: node cli.cjs <trace.json 또는 trace.jsonl>');
  if (fs.statSync(path).size > trace.limits.bytes) throw Error('파일 크기 한도는 2MiB입니다.');
  const report = trace.summarize(trace.parse(fs.readFileSync(path, 'utf8')));
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
} catch (error) {
  process.stderr.write(error.message + '\n');
  process.exitCode = 1;
}
