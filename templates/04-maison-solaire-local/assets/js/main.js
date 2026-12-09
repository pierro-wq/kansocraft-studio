/**
 * Maison Solaire — Local Restaurant & Artisan Template
 * Theme toggle, View Transitions menu filter, native <dialog> booking & summary.
 */

(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let supportsDisplayTransition;
  function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
      return false;
    }
    const probe = document.createElement('div');
    probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = 'none';
    supportsDisplayTransition = getComputedStyle(probe).display === 'block';
    probe.remove();
    return supportsDisplayTransition;
  }

  function supportsTopLayerExit() {
    return Boolean(window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay());
  }

  async function closeTopLayer(dialog) {
    if (!dialog || !dialog.open) return;
    if (!supportsTopLayerExit()) {
      dialog.setAttribute('data-closing', '');
      const animations = dialog.getAnimations({ subtree: true });
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((r) => setTimeout(r, 500)),
        ]);
      }
      if (!dialog.hasAttribute('data-closing')) return;
      dialog.removeAttribute('data-closing');
    }
    dialog.close();
  }

  // 1. Adaptive Theme Toggle
  const metaColorScheme = document.querySelector('meta[name="color-scheme"]');
  const themeToggleBtn = document.getElementById('theme-toggle');
  const systemDarkQuery = window.matchMedia('(prefers-color-scheme: dark)');

  const getSystemScheme = () => (systemDarkQuery.matches ? 'dark' : 'light');
  const getRenderedScheme = () => {
    try {
      const saved = localStorage.getItem('color-scheme');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {}
    return getSystemScheme();
  };

  if (themeToggleBtn && metaColorScheme) {
    themeToggleBtn.addEventListener('click', () => {
      const current = getRenderedScheme();
      const target = current === 'dark' ? 'light' : 'dark';
      const system = getSystemScheme();
      try {
        if (target === system) {
          localStorage.removeItem('color-scheme');
          metaColorScheme.content = 'light dark';
        } else {
          localStorage.setItem('color-scheme', target);
          metaColorScheme.content = target;
        }
      } catch {
        metaColorScheme.content = target === system ? 'light dark' : target;
      }
    });
  }

  window.addEventListener('storage', (e) => {
    if (e.key === 'color-scheme' && metaColorScheme) {
      metaColorScheme.content = e.newValue ?? 'light dark';
    }
  });

  // 2. Menu Filter with View Transitions
  const filterBtns = document.querySelectorAll('[data-menu-filter]');
  const menuItems = document.querySelectorAll('[data-menu-cat]');

  if (filterBtns.length > 0 && menuItems.length > 0) {
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const selected = btn.dataset.menuFilter;
        const updateDOM = () => {
          filterBtns.forEach((b) => {
            const active = b === btn;
            b.setAttribute('aria-pressed', String(active));
            b.classList.toggle('bg-[var(--text-primary)]', active);
            b.classList.toggle('text-[var(--bg-page)]', active);
            b.classList.toggle('text-[var(--text-secondary)]', !active);
          });
          menuItems.forEach((item) => {
            const match = selected === 'all' || item.dataset.menuCat === selected;
            item.classList.toggle('hidden', !match);
          });
        };

        if (document.startViewTransition && !prefersReducedMotion) {
          document.startViewTransition(updateDOM);
        } else {
          updateDOM();
        }
      });
    });
  }

  // 3. Native <dialog> Table Booking Modal
  const bookingDialog = document.getElementById('booking-dialog');

  if (bookingDialog) {
    if (!('commandForElement' in HTMLButtonElement.prototype)) {
      document.querySelectorAll('[commandfor="booking-dialog"][command="show-modal"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (!bookingDialog.open) bookingDialog.showModal();
        });
      });
    }

    document.querySelectorAll('[commandfor="booking-dialog"][command="close"]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        closeTopLayer(bookingDialog);
      });
    });

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e, d) => {
        const r = d.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      bookingDialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e, bookingDialog); });
      bookingDialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e, bookingDialog)) closeTopLayer(bookingDialog);
      });
    }

    bookingDialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      closeTopLayer(bookingDialog);
    });

    bookingDialog.addEventListener('close', () => { bookingDialog.returnValue = ''; });

    const bookingForm = document.getElementById('booking-form');
    const bookingSuccess = document.getElementById('booking-success');
    const bookingSummary = document.getElementById('booking-summary');

    if (bookingForm && bookingSuccess) {
      bookingForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!bookingForm.checkValidity()) {
          bookingForm.reportValidity();
          return;
        }
        const name = document.getElementById('book-name')?.value.trim() || 'Client';
        const date = document.getElementById('book-date')?.value || '';
        const service = document.getElementById('book-service')?.value || '';
        const guests = document.getElementById('book-guests')?.value || '';
        if (bookingSummary) {
          bookingSummary.textContent = `${name} · ${guests} — ${date} (${service})`;
        }
        bookingForm.classList.add('hidden');
        bookingSuccess.classList.remove('hidden');
      });

      bookingDialog.addEventListener('close', () => {
        bookingForm.reset();
        bookingForm.classList.remove('hidden');
        bookingSuccess.classList.add('hidden');
      });
    }
  }

  // 4. Progressive Scroll Reveal
  const revealNodes = document.querySelectorAll('.reveal-on-scroll');
  if (!prefersReducedMotion && 'IntersectionObserver' in window && revealNodes.length > 0) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    revealNodes.forEach((n) => observer.observe(n));
  } else {
    revealNodes.forEach((n) => n.classList.add('is-visible'));
  }
})();
