/**
 * VortexAPI DevTools Template — Interactive Code Tabs (Keyboard Nav), Copy,
 * Dynamic Slider + Tier Badge, Scroll Reveal & Top-Layer <dialog> Exit Helper.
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
  // 2. Interactive Multi-Language Code Tabs (Click + ArrowKeys) & Copy
  // --------------------------------------------------------------------------
  const tabBtns = Array.from(document.querySelectorAll('[data-code-tab]'));
  const codePanels = document.querySelectorAll('[data-code-panel]');
  const copyBtn = document.getElementById('copy-code-btn');

  const activateTab = (btn) => {
    const lang = btn.dataset.codeTab;
    tabBtns.forEach((b) => {
      const active = b === btn;
      b.setAttribute('aria-selected', String(active));
      b.tabIndex = active ? 0 : -1;
      b.classList.toggle('border-emerald-500', active);
      b.classList.toggle('text-[var(--text-primary)]', active);
      b.classList.toggle('border-transparent', !active);
      b.classList.toggle('text-[var(--text-muted)]', !active);
    });
    codePanels.forEach((panel) => {
      panel.classList.toggle('hidden', panel.dataset.codePanel !== lang);
    });
  };

  if (tabBtns.length > 0 && codePanels.length > 0) {
    tabBtns.forEach((btn, idx) => {
      btn.tabIndex = idx === 0 ? 0 : -1;
      btn.addEventListener('click', () => activateTab(btn));
      btn.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        const dir = e.key === 'ArrowRight' ? 1 : -1;
        const nextBtn = tabBtns[(idx + dir + tabBtns.length) % tabBtns.length];
        activateTab(nextBtn);
        nextBtn.focus();
      });
    });
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const visiblePanel = Array.from(codePanels).find((p) => !p.classList.contains('hidden'));
      if (!visiblePanel) return;
      const text = visiblePanel.innerText.trim();
      try {
        await navigator.clipboard.writeText(text);
        const orig = copyBtn.textContent;
        copyBtn.textContent = 'Copied!';
        setTimeout(() => { copyBtn.textContent = orig; }, 1600);
      } catch {
        copyBtn.textContent = 'Press Ctrl+C';
      }
    });
  }

  // --------------------------------------------------------------------------
  // 3. Interactive Request Volume Price Estimator + Tier Badge + Track Fill
  // --------------------------------------------------------------------------
  const reqRange = document.getElementById('req-range');
  const reqDisplay = document.getElementById('req-display');
  const costDisplay = document.getElementById('cost-display');
  const tierBadge = document.getElementById('tier-badge');

  if (reqRange && reqDisplay && costDisplay) {
    const updateEstimate = () => {
      const millions = Number(reqRange.value);
      const min = Number(reqRange.min || 1);
      const max = Number(reqRange.max || 50);
      const pct = ((millions - min) / (max - min)) * 100;
      reqRange.style.setProperty('--slider-pct', `${pct}%`);

      reqDisplay.textContent = `${millions}M req / mo`;
      const price = millions <= 1 ? 0 : Math.round((millions - 1) * 12 + 29);
      costDisplay.textContent = `$${price}/mo`;

      if (tierBadge) {
        if (millions <= 1) {
          tierBadge.textContent = 'FREE TIER';
        } else if (millions <= 25) {
          tierBadge.textContent = 'PRO USAGE';
        } else {
          tierBadge.textContent = 'ENTERPRISE SCALE';
        }
      }
    };
    reqRange.addEventListener('input', updateEstimate);
    updateEstimate();
  }

  // --------------------------------------------------------------------------
  // 4. Native <dialog> Sandbox API Key Modal + Top-Layer Fallbacks + Copy Key
  // --------------------------------------------------------------------------
  const keyDialog = document.getElementById('key-dialog');
  if (keyDialog) {
    if (!('commandForElement' in HTMLButtonElement.prototype)) {
      document.querySelectorAll('[commandfor="key-dialog"][command="show-modal"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (!keyDialog.open) keyDialog.showModal();
        });
      });
    }

    document.querySelectorAll('[commandfor="key-dialog"][command="close"]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        closeTopLayer(keyDialog);
      });
    });

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e, d) => {
        const r = d.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      keyDialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e, keyDialog); });
      keyDialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e, keyDialog)) closeTopLayer(keyDialog);
      });
    }

    keyDialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      closeTopLayer(keyDialog);
    });

    keyDialog.addEventListener('close', () => { keyDialog.returnValue = ''; });

    const keyForm = document.getElementById('key-form');
    const keyResult = document.getElementById('key-result');
    const copyKeyBtn = document.getElementById('copy-key-btn');
    const sandboxKeyVal = document.getElementById('sandbox-key-val');

    if (copyKeyBtn && sandboxKeyVal) {
      copyKeyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(sandboxKeyVal.textContent.trim());
          copyKeyBtn.textContent = 'Copied!';
          setTimeout(() => { copyKeyBtn.textContent = 'Copy'; }, 1500);
        } catch {}
      });
    }

    if (keyForm && keyResult) {
      keyForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!keyForm.checkValidity()) {
          keyForm.reportValidity();
          return;
        }
        keyForm.classList.add('hidden');
        keyResult.classList.remove('hidden');
      });
      keyDialog.addEventListener('close', () => {
        keyForm.reset();
        keyForm.classList.remove('hidden');
        keyResult.classList.add('hidden');
      });
    }
  }

  // --------------------------------------------------------------------------
  // 5. Progressive Scroll Reveal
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
    revealNodes.forEach((n) => observer.observe(n));
  } else {
    revealNodes.forEach((n) => n.classList.add('is-visible'));
  }
})();
