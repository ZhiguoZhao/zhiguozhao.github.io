const papers = document.querySelectorAll('article');
const filters = document.querySelectorAll('.filters button');
const languageLink = document.querySelector('.lang');
const languagePath = languageLink.getAttribute('href');
const publications = document.querySelector('#publications');

function filterBy(kind) {
  if (![...filters].some(button => button.dataset.kind === kind)) kind = 'all';
  for (const button of filters) button.setAttribute('aria-pressed', button.dataset.kind === kind);
  for (const paper of papers) paper.hidden = kind !== 'all' && !paper.classList.contains(kind);
  for (const group of publications.querySelectorAll('.paper-group')) {
    group.hidden = !group.querySelector('article:not([hidden])');
  }
  const params = kind === 'all' ? '' : '?type=' + kind;
  languageLink.setAttribute('href', languagePath + params);
  return params;
}
for (const button of filters) {
  button.onclick = () => {
    const params = filterBy(button.dataset.kind);
    if (location.protocol !== 'file:') history.replaceState(null, '', location.pathname + params + location.hash);
  };
}
filterBy(new URLSearchParams(location.search).get('type'));

const navLinks = [...document.querySelectorAll('.section')];
const sections = navLinks.map(link => document.querySelector(link.hash));
const masthead = document.querySelector('.masthead');
function updateNav() {
  const top = masthead.offsetHeight + 18;
  const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  let current = sections.findLastIndex(section => section.getBoundingClientRect().top <= top);
  if (atEnd) {
    const target = navLinks.findIndex(link => link.hash === location.hash);
    current = target >= 0 && sections[target].getBoundingClientRect().top >= top - 20
      ? target : sections.length - 1;
  }
  navLinks.forEach((link, i) => {
    if (i === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
addEventListener('scroll', updateNav, {passive:true});
addEventListener('resize', updateNav);
addEventListener('hashchange', updateNav);
updateNav();

const dialog = document.querySelector('#viewer');
const caption = dialog.querySelector('h2');
const large = dialog.querySelector('img');
const bib = dialog.querySelector('pre');
const copy = dialog.querySelector('.copy');
const statusLabel = copy.querySelector('span');
publications.addEventListener('click', event => {
  const button = event.target.closest('.cite, .figure');
  if (!button) return;
  const paper = button.closest('article');
  const showImage = button.classList.contains('figure');
  dialog.classList.toggle('show-image', showImage);
  caption.textContent = showImage ? paper.querySelector('h3').textContent : 'BibTeX';
  large.hidden = !showImage;
  bib.hidden = copy.hidden = showImage;
  if (showImage) {
    large.src = paper.querySelector('img').src;
    large.alt = caption.textContent;
  } else {
    statusLabel.textContent = copy.dataset.label;
    bib.textContent = paper.querySelector('template').content.textContent;
  }
  dialog.showModal();
});
dialog.querySelector('.close').onclick = () => dialog.close();
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
});
copy.onclick = async () => {
  try {
    await navigator.clipboard.writeText(bib.textContent);
  } catch {
    const range = document.createRange();
    range.selectNodeContents(bib);
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    if (!document.execCommand('copy')) {
      statusLabel.textContent = document.documentElement.lang === 'en' ? 'Select and copy manually' : '请手动复制所选内容';
      return;
    }
    selection.removeAllRanges();
  }
  statusLabel.textContent = copy.dataset.done;
};

document.querySelector('#theme-toggle button').onclick = () => {
  const root = document.documentElement;
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('theme', root.dataset.theme); } catch {}
};
