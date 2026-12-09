/**
 * PulseFlow SaaS/AI Template — Interactive Behaviors
 * Zero dependencies, progressive enhancement, accessible by default.
 */

(() => {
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

  // --------------------------------------------------------------------------
  // 1. Adaptive Theme Toggle
  // --------------------------------------------------------------------------
  const metaColorScheme = document.querySelector('meta[name="color-scheme"]');
  const themeToggleBtn = document.getElementById('theme-toggle');
  const systemDarkQuery = window.matchMedia('(prefers-color-scheme: dark)');

  function getSystemScheme() {
    return systemDarkQuery.matches ? 'dark' : 'light';
  }

  function getRenderedScheme() {
    const stored = (() => {
      try {
        return localStorage.getItem('color-scheme');
      } catch {
        return null;
      }
    })();
    if (stored === 'light' || stored === 'dark') return stored;
    return getSystemScheme();
  }

  function applyColorScheme(value) {
    if (!metaColorScheme) return;
    metaColorScheme.content = value ?? 'light dark';
  }

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      const current = getRenderedScheme();
      const target = current === 'dark' ? 'light' : 'dark';
      const system = getSystemScheme();

      try {
        if (target === system) {
          localStorage.removeItem('color-scheme');
          applyColorScheme('light dark');
        } else {
          localStorage.setItem('color-scheme', target);
          applyColorScheme(target);
        }
      } catch {
        applyColorScheme(target === system ? 'light dark' : target);
      }
    });
  }

  window.addEventListener('storage', (e) => {
    if (e.key === 'color-scheme') {
      applyColorScheme(e.newValue ?? 'light dark');
    }
  });

  // --------------------------------------------------------------------------
  // 2. Mobile Navigation Menu
  // --------------------------------------------------------------------------
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');

  if (mobileMenuBtn && mobileMenu) {
    const setMenuOpen = (open) => {
      mobileMenuBtn.setAttribute('aria-expanded', String(open));
      mobileMenu.classList.toggle('hidden', !open);
    };

    mobileMenuBtn.addEventListener('click', () => {
      const isOpen = mobileMenuBtn.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!isOpen);
    });

    mobileMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMenuOpen(false));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileMenuBtn.getAttribute('aria-expanded') === 'true') {
        setMenuOpen(false);
        mobileMenuBtn.focus();
      }
    });
  }

  // --------------------------------------------------------------------------
  // 3. Pricing Billing Toggle (Monthly / Yearly) + View Transition
  // --------------------------------------------------------------------------
  const billingToggle = document.getElementById('billing-toggle');
  const priceElements = document.querySelectorAll('[data-price-monthly][data-price-yearly]');
  const periodLabels = document.querySelectorAll('[data-billing-period]');

  if (billingToggle && priceElements.length > 0) {
    let isYearly = true;

    const updatePrices = () => {
      billingToggle.setAttribute('aria-checked', String(isYearly));
      const thumb = billingToggle.querySelector('[data-toggle-thumb]');
      if (thumb) {
        thumb.style.transform = isYearly ? 'translateX(1.25rem)' : 'translateX(0)';
      }

      priceElements.forEach((el) => {
        el.textContent = isYearly ? el.dataset.priceYearly : el.dataset.priceMonthly;
      });
      periodLabels.forEach((el) => {
        el.textContent = isYearly ? '/mois (facturé/an)' : '/mois (sans engagement)';
      });
    };

    billingToggle.addEventListener('click', () => {
      isYearly = !isYearly;
      if (document.startViewTransition && !prefersReducedMotion) {
        document.startViewTransition(updatePrices);
      } else {
        updatePrices();
      }
    });

    updatePrices();
  }

  // --------------------------------------------------------------------------
  // 4. Spotlight Hover on Bento Cards
  // --------------------------------------------------------------------------
  if (!prefersReducedMotion) {
    document.querySelectorAll('.bento-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
        card.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
      });
    });
  }

  // --------------------------------------------------------------------------
  // 5. KPI Counter Animation (Progressive Enhancement)
  // --------------------------------------------------------------------------
  const counterNodes = document.querySelectorAll('[data-counter-target]');
  if (counterNodes.length > 0) {
    const formatCounter = (val, decimals, suffix) => {
      const formatted = decimals > 0
        ? val.toFixed(decimals)
        : Math.round(val).toLocaleString('en-US');
      return `${formatted}${suffix}`;
    };

    const animateCounter = (el) => {
      const target = Number(el.dataset.counterTarget);
      const decimals = Number(el.dataset.counterDecimals || 0);
      const suffix = el.dataset.counterSuffix || '';

      if (prefersReducedMotion || !('requestAnimationFrame' in window)) {
        el.textContent = formatCounter(target, decimals, suffix);
        return;
      }

      const duration = 900;
      const start = performance.now();
      const step = (now) => {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = formatCounter(target * eased, decimals, suffix);
        if (progress < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    if ('IntersectionObserver' in window) {
      const counterObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              animateCounter(entry.target);
              counterObs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.25 }
      );
      counterNodes.forEach((n) => counterObs.observe(n));
    } else {
      counterNodes.forEach(animateCounter);
    }
  }

  // --------------------------------------------------------------------------
  // 6. Native <dialog> Modal + Top-Layer Exit Fallback
  // --------------------------------------------------------------------------
  const demoDialog = document.getElementById('demo-dialog');

  if (demoDialog) {
    if (!('commandForElement' in HTMLButtonElement.prototype)) {
      document.querySelectorAll('[commandfor="demo-dialog"][command="show-modal"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (!demoDialog.open) demoDialog.showModal();
        });
      });
    }

    document.querySelectorAll('[commandfor="demo-dialog"][command="close"]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        closeTopLayer(demoDialog);
      });
    });

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e, dialog) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      demoDialog.addEventListener('pointerdown', (e) => {
        pressedOutside = outside(e, demoDialog);
      });
      demoDialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e, demoDialog)) closeTopLayer(demoDialog);
      });
    }

    demoDialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      closeTopLayer(demoDialog);
    });

    demoDialog.addEventListener('close', () => {
      demoDialog.returnValue = '';
    });

    const demoForm = document.getElementById('demo-form');
    const demoSuccess = document.getElementById('demo-success');

    if (demoForm && demoSuccess) {
      demoForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!demoForm.checkValidity()) {
          demoForm.reportValidity();
          return;
        }
        demoForm.classList.add('hidden');
        demoSuccess.classList.remove('hidden');
      });

      demoDialog.addEventListener('close', () => {
        demoForm.reset();
        demoForm.classList.remove('hidden');
        demoSuccess.classList.add('hidden');
      });
    }
  }

  // --------------------------------------------------------------------------
  // 7. Newsletter Form Feedback
  // --------------------------------------------------------------------------
  const newsletterForm = document.getElementById('newsletter-form');
  const newsletterFeedback = document.getElementById('newsletter-feedback');

  if (newsletterForm && newsletterFeedback) {
    newsletterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!newsletterForm.checkValidity()) {
        newsletterForm.reportValidity();
        return;
      }
      newsletterForm.reset();
      newsletterFeedback.classList.remove('hidden');
    });
  }

  // --------------------------------------------------------------------------
  // 8. Progressive Scroll Reveal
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
      { threshold: 0.12, rootMargin: '0px 0px -24px 0px' }
    );
    revealNodes.forEach((node) => observer.observe(node));
  } else {
    revealNodes.forEach((node) => node.classList.add('is-visible'));
  }
})();
