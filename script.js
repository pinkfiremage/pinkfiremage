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

  siteNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', closeMobileNav);
  });

  document.addEventListener('pointerdown', (event) => {
    if (
      menuToggle.getAttribute('aria-expanded') === 'true'
      && !siteNav.contains(event.target)
      && !menuToggle.contains(event.target)
    ) {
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
const folioGrid = document.querySelector('.folio-grid');
const folioComingSoon = folioGrid?.querySelector('.folio-coming-soon');
const folioCards = [...document.querySelectorAll('.folio-card')];
const folioPrevious = document.querySelector('.folio-control--previous');
const folioNext = document.querySelector('.folio-control--next');
const folioProgress = document.querySelector('.folio-progress');
const folioProgressCurrent = folioProgress?.querySelector('span');
const folioProgressTotal = folioProgress?.querySelector('.folio-progress__total');
const folioModal = document.querySelector('.folio-modal');
const folioModalImage = folioModal?.querySelector('.folio-modal__image');
const folioModalTitle = folioModal?.querySelector('#folio-modal-title');
const folioModalDescription = folioModal?.querySelector('.folio-modal__details p');
const folioModalClose = folioModal?.querySelector('.folio-modal__close');
const folioModalPrevious = folioModal?.querySelector('.folio-modal__previous');
const folioModalNext = folioModal?.querySelector('.folio-modal__next');

const getRelativeLeft = (element) => (
  folioGrid ? element.offsetLeft - folioGrid.offsetLeft : element.offsetLeft
);

const getVisibleFolioCards = () => {
  if (!folioGrid) return [];
  return [...folioGrid.querySelectorAll('.folio-card:not(.is-hidden)')]
    .sort((a, b) => getRelativeLeft(a) - getRelativeLeft(b));
};

const getVisibleTrackItems = () => {
  if (!folioGrid) return [];
  return [...folioGrid.children]
    .filter((item) => !item.classList.contains('is-hidden'))
    .sort((a, b) => getRelativeLeft(a) - getRelativeLeft(b));
};

const updateFolioControls = () => {
  if (!folioGrid || !folioPrevious || !folioNext) return;
  const maxScroll = Math.max(0, folioGrid.scrollWidth - folioGrid.clientWidth);
  folioPrevious.disabled = folioGrid.scrollLeft <= 2;
  folioNext.disabled = folioGrid.scrollLeft >= maxScroll - 2;

  const cards = getVisibleFolioCards();
  if (folioProgressCurrent && folioProgressTotal) {
    if (!cards.length) {
      folioProgressCurrent.textContent = '0';
      folioProgressTotal.textContent = '0';
      return;
    }
    const currentIndex = cards.reduce((index, card, cardIndex) => (
      getRelativeLeft(card) <= folioGrid.scrollLeft + 16 ? cardIndex : index
    ), 0);
    folioProgressCurrent.textContent = String(currentIndex + 1);
    folioProgressTotal.textContent = String(cards.length);
  }
};

const moveFolio = (direction) => {
  if (!folioGrid) return;
  const items = getVisibleTrackItems();
  if (!items.length) return;

  const viewportCenter = folioGrid.scrollLeft + folioGrid.clientWidth / 2;
  let currentIndex = 0;
  let closestDistance = Infinity;

  items.forEach((item, index) => {
    const itemCenter = getRelativeLeft(item) + item.offsetWidth / 2;
    const distance = Math.abs(itemCenter - viewportCenter);
    if (distance < closestDistance) {
      closestDistance = distance;
      currentIndex = index;
    }
  });

  const targetIndex = Math.max(0, Math.min(items.length - 1, currentIndex + direction));
  const targetItem = items[targetIndex];
  const maxScroll = Math.max(0, folioGrid.scrollWidth - folioGrid.clientWidth);
  const rawLeft = getRelativeLeft(targetItem) - (folioGrid.clientWidth - targetItem.offsetWidth) / 2;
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

if (folioGrid) {
  folioCards.forEach((card) => {
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', `Open preview: ${card.querySelector('h3')?.textContent || 'Artwork'}`);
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
    if (folioGrid.hasPointerCapture(event.pointerId)) {
      folioGrid.releasePointerCapture(event.pointerId);
    }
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

folioModalClose?.addEventListener('click', () => folioModal.close());
folioModal?.addEventListener('click', (event) => {
  if (event.target === folioModal) folioModal.close();
});
folioModal?.addEventListener('close', () => {
  if (activeModalCard && !activeModalCard.classList.contains('is-hidden')) {
    activeModalCard.focus();
  }
});
folioModalPrevious?.addEventListener('click', () => stepModal(-1));
folioModalNext?.addEventListener('click', () => stepModal(1));
folioModal?.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    stepModal(-1);
  }
  if (event.key === 'ArrowRight') {
    event.preventDefault();
    stepModal(1);
  }
});

filterButtons.forEach((button) => {
  button.setAttribute('aria-pressed', String(button.classList.contains('is-active')));

  button.addEventListener('click', () => {
    const filter = button.dataset.filter;
    filterButtons.forEach((item) => {
      const isActive = item === button;
      item.classList.toggle('is-active', isActive);
      item.setAttribute('aria-pressed', String(isActive));
    });

    if (folioComingSoon) {
      folioComingSoon.classList.toggle('is-hidden', filter !== 'all' && filter !== 'steam-capsules');
    }

    folioCards.forEach((card) => {
      const categories = (card.dataset.category || '').split(' ');
      card.classList.toggle('is-hidden', filter !== 'all' && !categories.includes(filter));
    });

    if (folioGrid) folioGrid.scrollLeft = 0;
    updateFolioControls();
  });
});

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
    const body = encodeURIComponent(
      `Hi pinkfiremage,\n\nName: ${name}\nProject type: ${projectType}\n\n${message}\n\nYou can reach me at ${email}.`
    );
    window.location.href = `mailto:pinkfiremage@protonmail.com?subject=${subject}&body=${body}`;
    if (formStatus) {
      formStatus.textContent = 'Opening your email client. If it does not open, email pinkfiremage@protonmail.com directly.';
    }
  });
}

const testimonialCarousel = document.querySelector('.testimonial-carousel');
const testimonialTrack = testimonialCarousel?.querySelector('.testimonial-track');
const testimonialBoards = testimonialTrack
  ? [...testimonialTrack.querySelectorAll('.testimonial-board')]
  : [];
const testimonialDots = testimonialCarousel?.parentElement
  ?.querySelectorAll('.testimonial-dot');
const testimonialPrevious = testimonialCarousel?.parentElement
  ?.querySelector('.testimonial-arrow--previous');
const testimonialNext = testimonialCarousel?.parentElement
  ?.querySelector('.testimonial-arrow--next');
let testimonialIndex = 0;

const updateTestimonials = (nextIndex, shouldFocus = false) => {
  if (!testimonialTrack || !testimonialBoards.length) return;
  testimonialIndex = Math.max(0, Math.min(testimonialBoards.length - 1, nextIndex));
  testimonialTrack.style.transform = `translateX(-${testimonialIndex * 100}%)`;

  testimonialBoards.forEach((board, index) => {
    const isActive = index === testimonialIndex;
    board.setAttribute('aria-hidden', String(!isActive));
  });

  testimonialDots?.forEach((dot, index) => {
    const isActive = index === testimonialIndex;
    dot.classList.toggle('is-active', isActive);
    dot.setAttribute('aria-selected', String(isActive));
    dot.tabIndex = isActive ? 0 : -1;
  });

  if (testimonialPrevious) testimonialPrevious.disabled = testimonialIndex === 0;
  if (testimonialNext) testimonialNext.disabled = testimonialIndex === testimonialBoards.length - 1;
  if (shouldFocus) testimonialCarousel.focus();
};

if (testimonialCarousel && testimonialTrack && testimonialBoards.length) {
  testimonialPrevious?.addEventListener('click', () => updateTestimonials(testimonialIndex - 1, true));
  testimonialNext?.addEventListener('click', () => updateTestimonials(testimonialIndex + 1, true));

  testimonialDots?.forEach((dot, index) => {
    dot.addEventListener('click', () => updateTestimonials(index, true));
  });

  testimonialCarousel.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      updateTestimonials(testimonialIndex - 1);
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      updateTestimonials(testimonialIndex + 1);
    }
    if (event.key === 'Home') {
      event.preventDefault();
      updateTestimonials(0);
    }
    if (event.key === 'End') {
      event.preventDefault();
      updateTestimonials(testimonialBoards.length - 1);
    }
  });

  let testimonialPointerStart = 0;
  let testimonialPointerActive = false;

  testimonialCarousel.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    testimonialPointerStart = event.clientX;
    testimonialPointerActive = true;
    testimonialCarousel.setPointerCapture(event.pointerId);
  });

  testimonialCarousel.addEventListener('pointerup', (event) => {
    if (!testimonialPointerActive) return;
    testimonialPointerActive = false;
    const distance = event.clientX - testimonialPointerStart;
    if (Math.abs(distance) > 48) {
      updateTestimonials(testimonialIndex + (distance < 0 ? 1 : -1));
    }
    if (testimonialCarousel.hasPointerCapture(event.pointerId)) {
      testimonialCarousel.releasePointerCapture(event.pointerId);
    }
  });

  testimonialCarousel.addEventListener('pointercancel', () => {
    testimonialPointerActive = false;
  });

  updateTestimonials(0);
}