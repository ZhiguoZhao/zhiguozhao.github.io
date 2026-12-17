const panel = document.querySelector('[data-daily-visitors]');
const site = panel.dataset.dailyVisitors;
const storageKey = 'daily-visitor:' + site;
const firstDay = '2026-12-17';
const dayMs = 86400000;
const shanghaiOffset = 8 * 3600000;
const zh = document.documentElement.lang.startsWith('zh');

function dateKey(timestamp) {
  return new Date(timestamp + shanghaiOffset).toISOString().slice(0, 10);
}

async function counter(day, increment = false) {
  const action = increment ? 'hit' : 'get';
  const url = 'https://abacus.jasoncameron.dev/' + action + '/zhiguozhao.github.io/' + site + '-' + day;
  const response = await fetch(url, {
    credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store',
    signal: AbortSignal.timeout(10000)
  });
  const result = await response.json();
  if (!increment && response.status === 404 && result.error === 'Key not found') return 0;
  if (!response.ok || !Number.isSafeInteger(result.value) || result.value < 0) {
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
  try {
    return await counter(day, true);
  } catch {
    // A lost response may still have incremented the counter. Only retry a read.
    return counter(day);
  }
}

function todayCount(day) {
  if (location.hostname !== 'zhiguozhao.github.io' || navigator.webdriver) return counter(day);
  // Serialize simultaneous page loads across tabs, including both homepage languages.
  if (navigator.locks) return navigator.locks.request(storageKey, () => visit(day));
  return visit(day);
}

function draw(dates, counts) {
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
}

async function update() {
  const now = Date.now();
  const dates = Array.from({length: 7}, (_, i) => dateKey(now - (6 - i) * dayMs));
  const results = await Promise.allSettled(dates.map((day, index) => {
    if (day < firstDay) return;
    return index === 6 ? todayCount(day) : counter(day);
  }));
  draw(dates, results.map(result => result.value));
}

if (document.prerendering) {
  document.addEventListener('prerenderingchange', update, {once: true});
} else {
  update();
}
document.addEventListener('visibilitychange', () => {
  const last = panel.querySelector('.visitor-week > :last-child time');
  if (!document.hidden && last && last.dateTime !== dateKey(Date.now())) update();
});
