const siteNav = document.querySelector('.site-nav');
const primaryNavigation = [
  { label: 'Selected work', href: '/#featured' },
  { label: 'All projects', href: '/work/', currentPath: '/work/' },
  { label: 'Experience', href: '/experience/', currentPath: '/experience/' },
  { label: 'Visual folio', href: '/folio/' },
  { label: 'Résumé', href: '/resume/', currentPath: '/resume/' },
  { label: 'GitHub', href: 'https://github.com/nastajus?tab=repositories' },
  { label: 'Contact', href: 'mailto:ian.nastajus@gmail.com', className: 'nav-contact' }
];

if (siteNav) {
  const currentPath = window.location.pathname.replace(/\/index\.html$/, '/');
  siteNav.replaceChildren(...primaryNavigation.map((item) => {
    const link = document.createElement('a');
    link.textContent = item.label;
    link.href = item.href;
    if (item.className) link.className = item.className;
    if (item.currentPath === currentPath) link.setAttribute('aria-current', 'page');
    return link;
  }));
}

const menuButton = document.querySelector('.menu-button');

if (menuButton && siteNav) {
  menuButton.addEventListener('click', () => {
    const expanded = menuButton.getAttribute('aria-expanded') === 'true';
    menuButton.setAttribute('aria-expanded', String(!expanded));
    siteNav.classList.toggle('open', !expanded);
  });
}

const filterButtons = [...document.querySelectorAll('.filter-button')];
const directoryCards = [...document.querySelectorAll('.directory-card')];
const filterResult = document.querySelector('#filter-result');

if (filterButtons.length && directoryCards.length) {
  const applyFilter = (filter) => {
    let visible = 0;
    directoryCards.forEach((card) => {
      const categories = (card.dataset.category || '').split(' ');
      const show = filter === 'all' || categories.includes(filter);
      card.hidden = !show;
      if (show) visible += 1;
    });
    filterButtons.forEach((button) => {
      const selected = button.dataset.filter === filter;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    if (filterResult) filterResult.textContent = `${visible} project${visible === 1 ? '' : 's'} shown`;
  };

  filterButtons.forEach((button) => button.addEventListener('click', () => applyFilter(button.dataset.filter)));
  applyFilter('all');
}

const zoomableImages = [...document.querySelectorAll('.directory-card > img, .feature-image > img')];

if (zoomableImages.length) {
  const lightbox = document.createElement('div');
  lightbox.className = 'image-lightbox';
  lightbox.hidden = true;
  lightbox.setAttribute('role', 'dialog');
  lightbox.setAttribute('aria-modal', 'true');
  lightbox.setAttribute('aria-label', 'Expanded project image');
  lightbox.innerHTML = `
    <div class="lightbox-dialog">
      <button class="lightbox-close" type="button" aria-label="Close expanded image">×</button>
      <img alt="">
      <p class="lightbox-caption"></p>
    </div>`;
  document.body.append(lightbox);

  const expandedImage = lightbox.querySelector('img');
  const caption = lightbox.querySelector('.lightbox-caption');
  const closeButton = lightbox.querySelector('.lightbox-close');
  let opener = null;

  const closeLightbox = () => {
    if (lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.classList.remove('lightbox-open');
    expandedImage.removeAttribute('src');
    if (opener) opener.focus();
  };

  const openLightbox = (button, image) => {
    opener = button;
    expandedImage.src = image.currentSrc || image.src;
    expandedImage.alt = image.alt;
    caption.textContent = image.alt;
    lightbox.hidden = false;
    document.body.classList.add('lightbox-open');
    closeButton.focus();
  };

  zoomableImages.forEach((image) => {
    const button = document.createElement('button');
    button.className = 'image-zoom';
    button.type = 'button';
    button.setAttribute('aria-label', `View larger: ${image.alt}`);
    image.before(button);
    button.append(image);
    button.addEventListener('click', () => openLightbox(button, image));
  });

  closeButton.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', (event) => {
    if (event.target === lightbox) closeLightbox();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !lightbox.hidden) closeLightbox();
    if (event.key === 'Tab' && !lightbox.hidden) {
      event.preventDefault();
      closeButton.focus();
    }
  });
}

const splashGroups = [...document.querySelectorAll('[data-splash-group]')];

if (splashGroups.length) {
  const diagnostic = document.createElement('div');
  diagnostic.className = 'splash-diagnostic';
  diagnostic.hidden = true;
  diagnostic.setAttribute('role', 'dialog');
  diagnostic.setAttribute('aria-label', 'Internal splash version review');
  diagnostic.innerHTML = `
    <small>Internal splash review</small>
    <output class="splash-diagnostic-output" aria-live="polite"></output>
    <button type="button" data-splash-previous aria-label="Previous splash version">←</button>
    <button type="button" data-splash-next aria-label="Next splash version">→</button>
    <button type="button" data-splash-close aria-label="Close splash review">×</button>`;
  document.body.append(diagnostic);

  const output = diagnostic.querySelector('.splash-diagnostic-output');
  const previous = diagnostic.querySelector('[data-splash-previous]');
  const next = diagnostic.querySelector('[data-splash-next]');
  const close = diagnostic.querySelector('[data-splash-close]');
  let activeGroup = null;
  let activeIndex = 0;
  let touchStartX = null;
  let lastWheelAt = 0;

  const versionsFor = (group) => [...group.querySelectorAll(':scope > [data-splash-version]')];

  const showVersion = (index) => {
    if (!activeGroup) return;
    const versions = versionsFor(activeGroup);
    activeIndex = (index + versions.length) % versions.length;
    versions.forEach((version, position) => { version.hidden = position !== activeIndex; });
    const active = versions[activeIndex];
    const employer = activeGroup.closest('.employer');
    const employerName = employer?.querySelector('.employer-brand img')?.alt.replace(/ logo$/i, '') || 'Employer';
    output.value = `${employerName} · v${active.dataset.splashVersion}/${versions.length} · ${active.dataset.splashLabel}`;
  };

  const restoreCanonical = (group) => {
    if (!group) return;
    const versions = versionsFor(group);
    const canonicalIndex = versions.findIndex((version) => version.hasAttribute('data-splash-canonical'));
    versions.forEach((version, position) => { version.hidden = position !== canonicalIndex; });
  };

  const dominantGroup = () => splashGroups.reduce((best, group) => {
    const rect = group.closest('.employer-splash').getBoundingClientRect();
    const visible = Math.max(0, Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0));
    return visible > best.visible ? { group, visible } : best;
  }, { group: splashGroups[0], visible: -1 }).group;

  const openDiagnostic = () => {
    activeGroup = dominantGroup();
    activeGroup.closest('.employer-splash').classList.add('splash-diagnostic-target');
    const versions = versionsFor(activeGroup);
    activeIndex = Math.max(0, versions.findIndex((version) => version.hasAttribute('data-splash-canonical')));
    diagnostic.hidden = false;
    showVersion(activeIndex);
    close.focus();
  };

  const closeDiagnostic = () => {
    if (!activeGroup) return;
    restoreCanonical(activeGroup);
    activeGroup.closest('.employer-splash').classList.remove('splash-diagnostic-target');
    activeGroup = null;
    diagnostic.hidden = true;
  };

  previous.addEventListener('click', () => showVersion(activeIndex - 1));
  next.addEventListener('click', () => showVersion(activeIndex + 1));
  close.addEventListener('click', closeDiagnostic);
  diagnostic.addEventListener('wheel', (event) => {
    event.preventDefault();
    const now = Date.now();
    if (Math.abs(event.deltaY) < 8 || now - lastWheelAt < 220) return;
    lastWheelAt = now;
    showVersion(activeIndex + (event.deltaY > 0 ? 1 : -1));
  }, { passive: false });

  splashGroups.forEach((group) => {
    restoreCanonical(group);
    group.addEventListener('touchstart', (event) => {
      if (group !== activeGroup) return;
      touchStartX = event.changedTouches[0]?.clientX ?? null;
    }, { passive: true });
    group.addEventListener('touchend', (event) => {
      if (group !== activeGroup || touchStartX === null) return;
      const delta = (event.changedTouches[0]?.clientX ?? touchStartX) - touchStartX;
      if (Math.abs(delta) >= 48) showVersion(activeIndex + (delta < 0 ? 1 : -1));
      touchStartX = null;
    }, { passive: true });
  });

  document.addEventListener('keydown', (event) => {
    if (event.ctrlKey && event.altKey && event.key.toLowerCase() === 'v') {
      event.preventDefault();
      diagnostic.hidden ? openDiagnostic() : closeDiagnostic();
      return;
    }
    if (diagnostic.hidden) return;
    if (event.key === 'ArrowLeft') { event.preventDefault(); showVersion(activeIndex - 1); }
    if (event.key === 'ArrowRight') { event.preventDefault(); showVersion(activeIndex + 1); }
    if (event.key === 'Escape') { event.preventDefault(); closeDiagnostic(); }
  });
}
