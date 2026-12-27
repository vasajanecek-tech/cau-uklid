(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const canAnimate = () => window.gsap && !motion.matches;
  const count = n => String(n).padStart(2, '0');

  const header = $('#header');
  const menuButton = $('.menu-btn');
  function setMenu(open) {
    header.classList.toggle('expanded', open);
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Zavřít nabídku' : 'Otevřít nabídku');
  }
  menuButton.addEventListener('click', () => setMenu(!header.classList.contains('expanded')));
  document.addEventListener('click', event => {
    if (!header.contains(event.target) || event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('focusin', event => {
    if (!header.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && header.classList.contains('expanded')) {
      setMenu(false);
      menuButton.focus();
    }
  });
  matchMedia('(min-width: 941px)').addEventListener('change', () => setMenu(false));
  const setHeader = () => header.classList.toggle('solid', scrollY > 24);
  window.addEventListener('scroll', setHeader, { passive: true });
  setHeader();

  const scenes = all('.scenes img');
  let active = 0;
  function switchPhoto(dir) {
    active = (active + dir + scenes.length) % scenes.length;
    const photo = scenes[active];
    $('#current').textContent = count(active + 1);
    $('#scene-title').textContent = ['Úklid kanceláří', 'Úklid bytových domů', 'Mytí oken a skel'][active];
    $('.meter i').style.transform = 'translateX(' + active * 100 + '%)';
    if (canAnimate()) {
      gsap.to(scenes, {opacity: i => i === active ? 1 : 0, duration: .8, overwrite: 'auto', ease: 'power2.inOut'});
      gsap.fromTo(photo, {scale: 1.035}, {scale: 1, duration: 1.45, ease: 'power2.out', overwrite: 'auto'});
      gsap.fromTo('#scene-title', {opacity: 0, y: 6}, {opacity: 1, y: 0, duration: .48, overwrite: true});
    } else {
      scenes.forEach((img, i) => img.style.opacity = i === active ? '1' : '0');
    }
  }
  $('.gallery-controls .prev').addEventListener('click', () => switchPhoto(-1));
  $('.gallery-controls .next').addEventListener('click', () => switchPhoto(1));

  const form = $('#poptavka');
  const photos = all('.service-photo img');
  const details = all('.service-list details');
  details.forEach((panel, i) => panel.addEventListener('toggle', () => {
    if (!panel.open) return;
    details.forEach(other => { if (other !== panel) other.open = false; });
    photos.forEach((img, j) => img.classList.toggle('visible', i === j));
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  }));
  all('[data-service]').forEach(link => link.addEventListener('click', () => {
    form.elements.sluzba.value = link.dataset.service;
    $('#fallback').hidden = true;
  }));
  const quotes = all('.quotes figure');
  let currentQuote = 0;
  function switchQuote(dir) {
    currentQuote = (currentQuote + dir + quotes.length) % quotes.length;
    quotes.forEach((figure, i) => figure.hidden = currentQuote !== i);
    $('#quote-count').textContent = count(currentQuote + 1) + ' / ' + count(quotes.length);
    if (canAnimate()) gsap.fromTo(quotes[currentQuote], {opacity: 0, y: 10}, {opacity: 1, y: 0, duration: .5, overwrite: true});
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  }
  $('.quote-buttons .prev').addEventListener('click', () => switchQuote(-1));
  $('.quote-buttons .next').addEventListener('click', () => switchQuote(1));

  all('[data-info]').forEach(button => button.addEventListener('click', () => {
    const open = $('dialog[open]');
    if (open) open.close();
    document.getElementById(button.dataset.info).showModal();
  }));
  all('dialog').forEach(dialog => dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  }));

  const fallback = $('#fallback');
  const message = $('textarea', fallback);
  const copy = $('button', fallback);
  const copyLabel = copy.textContent.trim();
  form.addEventListener('input', event => {
    if (event.target !== message) fallback.hidden = true;
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    const field = name => String(data.get(name) || '').trim();
    const subject = 'Poptávka úklidu' + (field('sluzba') ? ' – ' + field('sluzba') : '');
    const body = ['Dobrý den,', '', 'mám zájem o vaše úklidové služby.', field('sluzba'), '', field('zprava'), '', 'Děkuji a přeji pěkný den.', field('jmeno'), field('email')].join('\r\n');
    message.value = body;
    copy.textContent = copyLabel;
    fallback.hidden = false;
    location.href = 'mailto:cau.uklid@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  });
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(message.value);
      copy.textContent = 'Zkopírováno';
    } catch {
      message.focus();
      message.select();
      copy.textContent = 'Zkopírujte označený text';
    }
  });

  if (!canAnimate()) return;
  if (window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    all('.reveal').forEach(el => gsap.from(el, {
      y: 24, opacity: 0, duration: .86, ease: 'power3.out',
      scrollTrigger: {trigger: el, start: 'top 96%', once: true}
    }));
  }
  if (location.hash || scrollY > 16 || performance.getEntriesByType('navigation')[0]?.type === 'back_forward') return;
  const intro = $('.intro');
  const path = $('path', intro);
  const length = path.getTotalLength();
  const content = all('body > header, body > main, body > footer, body > a.skip');
  const text = all('.hero-copy > *, .gallery-controls');
  const timeline = gsap.timeline({paused: true});
  let finished = false;
  function dismiss() {
    intro.hidden = true;
    content.forEach(el => el.inert = false);
    window.removeEventListener('keydown', escapeIntro);
    window.removeEventListener('wheel', skip);
    window.removeEventListener('touchmove', skip);
  }
  function skip() {
    if (finished) return;
    finished = true;
    timeline.kill();
    dismiss();
    gsap.set([...text, scenes[0]], {clearProps: 'transform,opacity,visibility'});
  }
  function escapeIntro(event) {
    if (event.key === 'Escape') skip();
  }
  $('.skip-intro').addEventListener('click', skip);
  window.addEventListener('keydown', escapeIntro);
  window.addEventListener('wheel', skip, {passive: true});
  window.addEventListener('touchmove', skip, {passive: true});
  motion.addEventListener('change', skip, {once: true});
  timeline
    .fromTo(path, {strokeDasharray: length, strokeDashoffset: length}, {strokeDashoffset: 0, duration: 1.16, ease: 'power2.inOut'}, 0)
    .to('.intro-mark img', {opacity: 1, duration: .55}, .87)
    .to(path, {opacity: 0, duration: .35}, 1.16)
    .fromTo('.intro-mark', {scale: .9}, {scale: 1, duration: 1.8, ease: 'power1.out'}, 0)
    .to('.intro-mark, .skip-intro', {opacity: 0, y: -16, duration: .46, ease: 'power2.in'}, 1.65)
    .to(intro, {clipPath: 'inset(0% 0% 100% 0%)', duration: 1.04, ease: 'power3.inOut', onComplete: dismiss}, 1.85)
    .fromTo(scenes[0], {scale: 1.065}, {scale: 1, duration: 2, ease: 'power3.out', clearProps:'transform'}, 2.03)
    .from(text, {y: 23, opacity: 0, stagger: .08, duration: .9, ease: 'power3.out', clearProps:'transform,opacity'}, 2.29)
    .call(() => finished = true);
  intro.hidden = false;
  content.forEach(el => el.inert = true);
  timeline.play();
})();
