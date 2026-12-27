'use strict';

const trace = window.DelayTrace;
const byId = id => document.getElementById(id);
const source = byId('source');
const errorBox = byId('error');
const list = byId('request-list');
const search = byId('request-search');
const stageData = trace.stages;
const statusText = { slow: '지연', incomplete: '종료 미기록', ok: '정상' };
let requests = [];
let selected;
let loadVersion = 0;
const num = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 1 });
const ms = value => `${num.format(value)} ms`;

function el(tag, value, className) {
  const node = document.createElement(tag);
  if (value !== undefined) node.textContent = value;
  if (className) node.className = className;
  return node;
}

function drawList() {
  const term = search.value.trim().toLowerCase();
  const shown = requests.filter(item => item.id.toLowerCase().includes(term));
  list.replaceChildren();
  if (!shown.length) list.append(el('p', '일치하는 요청이 없습니다.', 'empty'));
  for (const item of shown) {
    const button = el('button');
    button.type = 'button';
    button.setAttribute('aria-pressed', String(item.id === selected?.id));
    const parts = [ms(item.elapsedMs)];
    if (item.slow) parts.push(`지연 ${item.slow}개`);
    if (item.incomplete) parts.push(`미완료 ${item.incomplete}개`);
    button.append(el('strong', item.id), el('span', parts.join(' · '), 'request-meta'));
    button.addEventListener('click', () => {
      selected = item;
      for (const row of list.querySelectorAll('button')) row.setAttribute('aria-pressed', String(row === button));
      drawTimeline();
    });
    list.append(button);
  }
}

function drawTimeline() {
  byId('selected-id').textContent = selected.id;
  byId('elapsed').replaceChildren(el('small', '관측된 경과 시간'), document.createTextNode(ms(selected.elapsedMs)));
  const slowest = selected.longestSlow;
  byId('summary').textContent = [
    slowest ? `가장 오래 걸린 지연 단계 · ${stageData[slowest.stage].label} ${ms(slowest.duration)}` : '기준을 넘긴 완료 단계 없음',
    selected.incomplete ? `종료 미기록 ${selected.incomplete}개` : ''
  ].filter(Boolean).join(' · ');
  const axis = Math.max(1, selected.elapsedMs);
  const scale = el('div', undefined, 'scale');
  const ticks = el('div', undefined, 'ticks');
  for (const value of [0, selected.elapsedMs / 2, selected.elapsedMs]) ticks.append(el('span', ms(value)));
  scale.append(el('span', '요청 시작 기준'), ticks, el('span', '소요 시간'));
  const rows = [scale];
  for (const span of selected.spans) {
    const config = stageData[span.stage];
    const start = span.startMs - selected.start;
    const row = el('div', undefined, 'span');
    const time = el('div', span.duration === null ? '—' : ms(span.duration), 'span-time');
    time.append(el('small', statusText[span.status], span.status));
    const track = el('div', undefined, 'track');
    const bar = el('div', undefined, span.duration === null ? 'bar incomplete' : 'bar');
    bar.style.setProperty('--bar-color', `var(--${config.color})`);
    bar.style.setProperty('--from', `${Math.min(99.5, (start / axis) * 100)}%`);
    bar.style.setProperty('--width', `${((span.duration ?? 0) / axis) * 100}%`);
    track.title = span.duration === null ? `시작 ${ms(start)} · 종료 미기록`
      : `${ms(start)} → ${ms(start + span.duration)} · 지연 기준 ${ms(span.warnMs)}`;
    track.setAttribute('role', 'img');
    track.setAttribute('aria-label', track.title);
    track.append(bar);
    row.append(el('span', config.label, 'span-label'), track, time);
    rows.push(row);
  }
  byId('timeline').replaceChildren(...rows);
}

function load(text, name) {
  const parsed = trace.parse(text);
  requests = trace.summarize(parsed);
  selected = requests[0];
  search.value = '';
  source.textContent = `${name} · 요청 ${requests.length}건 · 단계 ${parsed.length}건`;
  errorBox.hidden = true;
  drawList();
  drawTimeline();
}

function demo() {
  loadVersion++;
  load(byId('demo-data').textContent, '합성 예제');
}

search.addEventListener('input', drawList);
byId('demo').addEventListener('click', demo);
byId('trace-file').addEventListener('change', async event => {
  const file = event.target.files?.[0];
  if (!file) return;
  const version = ++loadVersion;
  event.target.value = '';
  try {
    if (file.size > trace.limits.bytes) throw Error('파일 크기 한도는 2MiB입니다.');
    const text = await file.text();
    if (version === loadVersion) load(text, file.name);
  } catch (error) {
    if (version !== loadVersion) return;
    errorBox.textContent = error.message;
    errorBox.hidden = false;
  }
});
demo();
