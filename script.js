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
if (menuToggle && siteNav) {
  menuToggle.addEventListener('click', () => {
    const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
    menuToggle.setAttribute('aria-expanded', String(!isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'Open navigation menu' : 'Close navigation menu');
    menuToggle.classList.toggle('is-open', !isOpen);
    siteNav.classList.toggle('is-open', !isOpen);
  });

  siteNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.setAttribute('aria-label', 'Open navigation menu');
      menuToggle.classList.remove('is-open');
      siteNav.classList.remove('is-open');
    });
  });
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuToggle && menuToggle.getAttribute('aria-expanded') === 'true') {
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open navigation menu');
    menuToggle.classList.remove('is-open');
    if (siteNav) {
      siteNav.classList.remove('is-open');
    }
    menuToggle.focus();
  }
});

const filterButtons = document.querySelectorAll('.filter-button');
const folioCards = document.querySelectorAll('.folio-card');
const folioGrid = document.querySelector('.folio-grid');
const folioPrevious = document.querySelector('.folio-control--previous');
const folioNext = document.querySelector('.folio-control--next');
const folioModal = document.querySelector('.folio-modal');
const folioModalImage = folioModal ? folioModal.querySelector('.folio-modal__image') : null;
const folioModalTitle = folioModal ? folioModal.querySelector('#folio-modal-title') : null;
const folioModalDescription = folioModal ? folioModal.querySelector('.folio-modal__details p') : null;
const folioModalClose = folioModal ? folioModal.querySelector('.folio-modal__close') : null;

const openFolioModal = (card) => {
  const image = card.querySelector('img');
  const title = card.querySelector('h3');
  const description = card.querySelector('.card-meta p');
  if (!image || !title || !description || !folioModal || !folioModalImage || !folioModalTitle || !folioModalDescription) {
    return;
  }
  folioModalImage.src = image.currentSrc || image.src;
  folioModalImage.alt = image.alt;
  folioModalTitle.textContent = title.textContent;
  folioModalDescription.textContent = description.textContent;
  folioModal.showModal();
};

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
    if (event.pointerType !== 'mouse' || event.button !== 0) {
      return;
    }
    isDragging = true;
    dragStartX = event.clientX;
    dragStartScrollLeft = folioGrid.scrollLeft;
    folioGrid.setPointerCapture(event.pointerId);
    folioGrid.classList.add('is-dragging');
  });

  folioGrid.addEventListener('pointermove', (event) => {
    if (!isDragging) {
      return;
    }
    const distance = event.clientX - dragStartX;
    if (Math.abs(distance) > 8) {
      suppressClick = true;
    }
    folioGrid.scrollLeft = dragStartScrollLeft - distance;
  });

  const stopDragging = (event) => {
    if (!isDragging) {
      return;
    }
    isDragging = false;
    folioGrid.classList.remove('is-dragging');
    if (folioGrid.hasPointerCapture(event.pointerId)) {
      folioGrid.releasePointerCapture(event.pointerId);
    }
  };
  folioGrid.addEventListener('pointerup', stopDragging);
  folioGrid.addEventListener('pointercancel', stopDragging);

  folioGrid.addEventListener('click', (event) => {
    const card = event.target.closest('.folio-card');
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    if (card && !card.classList.contains('is-hidden')) {
      openFolioModal(card);
    }
  });

  folioGrid.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') {
      return;
    }
    const card = event.target.closest('.folio-card');
    if (card && !card.classList.contains('is-hidden')) {
      event.preventDefault();
      openFolioModal(card);
    }
  });
}

const moveFolio = (direction) => {
  if (folioGrid) {
    folioGrid.scrollBy({ left: direction * folioGrid.clientWidth, behavior: 'smooth' });
  }
};
if (folioPrevious && folioNext) {
  let hoverMoveTimer = null;
  let autoMoveDirection = 0;
  let lastControlPointerType = 'mouse';

  const stopAutoMove = () => {
    if (hoverMoveTimer) {
      clearInterval(hoverMoveTimer);
      hoverMoveTimer = null;
    }
    autoMoveDirection = 0;
    folioPrevious.classList.remove('is-auto-moving');
    folioNext.classList.remove('is-auto-moving');
    folioPrevious.setAttribute('aria-pressed', 'false');
    folioNext.setAttribute('aria-pressed', 'false');
  };

  const startHoverMove = (direction) => {
    stopAutoMove();
    autoMoveDirection = direction;
    moveFolio(direction);
    hoverMoveTimer = setInterval(() => moveFolio(direction), 1100);
    const activeControl = direction < 0 ? folioPrevious : folioNext;
    activeControl.classList.add('is-auto-moving');
    activeControl.setAttribute('aria-pressed', 'true');
  };

  const handleControlClick = (direction) => {
    if (lastControlPointerType === 'touch' || lastControlPointerType === 'pen') {
      if (autoMoveDirection === direction) {
        stopAutoMove();
        return;
      }
      startHoverMove(direction);
      return;
    }
    moveFolio(direction);
  };

  [folioPrevious, folioNext].forEach((control) => {
    const direction = control === folioPrevious ? -1 : 1;
    control.setAttribute('aria-pressed', 'false');
    control.addEventListener('pointerdown', (event) => {
      lastControlPointerType = event.pointerType;
    });
    control.addEventListener('click', (event) => {
      if (event.detail === 0) {
        lastControlPointerType = 'mouse';
      }
      handleControlClick(direction);
      lastControlPointerType = 'mouse';
    });
    control.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'mouse') {
        startHoverMove(direction);
      }
    });
    control.addEventListener('pointerleave', (event) => {
      if (event.pointerType === 'mouse') {
        stopAutoMove();
      }
    });
  });
}

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const filter = button.dataset.filter;
    filterButtons.forEach((item) => item.classList.toggle('is-active', item === button));
    folioGrid.scrollLeft = 0;
    folioGrid.querySelectorAll('.folio-card').forEach((card) => {
      const categories = card.dataset.category.split(' ');
      const shouldShow = filter === 'all' || categories.includes(filter);
      card.classList.toggle('is-hidden', !shouldShow);
    });

    if (folioModal && folioModalClose) {
      folioModalClose.addEventListener('click', () => folioModal.close());
      folioModal.addEventListener('click', (event) => {
        if (event.target === folioModal) {
          folioModal.close();
        }
      });
    }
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
    const body = encodeURIComponent(`Hi pinkfiremage,\n\nProject type: ${projectType}\n\n${message}\n\nYou can reach me at ${email}.`);
    window.location.href = `mailto:pinkfiremage@protonmail.com?subject=${subject}&body=${body}`;
    if (formStatus) {
      formStatus.textContent = 'Opening your email client…';
    }
  });
}
