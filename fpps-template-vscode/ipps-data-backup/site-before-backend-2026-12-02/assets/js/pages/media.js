// videos.html — YouTube clips open in a pop-up player (reference: วิดีโอ page)
import '../shell.js';
import { $, esc, icon, data, fail } from '../core.js';
import { reveal } from '../ui.js';

const box = $('[data-videos]');
try {
  const videos = await data.videos();
  // the button in the title covers the whole card (.vcard__btn::after), so a click anywhere on the card plays the clip;
  // with "file" in data/videos.json the clip plays from our own MP4 instead of YouTube
  box.innerHTML = videos.map((v) => `<article class="card vcard" data-reveal>
      <div class="card__media" aria-hidden="true"><img src="${esc(v.thumb)}" alt="" loading="lazy"><span class="vcard__play"><span>${icon('play')}</span></span></div>
      <div class="card__body"><h3 class="card__title"><button class="vcard__btn" type="button" data-video="${esc(v.id)}" data-title="${esc(v.title)}"${v.file ? ` data-file="${esc(v.file)}"` : ''} aria-label="เล่นวิดีโอ ${esc(v.title)}">${esc(v.title)}</button></h3>
        <div class="card__meta"><span>${icon('video')} YouTube · Fpps Thailand</span></div></div>
    </article>`).join('');
  reveal(box);
} catch (err) {
  fail(box, err);
}
