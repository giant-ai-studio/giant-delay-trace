(() => {
  'use strict';

  const stages = Object.freeze({
    relay_queue: { label: '중계 대기', color: 'amber', warn: 1000 },
    pc_work: { label: 'PC 처리', color: 'blue', warn: 2000 },
    lock_wait: { label: '잠금 대기', color: 'violet', warn: 500 },
    sqlite_fetch: { label: 'SQLite 결과행 읽기', color: 'cyan', warn: 500 },
    disk_read: { label: '디스크 읽기', color: 'cyan', warn: 500 },
    thread_wait: { label: '스레드 대기', color: 'violet', warn: 500 },
    render: { label: '화면 표시', color: 'green', warn: 200 }
  });
  const limits = { bytes: 2 * 1024 * 1024, rows: 5000 };

  function parse(source) {
    if (new TextEncoder().encode(source).length > limits.bytes) throw Error('파일 크기 한도는 2MiB입니다.');
    const text = source.replace(/^\uFEFF/, '').trim();
    if (!text) throw Error('파일에 추적 기록이 없습니다.');
    let rows;
    try {
      const value = JSON.parse(text);
      rows = Array.isArray(value) ? value : Array.isArray(value?.spans) ? value.spans : [value];
    } catch {
      rows = text.split(/\r?\n/).flatMap((line, index) => {
        if (!line.trim()) return [];
        try { return [JSON.parse(line)]; }
        catch { throw Error(`JSONL ${index + 1}행을 읽을 수 없습니다.`); }
      });
    }
    if (!rows.length || rows.length > limits.rows) throw Error('1~5,000개 단계 기록을 넣어 주세요.');
    return rows.map(validate);
  }

  function validate(row, index) {
    const validTime = value => Number.isFinite(value) && value >= 0 && value <= 8_640_000_000_000_000;
    if (!row || typeof row !== 'object' || !/^[A-Za-z0-9._:-]{1,80}$/.test(row.requestId ?? '') ||
        typeof row.requestId !== 'string' || typeof row.stage !== 'string' || !Object.hasOwn(stages, row.stage) ||
        !validTime(row.startMs) || (row.endMs != null && (!validTime(row.endMs) || row.endMs < row.startMs))) {
      throw Error(`${index + 1}번째 기록의 요청 ID, 단계 또는 시각이 올바르지 않습니다.`);
    }
    const stage = stages[row.stage];
    const warnMs = row.warnMs ?? stage.warn;
    if (!validTime(warnMs)) throw Error(`${index + 1}번째 기록의 지연 기준이 올바르지 않습니다.`);
    const endMs = row.endMs ?? null;
    const duration = endMs === null ? null : endMs - row.startMs;
    return {
      requestId: row.requestId, stage: row.stage, startMs: row.startMs, endMs, duration, warnMs,
      status: duration === null ? 'incomplete' : duration >= warnMs ? 'slow' : 'ok'
    };
  }

  function summarize(rows) {
    const byRequest = new Map();
    for (const row of rows) {
      if (!byRequest.has(row.requestId)) byRequest.set(row.requestId, []);
      byRequest.get(row.requestId).push(row);
    }
    return [...byRequest].map(([id, spans]) => {
      spans.sort((a, b) => a.startMs - b.startMs);
      const start = spans[0].startMs;
      const observedEnd = Math.max(...spans.map(span => span.endMs ?? span.startMs));
      const completed = spans.filter(span => span.endMs !== null);
      const slow = completed.filter(span => span.status === 'slow').sort((a, b) => b.duration - a.duration);
      return { id, spans, start, elapsedMs: observedEnd - start, slow: slow.length,
        incomplete: spans.length - completed.length, longestSlow: slow[0] ?? null };
    });
  }

  const api = Object.freeze({ parse, summarize, stages, limits });
  if (typeof module === 'object' && module.exports) module.exports = api;
  else window.DelayTrace = api;
})();
