// Section heading pictures of the old www.fpps.or.th ("กิจกรรม", "สิ่งพิมพ์", "Link" …), shown at the top of
// the home blocks, the list pages and the content pages.
import { esc } from './core.js';

const PIC = 'uploads/images/';
// by category / section / page: [2020 picture, picture of the older pages ('' = none), text for screen readers]
const HEADS = {
  'recommended-media': ['media2020.gif', 'media.gif', 'แนะนำสื่อความรู้'],
  'educational-media': ['educationalmedia.gif', 'educationalmedia.gif', 'สื่อการศึกษา'],
  article: ['article2020.gif', 'article.gif', 'บทความ'],
  articles: ['article2020.gif', 'article.gif', 'บทความ'],
  radio: ['radioprogram.gif', 'radioprogram.gif', 'รายการวิทยุ'],
  activities: ['activities2020.gif', 'activities2020.gif', 'กิจกรรม'],
  publications: ['publication2020.gif', 'publication2020.gif', 'สิ่งพิมพ์'],
  'ipps-last-year': ['ippsinlastyear2020.gif', 'ippsinlastyear.gif', 'IPPS in last year'],
  about: ['aboutippsthai2020.gif', 'aboutippsthai2020.gif', 'เกี่ยวกับสถาบันนโยบายศึกษา'],
  english: ['aboutippseng2020.gif', 'aboutippseng2020.gif', 'About IPPS'],
  'publications-en': ['publicationeng2020.gif', 'publicationeng2020.gif', 'Publications'],
  'radio-en': ['radioprogrameng.gif', 'radioprogrameng.gif', 'Radio Programme'],
  'educational-media-en': ['educationalmediaeng.gif', 'educationalmediaeng.gif', 'Educational Media'],
  contact: ['contact.gif', 'contact.gif', 'Contact: ติดต่อเรา'],
  sitemap: ['sitemap.gif', 'sitemap.gif', 'Site map: ผังเว็บไซต์'],
  elibrary: ['elibrary2020.gif', '', 'e-Library'],
  links: ['links2020.gif', 'links2020.gif', 'Link: เว็บไซต์แนะนำ'],
  newsletter: ['oldnewspdf2020.gif', 'oldnews.gif', 'จดหมายข่าว'],
};

/** <img> of the old site's heading picture for a category, section or page ('' if there is none). older = the pre-2020 pictures */
export function oldHeadImg(key, older = false) {
  const h = HEADS[key];
  const file = h && (older ? h[1] : h[0]);
  return file ? `<img src="${PIC}${file}" alt="${esc(h[2])}">` : '';
}
