/**
 * Storefront Interactions — Checkout URL routing, Theme toggle, View Transitions filter,
 * spotlight cards, Quick Preview iframe modal (Desktop/Mobile), and top-layer <dialog>.
 */

(() => {
  // Coller ici tes liens produits Gumroad / Lemon Squeezy dès qu'ils sont créés :
  const CHECKOUT_LINKS = {
    bundle: 'https://volto81.gumroad.com/l/byoez',    // Pack Complet 4 Templates (79 €)
    pulseflow: 'https://volto81.gumroad.com/l/ssugoz', // PulseFlow AI (29 €)
    kanso: 'https://volto81.gumroad.com/l/aoocvh',     // Atelier Kanso (35 €)
    vortex: 'https://volto81.gumroad.com/l/zrabh',    // VortexAPI (39 €)
    solaire: 'https://volto81.gumroad.com/l/tkjmpt',   // Maison Solaire (29 €)
  };

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // --------------------------------------------------------------------------
  // Top-Layer Exit Fallback Helper
  // --------------------------------------------------------------------------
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

  function setupDialog(dialog) {
    if (!dialog) return;

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e, d) => {
        const r = d.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e, dialog); });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e, dialog)) closeTopLayer(dialog);
      });
    }

    dialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      closeTopLayer(dialog);
    });

    document.querySelectorAll(`[commandfor="${dialog.id}"][command="close"]`).forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        closeTopLayer(dialog);
      });
    });

    dialog.addEventListener('close', () => {
      dialog.returnValue = '';
    });
  }

  // --------------------------------------------------------------------------
  // 1. Adaptive Theme Toggle
  // --------------------------------------------------------------------------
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

  // --------------------------------------------------------------------------
  // 2. Category Filter with View Transitions
  // --------------------------------------------------------------------------
  const filterBtns = document.querySelectorAll('[data-store-filter]');
  const cards = document.querySelectorAll('[data-template-cat]');

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.storeFilter;
      const updateDOM = () => {
        filterBtns.forEach((b) => {
          const active = b === btn;
          b.setAttribute('aria-pressed', String(active));
          b.classList.toggle('bg-[var(--text-primary)]', active);
          b.classList.toggle('text-[var(--bg-page)]', active);
          b.classList.toggle('text-[var(--text-secondary)]', !active);
        });
        cards.forEach((card) => {
          const match = cat === 'all' || card.dataset.templateCat === cat;
          card.classList.toggle('hidden', !match);
        });
      };

      if (document.startViewTransition && !prefersReducedMotion) {
        document.startViewTransition(updateDOM);
      } else {
        updateDOM();
      }
    });
  });

  // --------------------------------------------------------------------------
  // 3. Spotlight Pointer Tracking on Store Cards
  // --------------------------------------------------------------------------
  if (!prefersReducedMotion) {
    document.querySelectorAll('.store-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
        card.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
      });
    });
  }

  // --------------------------------------------------------------------------
  // 4. Checkout / Gumroad Routing & Fallback Modal
  // --------------------------------------------------------------------------
  const buyDialog = document.getElementById('buy-dialog');
  const buyTitle = document.getElementById('buy-item-title');
  const buyPrice = document.getElementById('buy-item-price');
  const buyZip = document.getElementById('buy-item-zip');

  setupDialog(buyDialog);

  function triggerBuy(key, title, price, zip) {
    const directUrl = key && CHECKOUT_LINKS[key] ? CHECKOUT_LINKS[key].trim() : '';
    if (directUrl) {
      window.open(directUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    if (!buyDialog) return;
    if (buyTitle) buyTitle.textContent = title || 'Template';
    if (buyPrice) buyPrice.textContent = price || '';
    if (buyZip) buyZip.textContent = zip || '';
    if (!buyDialog.open) buyDialog.showModal();
  }

  document.querySelectorAll('[data-buy-title]').forEach((btn) => {
    btn.addEventListener('click', () => {
      triggerBuy(btn.dataset.buyKey, btn.dataset.buyTitle, btn.dataset.buyPrice, btn.dataset.buyZip);
    });
  });

  // --------------------------------------------------------------------------
  // 5. Live Quick-Preview Iframe Modal (Desktop / Mobile 390px switch)
  // --------------------------------------------------------------------------
  const previewDialog = document.getElementById('preview-dialog');
  const previewTitle = document.getElementById('preview-title');
  const previewFrame = document.getElementById('preview-iframe');
  const previewExternalLink = document.getElementById('preview-external-link');
  const previewBuyBtn = document.getElementById('preview-buy-btn');
  const viewportBtns = document.querySelectorAll('[data-preview-viewport]');

  setupDialog(previewDialog);

  if (previewDialog && previewFrame) {
    const setViewport = (mode) => {
      viewportBtns.forEach((b) => {
        const active = b.dataset.previewViewport === mode;
        b.setAttribute('aria-pressed', String(active));
        b.classList.toggle('bg-[var(--text-primary)]', active);
        b.classList.toggle('text-[var(--bg-page)]', active);
        b.classList.toggle('text-[var(--text-secondary)]', !active);
      });
      previewFrame.style.width = mode === 'mobile' ? '390px' : '100%';
    };

    viewportBtns.forEach((btn) => {
      btn.addEventListener('click', () => setViewport(btn.dataset.previewViewport));
    });

    document.querySelectorAll('[data-preview-url]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const url = btn.dataset.previewUrl;
        if (previewTitle) previewTitle.textContent = btn.dataset.previewTitle || 'Aperçu du modèle';
        if (previewExternalLink) previewExternalLink.href = url;
        if (previewBuyBtn) {
          previewBuyBtn.dataset.previewBuyKey = btn.dataset.previewBuyKey || '';
          previewBuyBtn.dataset.buyTitle = btn.dataset.previewBuyTitle || '';
          previewBuyBtn.dataset.buyPrice = btn.dataset.previewBuyPrice || '';
          previewBuyBtn.dataset.buyZip = btn.dataset.previewBuyZip || '';
        }
        setViewport('desktop');
        previewFrame.src = url;
        if (!previewDialog.open) previewDialog.showModal();
      });
    });

    if (previewBuyBtn) {
      previewBuyBtn.addEventListener('click', async () => {
        const { previewBuyKey: k, buyTitle: t, buyPrice: p, buyZip: z } = previewBuyBtn.dataset;
        await closeTopLayer(previewDialog);
        triggerBuy(k, t, p, z);
      });
    }

    previewDialog.addEventListener('close', () => {
      previewFrame.src = 'about:blank';
    });
  }

  // --------------------------------------------------------------------------
  // 6. Progressive Scroll Reveal
  // --------------------------------------------------------------------------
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
    revealNodes.forEach((node) => observer.observe(node));
  } else {
    revealNodes.forEach((node) => node.classList.add('is-visible'));
  }
})();
