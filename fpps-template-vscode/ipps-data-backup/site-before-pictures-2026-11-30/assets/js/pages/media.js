// videos.html — YouTube clips open in a pop-up player (reference: วิดีโอ page)
import '../shell.js';
import { $, esc, icon, data, fail } from '../core.js';
import { reveal } from '../ui.js';

const box = $('[data-videos]');
try {
  const videos = await data.videos();
  box.innerHTML = videos.map((v) => `<article class="card vcard" data-reveal>
      <button class="card__media" type="button" data-video="${esc(v.id)}" data-title="${esc(v.title)}" aria-label="เล่นวิดีโอ ${esc(v.title)}" style="border:0;padding:0;cursor:pointer;width:100%">
        <img src="${esc(v.thumb)}" alt="" loading="lazy"><span class="vcard__play"><span>${icon('play')}</span></span></button>
      <div class="card__body"><h3 class="card__title">${esc(v.title)}</h3><div class="card__meta"><span>${icon('video')} YouTube · Fpps Thailand</span></div></div>
    </article>`).join('');
  reveal(box);
} catch (err) {
  fail(box, err);
}
