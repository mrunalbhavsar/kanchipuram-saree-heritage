/* =====================================================================
   Scene 8: THE KANCHIPURAM COLLECTION — Powered by <CircularGallery />
   Showcases all 8 real saree model photos in a curved WebGL2 wave gallery
   + keeps the interactive detail modal synced to the centered saree!
   ===================================================================== */

import { mountCircularGallery } from './circular-gallery.js';

const COLLECTION = [
  {
    id: '01',
    image: 'assets/collection-01.jpg',
    text: 'Royal Indigo Blue',
    description: 'Deep indigo-blue brocade silk woven with delicate paisley motifs and a grand ornate pallu.',
    motif: 'Floral Brocade & Paisley',
    zari: 'Silver-Gold Zari',
    length: '6.2m with 0.8m blouse piece'
  },
  {
    id: '02',
    image: 'assets/collection-02.jpg',
    text: 'Ivory & Emerald',
    description: 'Traditional ivory bridal Kanchipuram silk framed in a rich emerald-green gold zari border.',
    motif: 'Bridal Floral Brocade',
    zari: 'Pure Gold Zari',
    length: '6.2m with 0.8m contrast blouse'
  },
  {
    id: '03',
    image: 'assets/collection-03.jpg',
    text: 'Saffron & Maroon',
    description: 'Radiant temple-orange saffron silk paired with a deep maroon and antique-gold zari border.',
    motif: 'Classic Temple Zari',
    zari: 'Antique Gold Zari',
    length: '6.2m with 0.8m contrast blouse'
  },
  {
    id: '04',
    image: 'assets/collection-04.jpg',
    text: 'Pistachio & Rose',
    description: 'Soft sage pistachio-green silk accented with a rose-pink woven border and gold motifs.',
    motif: 'Woven Floral Butta',
    zari: 'Fine Gold Zari',
    length: '6.2m with 0.8m contrast blouse'
  },
  {
    id: '05',
    image: 'assets/collection-05.png',
    text: 'Blush Peach Silk',
    description: 'Delicate blush-peach Kanchipuram silk elevated by an antique espresso-gold zari border.',
    motif: 'Heritage Border Medallion',
    zari: 'Antique Gold Zari',
    length: '6.2m with 0.8m contrast blouse'
  },
  {
    id: '06',
    image: 'assets/collection-06.jpg',
    text: 'Crimson Temple Red',
    description: 'Vibrant bridal crimson-red silk with a broad luminous golden zari border and rich pallu.',
    motif: 'Bridal Temple & Butta',
    zari: 'Pure Bridal Gold Zari',
    length: '6.2m with 0.8m blouse piece'
  },
  {
    id: '07',
    image: 'assets/collection-07.jpg',
    text: 'Dusty Rose & Olive',
    description: 'Refined dusty-rose tissue silk bordered with rich olive-green and antique-gold zari stripes.',
    motif: 'Fine Striped Zari',
    zari: 'Antique Gold Zari',
    length: '6.2m with 0.8m contrast blouse'
  },
  {
    id: '08',
    image: 'assets/collection-08.jpg',
    text: 'Peacock Tissue Blue',
    description: 'Luminous peacock-blue tissue silk shimmering with metallic copper-gold dual-tone sheen.',
    motif: 'Dual-Tone Tissue Weave',
    zari: 'Metallic Gold Tissue',
    length: '6.2m with 0.8m blouse piece'
  }
];

let activeIndex = 0;

const modal = document.getElementById('saree-modal');
const modalClose = document.getElementById('saree-modal-close');
const modalBackdrop = document.getElementById('saree-modal-backdrop');
const modalBuyBtn = document.getElementById('modal-buy-btn');
const modalStatus = document.getElementById('modal-status');
const activeNameEl = document.getElementById('gallery-active-name');
const activeDescEl = document.getElementById('gallery-active-desc');
const buyActiveBtn = document.getElementById('gallery-buy-btn');

function syncActiveBar(idx) {
  activeIndex = idx;
  const item = COLLECTION[idx];
  if (!item) return;
  if (activeNameEl) activeNameEl.textContent = item.text;
  if (activeDescEl) activeDescEl.textContent = item.description;
}

function openModal(item) {
  if (!modal || !item) return;
  document.getElementById('modal-saree-name').textContent = item.text;
  document.getElementById('modal-saree-desc').textContent = item.description;
  document.getElementById('modal-saree-motif').textContent = item.motif;
  document.getElementById('modal-saree-zari').textContent = item.zari;
  document.getElementById('modal-saree-length').textContent = item.length;
  const img = document.getElementById('modal-saree-img');
  img.style.display = 'block';
  img.src = item.image;
  img.alt = `${item.text} Kanchipuram silk saree`;
  modalStatus.textContent = '';
  modalBuyBtn.textContent = 'Reserve This Saree';
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  if (!modal) return;
  modal.classList.remove('is-open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

if (modalClose) modalClose.addEventListener('click', closeModal);
if (modalBackdrop) modalBackdrop.addEventListener('click', closeModal);
if (modalBuyBtn) {
  modalBuyBtn.addEventListener('click', () => {
    modalBuyBtn.textContent = 'Added to Bag ✓';
    modalStatus.textContent = 'Our heritage stylist will reach out to confirm your weave reservation.';
  });
}
if (buyActiveBtn) {
  buyActiveBtn.addEventListener('click', () => openModal(COLLECTION[activeIndex]));
}
window.addEventListener('keydown', e => {
  if (e.key === 'Escape' && modal && modal.classList.contains('is-open')) closeModal();
});

const mount = document.getElementById('circular-gallery-mount');
const gallery = mountCircularGallery(mount, {
  items: COLLECTION,
  bend: 2.8,
  itemSize: 0.96,
  itemAspect: 0.72,
  gap: 0.24,
  borderRadius: 0.055,
  wave: 1.0,
  fadeEdges: 0.12,
  shadow: 0.34,
  textColor: '#f9e4a8',
  font: '600 32px "Cormorant Garamond", Georgia, serif',
  showTitles: true,
  scrollSpeed: 2.0,
  scrollEase: 0.05,
  snap: true,
  autoScroll: 0.48,
  openOnClick: true,
  intro: true,
  onActiveChange: idx => syncActiveBar(idx)
});

syncActiveBar(0);

const prevBtn = document.getElementById('gallery-prev');
const nextBtn = document.getElementById('gallery-next');
if (prevBtn && gallery) prevBtn.addEventListener('click', () => gallery.prev());
if (nextBtn && gallery) nextBtn.addEventListener('click', () => gallery.next());

const section = document.getElementById('collection-section');
if (section) {
  new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) section.classList.add('is-revealed');
      });
    },
    { threshold: 0.1 }
  ).observe(section);
}
