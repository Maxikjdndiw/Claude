import { SITE_NAME } from '../config.js';
import { IMAGES, TEXT } from '../content.js';
import { $$, arrow, html, marquee, reveal } from '../ui.js';

const LINKS = [
  { href: '/garderobe', title: 'Garderobe', note: 'Alles auf der Stange', image: IMAGES.linkWardrobe },
  { href: '/outfits', title: 'Outfits', note: 'Looks aus dem Schrank', image: IMAGES.linkOutfits },
  { href: '/kaufcheck', title: 'Kaufcheck', note: 'Erst prüfen, dann kaufen', image: IMAGES.linkBuyCheck },
];

export function render(page) {
  page.innerHTML = html`
    <section class="hero">
      <div class="hero__meta caption">
        <span>${TEXT.issue}</span>
        <span>${TEXT.season}</span>
        <span>S. 01</span>
      </div>
      <h1 class="hero__title display" data-split>
        <span class="hero__line">${TEXT.heroTitle[0]}</span>
        <span class="hero__line hero__line--indent">${TEXT.heroTitle[1]}</span>
      </h1>
      <figure class="card card--offset hero__a" data-reveal data-speed="0.08">
        <img class="mono" src="${IMAGES.heroA}" alt="" />
        <figcaption class="caption">Look 01 / Mantel</figcaption>
      </figure>
      <figure class="card hero__b" data-reveal data-speed="-0.06">
        <img class="mono" src="${IMAGES.heroB}" alt="" />
      </figure>
      <figure class="card card--line hero__c" data-reveal data-speed="0.16">
        <img class="mono" src="${IMAGES.heroC}" alt="" />
      </figure>
      <p class="hero__caption body-small" data-reveal>${TEXT.heroCaption}</p>
    </section>

    ${marquee(TEXT.marquee)}

    <section class="about rule-top">
      <div class="section-label caption"><span>01</span><span>Intro</span></div>
      <h2 class="about__title display" data-split>${TEXT.aboutTitle}</h2>
      <figure class="card card--offset about__img" data-reveal data-speed="0.06">
        <img class="mono" src="${IMAGES.aboutMain}" alt="" />
      </figure>
      <figure class="card about__sketch" data-reveal data-speed="-0.1">
        <img class="mono" src="${IMAGES.aboutSketch}" alt="" />
      </figure>
      <div class="about__text" data-reveal>
        <p class="lead">${TEXT.aboutLead}</p>
        <p class="body-small">${TEXT.aboutBody}</p>
      </div>
    </section>

    <section class="since rule-top">
      <div class="section-label caption"><span>02</span><span>Haltung</span></div>
      <h2 class="since__title display" data-split>
        <span>${TEXT.sinceTitle[0]}</span>
        <span class="since__year">${TEXT.sinceTitle[1]}</span>
      </h2>
      <figure class="card since__img" data-reveal data-speed="0.05">
        <img class="mono" src="${IMAGES.sinceMain}" alt="" />
      </figure>
      <figure class="card card--offset since__small" data-reveal data-speed="-0.12">
        <img class="mono" src="${IMAGES.sinceSmall}" alt="" />
      </figure>
      <ol class="since__notes">
        ${TEXT.sinceNotes.map((note, i) => html`<li data-reveal><span class="caption">0${i + 1}</span>${note}</li>`)}
      </ol>
    </section>

    <section class="jump rule-top">
      <div class="section-label caption"><span>03</span><span>Inhalt</span></div>
      ${LINKS.map(
        (link, i) => html`
          <a class="jump__row" href="${link.href}" data-link data-reveal>
            <span class="caption jump__num">0${i + 1}</span>
            <span class="jump__title display">${link.title}</span>
            <span class="caption jump__note">${link.note}</span>
            ${arrow('ne')}
            <img class="jump__pop mono" src="${link.image}" alt="" />
          </a>
        `,
      )}
    </section>

    <section class="colophon rule-top caption">
      <span>${SITE_NAME}</span>
      <span>Herausgeberin: du</span>
      <span>Auflage: 1</span>
    </section>
  `;

  reveal(page);

  // The hover pop-up image follows the pointer inside its row.
  const rows = $$('.jump__row', page);
  const onMove = (event) => {
    const row = event.currentTarget;
    const box = row.getBoundingClientRect();
    row.style.setProperty('--x', `${event.clientX - box.left}px`);
    row.style.setProperty('--y', `${event.clientY - box.top}px`);
  };
  rows.forEach((row) => row.addEventListener('pointermove', onMove));
}
