const panel = document.querySelector('[data-daily-visitors]');
const site = panel.dataset.dailyVisitors;
const storageKey = 'daily-visitor:' + site;
const cacheKey = 'visitor-counts:' + site;
const snapshotUrl = 'https://raw.githubusercontent.com/ZhiguoZhao/zhiguozhao.github.io/refs/heads/codex/visitor-counts/daily.json';
const firstDay = '2026-12-17';
const dayMs = 86400000;
const shanghaiOffset = 8 * 3600000;
const zh = document.documentElement.lang.startsWith('zh');

function dateKey(timestamp) {
  return new Date(timestamp + shanghaiOffset).toISOString().slice(0, 10);
}

async function request(url, missingIsZero = false) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(url, {
      credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store',
      signal: controller.signal
    });
    const result = await response.json();
    if (missingIsZero && response.status === 404 && result.error === 'Key not found') return {value: 0};
    if (!response.ok) throw new Error('Visitor count unavailable');
    return result;
  } finally {
    clearTimeout(timer);
  }
}

async function counter(day, increment = false) {
  const action = increment ? 'hit' : 'get';
  const url = 'https://abacus.jasoncameron.dev/' + action + '/zhiguozhao.github.io/' + site + '-' + day;
  const result = await request(url, !increment);
  if (!Number.isSafeInteger(result.value) || result.value < 0) {
    throw new Error('Visitor count unavailable');
  }
  return result.value;
}

async function visit(day) {
  // Keep only a date on this browser. The counter receives no visitor identifier.
  try {
    if (localStorage.getItem(storageKey) === day) return counter(day);
    localStorage.setItem(storageKey, day);
  } catch {
    return counter(day);
  }
  return counter(day, true);
}

function todayCount(day) {
  if (location.hostname !== 'zhiguozhao.github.io' || navigator.webdriver) return counter(day);
  // Serialize simultaneous page loads across tabs, including both homepage languages.
  if (navigator.locks) return navigator.locks.request(storageKey, () => visit(day));
  return visit(day);
}

const freshness = document.createElement('p');
panel.querySelector('.visitor-week').after(freshness);

function draw(dates, records, live) {
  const counts = dates.map(day => records[day]?.value);
  const max = Math.max(1, ...counts.filter(Number.isFinite));
  const columns = dates.map((date, index) => {
    const column = document.createElement('div');
    const label = document.createElement('time');
    label.dateTime = date;
    label.textContent = date.slice(5).replace('-', '/');
    const value = document.createElement('b');
    value.textContent = counts[index] ?? '—';
    const bar = document.createElement('span');
    bar.style.height = (counts[index] || 0) / max * 48 + 'px';
    column.append(value, bar, label);
    return column;
  });
  panel.querySelector('.visitor-week').replaceChildren(...columns);
  panel.querySelector('.visitor-total').textContent = counts.at(-1) ?? (zh ? '暂不可用' : 'Unavailable');
  const today = records[dates.at(-1)];
  freshness.hidden = live || !today;
  if (!freshness.hidden) {
    const time = new Date(today.time + shanghaiOffset).toISOString().slice(5, 16).replace('T', ' ');
    freshness.textContent = (zh ? '最近更新于 ' : 'Last updated ') + time + ' (UTC+8)';
  }
}

function cachedCounts() {
  try {
    return JSON.parse(localStorage.getItem(cacheKey)) || {};
  } catch {
    return {};
  }
}

let activeDay;
async function update() {
  const now = Date.now();
  const today = dateKey(now);
  activeDay = today;
  const dates = Array.from({length: 7}, (_, i) => dateKey(now - (6 - i) * dayMs));
  const records = {};
  let live = false;

  function merge(data) {
    if (today !== activeDay) return;
    for (const day of dates) {
      const entry = data?.[day];
      if (!Number.isSafeInteger(entry?.value) || entry.value < 0 || !Number.isFinite(entry.time)) continue;
      if (!records[day] || entry.time > records[day].time) records[day] = entry;
    }
    if (records[today]) draw(dates, records, live);
  }

  if (panel.querySelector('time')) {
    panel.querySelector('.visitor-total').textContent = '…';
    panel.querySelector('.visitor-week').replaceChildren();
    freshness.hidden = true;
  }
  merge(cachedCounts());
  const backup = request(snapshotUrl).then(data => merge(data[site])).catch(() => {});
  const refresh = dates.map(async day => {
    if (day < firstDay) return;
    // A successful read after midnight is final for the preceding day.
    if (day !== today && records[day] && dateKey(records[day].time) > day) return;
    let value;
    try {
      value = day === today ? await todayCount(day) : await counter(day);
    } catch {
      // Retrying a write after a lost response could double-count a visitor.
      await new Promise(resolve => setTimeout(resolve, 800));
      value = await counter(day);
    }
    if (day === today) live = true;
    merge({[day]: {value, time: Date.now()}});
  });
  await Promise.allSettled([backup, ...refresh]);
  if (today !== activeDay) return;
  draw(dates, records, live);
  try {
    localStorage.setItem(cacheKey, JSON.stringify(records));
  } catch {
    // Private browsing can disable storage.
  }
}

if (document.prerendering) {
  document.addEventListener('prerenderingchange', update, {once: true});
} else {
  update();
}
function checkDate() {
  if (!document.hidden && activeDay !== dateKey(Date.now())) update();
}
document.addEventListener('visibilitychange', checkDate);
window.addEventListener('pageshow', checkDate);
setInterval(checkDate, 60000);
