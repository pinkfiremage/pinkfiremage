const revealElements = document.querySelectorAll('.reveal-on-scroll');
if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.2 });
  revealElements.forEach((element) => revealObserver.observe(element));
} else {
  revealElements.forEach((element) => element.classList.add('is-visible'));
}

const menuToggle = document.querySelector('.menu-toggle');
const siteNav = document.querySelector('.site-nav');
const closeMobileNav = () => {
  if (!menuToggle || !siteNav) return;
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.setAttribute('aria-label', 'Open navigation menu');
  menuToggle.classList.remove('is-open');
  siteNav.classList.remove('is-open');
};

if (menuToggle && siteNav) {
  menuToggle.addEventListener('click', () => {
    const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
    if (isOpen) {
      closeMobileNav();
      return;
    }
    menuToggle.setAttribute('aria-expanded', 'true');
    menuToggle.setAttribute('aria-label', 'Close navigation menu');
    menuToggle.classList.add('is-open');
    siteNav.classList.add('is-open');
  });
  siteNav.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMobileNav));
  document.addEventListener('pointerdown', (event) => {
    if (menuToggle.getAttribute('aria-expanded') === 'true'
      && !siteNav.contains(event.target) && !menuToggle.contains(event.target)) {
      closeMobileNav();
    }
  });
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuToggle?.getAttribute('aria-expanded') === 'true') {
    closeMobileNav();
    menuToggle.focus();
  }
});

const filterButtons = document.querySelectorAll('.filter-button');
const folioCards = [...document.querySelectorAll('.folio-card')];
const folioGrid = document.querySelector('.folio-grid');
const folioPrevious = document.querySelector('.folio-control--previous');
const folioNext = document.querySelector('.folio-control--next');
const folioProgress = document.querySelector('.folio-progress');
const folioProgressTotal = folioProgress?.querySelector('.folio-progress__total');
const folioModal = document.querySelector('.folio-modal');
const folioModalImage = folioModal?.querySelector('.folio-modal__image');
const folioModalTitle = folioModal?.querySelector('#folio-modal-title');
const folioModalDescription = folioModal?.querySelector('.folio-modal__details p');
const folioModalClose = folioModal?.querySelector('.folio-modal__close');
const folioModalPrevious = folioModal?.querySelector('.folio-modal__previous');
const folioModalNext = folioModal?.querySelector('.folio-modal__next');

const getVisibleFolioCards = () => [...folioGrid.querySelectorAll('.folio-card:not(.is-hidden)')]
  .sort((a, b) => a.offsetLeft - b.offsetLeft);

const updateFolioControls = () => {
  if (!folioGrid || !folioPrevious || !folioNext) return;
  const maxScroll = Math.max(0, folioGrid.scrollWidth - folioGrid.clientWidth);
  folioPrevious.disabled = folioGrid.scrollLeft <= 2;
  folioNext.disabled = folioGrid.scrollLeft >= maxScroll - 2;
  const cards = getVisibleFolioCards();
  const currentIndex = cards.reduce((index, card, cardIndex) => (
    card.offsetLeft <= folioGrid.scrollLeft + 1 ? cardIndex : index
  ), 0);
  if (folioProgress) folioProgress.firstElementChild.textContent = String(currentIndex + 1);
  if (folioProgressTotal) folioProgressTotal.textContent = String(cards.length);
};

const moveFolio = (direction) => {
  if (!folioGrid) {
    return;
  }
  const cards = getVisibleFolioCards();
  if (!cards.length) {
    return;
  }

  const viewportCenter = folioGrid.scrollLeft + folioGrid.clientWidth / 2;
  let currentIndex = 0;
  let closestDistance = Infinity;

  cards.forEach((card, index) => {
    const cardCenter = card.offsetLeft + card.offsetWidth / 2;
    const distance = Math.abs(cardCenter - viewportCenter);
    if (distance < closestDistance) {
      closestDistance = distance;
      currentIndex = index;
    }
  });

  const targetIndex = Math.max(0, Math.min(cards.length - 1, currentIndex + direction));
  const targetCard = cards[targetIndex];
  const maxScroll = Math.max(0, folioGrid.scrollWidth - folioGrid.clientWidth);
  const rawLeft = targetCard.offsetLeft - (folioGrid.clientWidth - targetCard.offsetWidth) / 2;
  const targetLeft = Math.max(0, Math.min(maxScroll, rawLeft));

  folioGrid.scrollTo({ left: targetLeft, behavior: 'smooth' });
};

if (folioPrevious && folioNext && folioGrid) {
  folioPrevious.addEventListener('click', () => moveFolio(-1));
  folioNext.addEventListener('click', () => moveFolio(1));
  folioGrid.addEventListener('scroll', updateFolioControls, { passive: true });
  window.addEventListener('resize', updateFolioControls);
  updateFolioControls();
}

if (folioGrid) {
  folioCards.forEach((card) => {
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', `Open preview: ${card.querySelector('h3').textContent}`);
  });

  let dragStartX = 0;
  let dragStartScrollLeft = 0;
  let isDragging = false;
  let suppressClick = false;
  folioGrid.addEventListener('pointerdown', (event) => {
    suppressClick = false;
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    isDragging = true;
    dragStartX = event.clientX;
    dragStartScrollLeft = folioGrid.scrollLeft;
    folioGrid.setPointerCapture(event.pointerId);
    folioGrid.classList.add('is-dragging');
  });
  folioGrid.addEventListener('pointermove', (event) => {
    if (!isDragging) return;
    const distance = event.clientX - dragStartX;
    if (Math.abs(distance) > 8) suppressClick = true;
    folioGrid.scrollLeft = dragStartScrollLeft - distance;
  });
  const stopDragging = (event) => {
    if (!isDragging) return;
    isDragging = false;
    folioGrid.classList.remove('is-dragging');
    if (folioGrid.hasPointerCapture(event.pointerId)) folioGrid.releasePointerCapture(event.pointerId);
    updateFolioControls();
  };
  folioGrid.addEventListener('pointerup', stopDragging);
  folioGrid.addEventListener('pointercancel', stopDragging);
  folioGrid.addEventListener('click', (event) => {
    const card = event.target.closest('.folio-card');
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    if (card && !card.classList.contains('is-hidden')) openFolioModal(card);
  });
  folioGrid.addEventListener('keydown', (event) => {
    const card = event.target.closest('.folio-card');
    if (card && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      openFolioModal(card);
    }
  });
}

let activeModalCard = null;
const updateModalControls = () => {
  const cards = getVisibleFolioCards();
  const index = cards.indexOf(activeModalCard);
  if (folioModalPrevious) folioModalPrevious.disabled = index <= 0;
  if (folioModalNext) folioModalNext.disabled = index === -1 || index >= cards.length - 1;
};

const openFolioModal = (card) => {
  const image = card.querySelector('img');
  const title = card.querySelector('h3');
  const description = card.querySelector('.card-meta p');
  if (!image || !title || !description || !folioModal || !folioModalImage || !folioModalTitle || !folioModalDescription) return;
  activeModalCard = card;
  folioModalImage.src = image.currentSrc || image.src;
  folioModalImage.alt = image.alt;
  folioModalTitle.textContent = title.textContent;
  folioModalDescription.textContent = description.textContent;
  updateModalControls();
  if (!folioModal.open) folioModal.showModal();
};

const stepModal = (direction) => {
  const cards = getVisibleFolioCards();
  const nextCard = cards[cards.indexOf(activeModalCard) + direction];
  if (nextCard) openFolioModal(nextCard);
};

folioModalClose?.addEventListener('click', () => folioModal.close());
folioModal?.addEventListener('click', (event) => {
  if (event.target === folioModal) folioModal.close();
});
folioModalPrevious?.addEventListener('click', () => stepModal(-1));
folioModalNext?.addEventListener('click', () => stepModal(1));
folioModal?.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') stepModal(-1);
  if (event.key === 'ArrowRight') stepModal(1);
});

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const filter = button.dataset.filter;
    filterButtons.forEach((item) => {
      const isActive = item === button;
      item.classList.toggle('is-active', isActive);
      item.setAttribute('aria-pressed', String(isActive));
    });
    folioCards.forEach((card) => {
      const categories = card.dataset.category.split(' ');
      card.classList.toggle('is-hidden', filter !== 'all' && !categories.includes(filter));
    });
    if (folioGrid) folioGrid.scrollLeft = 0;
    updateFolioControls();
  });
});
filterButtons.forEach((button) => button.setAttribute('aria-pressed', button.classList.contains('is-active') ? 'true' : 'false'));

const contactForm = document.querySelector('#contact-form');
const formStatus = document.querySelector('#form-status');
if (contactForm) {
  contactForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const formData = new FormData(contactForm);
    const name = String(formData.get('name') || '').trim();
    const email = String(formData.get('email') || '').trim();
    const projectType = String(formData.get('project-type') || '').trim();
    const message = String(formData.get('message') || '').trim();
    const subject = encodeURIComponent(`Project enquiry from ${name}`);
    const body = encodeURIComponent(`Hi pinkfiremage,\n\nProject type: ${projectType}\n\n${message}\n\nYou can reach me at ${email}.`);
    window.location.href = `mailto:pinkfiremage@protonmail.com?subject=${subject}&body=${body}`;
    if (formStatus) formStatus.textContent = 'Opening your email client. If it does not open, email pinkfiremage@protonmail.com directly.';
  });
}
