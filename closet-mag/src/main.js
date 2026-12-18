import './styles/base.css';
import './styles/editorial.css';
import './styles/rail.css';
import './styles/forms.css';
import './styles/motion.css';
import { api } from './api.js';
import { SITE_NAME } from './config.js';
import { TEXT } from './content.js';
import { enhance, settle, startMotion } from './motion.js';
import { renderLogin } from './pages/login.js';
import { $, $$, go, html, marquee } from './ui.js';

const ROUTES = {
  '/': () => import('./pages/start.js'),
  '/garderobe': () => import('./pages/wardrobe.js'),
  '/neu': () => import('./pages/add.js'),
  '/outfits': () => import('./pages/outfits.js'),
  '/kaufcheck': () => import('./pages/buycheck.js'),
};

const NAV_LEFT = [
  ['/garderobe', 'Garderobe'],
  ['/outfits', 'Outfits'],
];
const NAV_RIGHT = [
  ['/kaufcheck', 'Kaufcheck'],
  ['/neu', 'Hinzufügen'],
];

const TABS = [
  ['/', 'Start'],
  ['/garderobe', 'Garderobe'],
  ['/neu', 'Neu'],
  ['/outfits', 'Outfits'],
  ['/kaufcheck', 'Kaufcheck'],
];

const app = $('#app');
let cleanup = null;

const navLinks = (links) => links.map(([href, label]) => html`<a href="${href}" data-link>${label}</a>`);

function shell() {
  app.innerHTML = html`
    <header class="topnav">
      <nav class="topnav__side">
        <button class="topnav__menu" type="button" aria-expanded="false" data-menu>Menü</button>
        ${navLinks(NAV_LEFT)}
      </nav>
      <a class="wordmark" href="/" data-link>${SITE_NAME}</a>
      <nav class="topnav__side topnav__side--right">
        ${navLinks(NAV_RIGHT)}
      </nav>
      <span class="topnav__progress" aria-hidden="true"></span>
    </header>
    <nav class="tabbar" aria-label="Hauptnavigation">
      ${TABS.map(([href, label]) => html`<a class="tabbar__item ${href === '/neu' ? 'tabbar__item--add' : ''}" href="${href}" data-link>${label}</a>`)}
    </nav>
    <div class="menu" hidden>
      <nav class="menu__links">
        <a href="/" data-link>Start</a>
        ${navLinks([...NAV_LEFT, ...NAV_RIGHT])}
      </nav>
      <button class="menu__logout caption" type="button" data-logout>Abmelden</button>
    </div>
    <main id="page"></main>
    <footer class="footer">
      ${marquee(TEXT.marquee)}
      <div class="footer__row caption">
        <span>${SITE_NAME}</span>
        <span>${TEXT.footer}</span>
        <button type="button" class="caption" data-logout>Abmelden</button>
      </div>
    </footer>
  `;
}

function setMenu(open) {
  const menu = $('.menu');
  if (!menu) return;
  menu.hidden = !open;
  $('[data-menu]').setAttribute('aria-expanded', String(open));
  $('[data-menu]').textContent = open ? 'Schließen' : 'Menü';
  document.body.classList.toggle('no-scroll', open);
}

async function render() {
  if (!$('#page')) return;
  const path = location.pathname.replace(/\/+$/, '') || '/';
  const load = ROUTES[path] || ROUTES['/'];
  setMenu(false);
  $$('.topnav a[data-link], .menu a[data-link], .tabbar a').forEach((a) =>
    a.classList.toggle('is-current', a.getAttribute('href') === path),
  );
  if (cleanup) cleanup();
  cleanup = null;
  const page = document.createElement('div');
  page.className = 'view';
  page.innerHTML = '<div class="loading caption">Lädt</div>';
  $('#page').replaceChildren(page);
  const module = await load();
  window.scrollTo(0, 0);
  document.body.classList.remove('nav-hidden');
  cleanup = (await module.render(page)) || null;
  enhance(page);
  settle();
}

function startApp() {
  shell();
  render();
}

function showLogin() {
  if (cleanup) cleanup();
  cleanup = null;
  api.clear();
  renderLogin(app, startApp);
}

document.addEventListener('click', (event) => {
  const link = event.target.closest('a[data-link]');
  if (link && !event.metaKey && !event.ctrlKey && link.origin === location.origin) {
    event.preventDefault();
    go(link.pathname);
    return;
  }
  if (event.target.closest('[data-menu]')) setMenu($('.menu').hidden);
  if (event.target.closest('[data-logout]')) api.logout().finally(showLogin);
});

window.addEventListener('popstate', render);
window.addEventListener('session-expired', showLogin);

document.title = SITE_NAME;
startMotion();
api.session().then(startApp, showLogin);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('/sw.js');
}
