// Mobile menu
(function () {
  var toggle = document.querySelector('.menu-toggle');
  var nav = document.getElementById('site-nav');
  if (!toggle || !nav) return;

  function setOpen(open) {
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }

  toggle.addEventListener('click', function () {
    setOpen(!nav.classList.contains('open'));
  });
  nav.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () { setOpen(false); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') setOpen(false);
  });
  // Tapping anywhere outside the open menu closes it
  document.addEventListener('pointerdown', function (e) {
    if (!nav.classList.contains('open')) return;
    if (nav.contains(e.target) || toggle.contains(e.target)) return;
    setOpen(false);
  });
})();

// Newsletter sign-up
// There is no newsletter service connected yet, so for now the form opens an
// email to info@ais-saarland.org with the address filled in. When a service
// (e.g. Brevo, MailerLite, Buttondown) is set up, replace this with its form action.
(function () {
  var form = document.getElementById('newsletter');
  if (!form) return;
  var status = document.getElementById('newsletter-status');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var email = form.email.value.trim();
    if (!email) return;
    var subject = encodeURIComponent('Newsletter sign-up');
    var body = encodeURIComponent('Please add ' + email + ' to the AI Safety Saarland newsletter.');
    window.location.href = 'mailto:info@ais-saarland.org?subject=' + subject + '&body=' + body;
    if (status) status.textContent = 'Thanks! Your email app should open — just press send.';
  });
})();

// Event banner on the homepage: hide it once its last day has passed
// (the site is only rebuilt when something changes, so the build can't do this alone).
(function () {
  var now = new Date();
  var today = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  document.querySelectorAll('[data-until]').forEach(function (el) {
    var until = parseInt(el.getAttribute('data-until').replace(/-/g, ''), 10);
    if (until && today > until) el.hidden = true;
  });
})();

// Header shadow once the page has scrolled
(function () {
  var header = document.querySelector('.site-header');
  if (!header) return;
  function update() { header.classList.toggle('scrolled', window.scrollY > 8); }
  update();
  window.addEventListener('scroll', update, { passive: true });
})();

// Scroll reveals: cards fade up as they enter the screen, one after another.
// Skipped entirely for people who prefer reduced motion or on old browsers,
// and never applied to things already on screen when the page loads.
(function () {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var groups = document.querySelectorAll(
    '.program-grid, .contributor-grid, .project-grid, .recap-grid, .team-grid, .why-grid, .threat-grid, .audience-grid, .offer-grid, .event-list, .initiative-list, .schedule-list'
  );
  var items = [];
  groups.forEach(function (group) {
    Array.prototype.forEach.call(group.children, function (el, i) {
      if (el.getBoundingClientRect().top < window.innerHeight) return; // already visible
      el.style.setProperty('--i', Math.min(i, 5));
      el.classList.add('reveal');
      items.push(el);
    });
  });
  if (!items.length) return;

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in');
      io.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -60px 0px' });
  items.forEach(function (el) { io.observe(el); });

  // Safety net: jumping to an anchor or a slow device should never leave things hidden
  window.addEventListener('load', function () {
    setTimeout(function () {
      items.forEach(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('in');
      });
    }, 400);
  });
})();

// Photo viewer: any link with data-lightbox opens full screen, with arrows,
// swipe and Esc. Links still work as plain image links without JavaScript.
(function () {
  var links = Array.prototype.slice.call(document.querySelectorAll('a[data-lightbox]'));
  if (!links.length || typeof HTMLDialogElement !== 'function') return;

  var box = document.createElement('dialog');
  box.className = 'lightbox';
  box.setAttribute('aria-label', 'Photo viewer');
  box.innerHTML =
    '<div class="lb-stage"><img alt=""></div>' +
    '<div class="lb-bar"><p class="lb-caption"></p><span class="lb-count" aria-live="polite"></span></div>' +
    '<button type="button" class="lb-btn lb-close" aria-label="Close photo viewer"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
    '<button type="button" class="lb-btn lb-prev" aria-label="Previous photo"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
    '<button type="button" class="lb-btn lb-next" aria-label="Next photo"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>';
  document.body.appendChild(box);

  var img = box.querySelector('.lb-stage img');
  var caption = box.querySelector('.lb-caption');
  var count = box.querySelector('.lb-count');
  var prev = box.querySelector('.lb-prev');
  var next = box.querySelector('.lb-next');
  var current = 0;

  function show(i) {
    current = (i + links.length) % links.length;
    var link = links[current];
    img.src = link.getAttribute('href');
    var inner = link.querySelector('img');
    img.alt = link.getAttribute('data-caption') || (inner ? inner.alt : '');
    caption.textContent = link.getAttribute('data-caption') || '';
    count.textContent = (current + 1) + ' / ' + links.length;
    // Restart the small pop-in animation for each photo
    img.style.animation = 'none'; void img.offsetWidth; img.style.animation = '';
    // Warm up the next photo so arrows feel instant
    new Image().src = links[(current + 1) % links.length].getAttribute('href');
  }

  var single = links.length < 2;
  prev.hidden = single; next.hidden = single;

  links.forEach(function (link, i) {
    link.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return; // let people open in a new tab
      e.preventDefault();
      show(i);
      box.showModal();
      document.documentElement.style.overflow = 'hidden';
    });
  });

  box.querySelector('.lb-close').addEventListener('click', function () { box.close(); });
  prev.addEventListener('click', function () { show(current - 1); });
  next.addEventListener('click', function () { show(current + 1); });
  box.addEventListener('close', function () {
    document.documentElement.style.overflow = '';
    if (links[current]) links[current].focus();
  });
  // Clicking the dark area around the photo closes the viewer
  box.addEventListener('click', function (e) {
    if (e.target === box || e.target.classList.contains('lb-stage')) box.close();
  });
  box.addEventListener('keydown', function (e) {
    if (single) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(current - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); show(current + 1); }
  });

  // Swipe left and right on touch screens
  var startX = null;
  box.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', function (e) {
    if (startX === null || single) return;
    var dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
    startX = null;
  });
})();

// Header dropdowns (Programs, Events, About). On wide screens they open on
// click or hover; in the phone menu they are always shown as sections.
(function () {
  var groups = Array.prototype.slice.call(document.querySelectorAll('.nav-group'));
  if (!groups.length) return;
  var wide = window.matchMedia('(min-width: 861px)');
  var hoverable = window.matchMedia('(hover: hover) and (pointer: fine)');

  function setOpen(group, open) {
    group.classList.toggle('open', open);
    group.querySelector('.nav-trigger').setAttribute('aria-expanded', String(open));
  }
  function closeAll(except) { groups.forEach(function (g) { if (g !== except) setOpen(g, false); }); }

  groups.forEach(function (group) {
    var trigger = group.querySelector('.nav-trigger');
    var timer;
    trigger.addEventListener('click', function () {
      if (!wide.matches) return;
      var open = !group.classList.contains('open');
      closeAll(group); setOpen(group, open);
    });
    group.addEventListener('mouseenter', function () {
      if (!wide.matches || !hoverable.matches) return;
      clearTimeout(timer); closeAll(group); setOpen(group, true);
    });
    group.addEventListener('mouseleave', function () {
      if (!wide.matches || !hoverable.matches) return;
      timer = setTimeout(function () { setOpen(group, false); }, 160);
    });
    group.addEventListener('focusout', function (e) {
      if (wide.matches && !group.contains(e.relatedTarget)) setOpen(group, false);
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var open = groups.filter(function (g) { return g.classList.contains('open'); })[0];
    if (open) { setOpen(open, false); open.querySelector('.nav-trigger').focus(); }
  });
  document.addEventListener('pointerdown', function (e) {
    groups.forEach(function (g) { if (!g.contains(e.target)) setOpen(g, false); });
  });
})();

// Videos on the Resources page: we show our own thumbnail first and only load
// the YouTube player (privacy-enhanced mode) when someone presses play.
(function () {
  document.querySelectorAll('.video-frame[data-video]').forEach(function (frame) {
    var button = frame.querySelector('.video-play');
    if (!button) return;
    button.addEventListener('click', function () {
      var id = frame.getAttribute('data-video');
      if (!/^[A-Za-z0-9_-]{6,20}$/.test(id)) return;
      var iframe = document.createElement('iframe');
      iframe.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
      iframe.title = frame.getAttribute('data-title') || 'YouTube video';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.allowFullscreen = true;
      frame.replaceChild(iframe, button);
      iframe.focus();
    });
  });
})();

// Sideways-scrolling rows on the Resources page: arrow buttons and the
// fade on the right edge, which disappears once the end is reached.
(function () {
  document.querySelectorAll('.resource-section').forEach(function (section) {
    var rail = section.querySelector('.rail');
    if (!rail) return;
    var prev = section.querySelector('.rail-btn[data-dir="-1"]');
    var next = section.querySelector('.rail-btn[data-dir="1"]');
    function update() {
      var max = rail.scrollWidth - rail.clientWidth - 2;
      rail.classList.toggle('at-end', rail.scrollLeft >= max);
      if (prev) prev.disabled = rail.scrollLeft <= 2;
      if (next) next.disabled = rail.scrollLeft >= max;
      var nav = section.querySelector('.rail-nav');
      if (nav) nav.hidden = max <= 0;
    }
    [prev, next].forEach(function (btn) {
      if (!btn) return;
      btn.addEventListener('click', function () {
        var dir = parseInt(btn.getAttribute('data-dir'), 10);
        rail.scrollBy({ left: dir * rail.clientWidth * 0.9, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      });
    });
    rail.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  });
})();
