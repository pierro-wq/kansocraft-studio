/**
 * Atelier Kanso — Editorial Studio Template
 * View Transitions filter, Case Study <dialog> reader (textContent-only),
 * accessible marquee pause, theme toggle & top-layer <dialog>.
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

  function setupDialog(dialog) {
    if (!dialog) return;

    document.querySelectorAll(`[commandfor="${dialog.id}"][command="close"]`).forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        closeTopLayer(dialog);
      });
    });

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

    dialog.addEventListener('close', () => { dialog.returnValue = ''; });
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
  // 2. Category Filter for Case Studies with View Transitions
  // --------------------------------------------------------------------------
  const filterBtns = document.querySelectorAll('[data-filter]');
  const workItems = document.querySelectorAll('[data-category]');

  if (filterBtns.length > 0 && workItems.length > 0) {
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const selected = btn.dataset.filter;
        const updateDOM = () => {
          filterBtns.forEach((b) => {
            const active = b === btn;
            b.setAttribute('aria-pressed', String(active));
            b.classList.toggle('bg-[var(--text-primary)]', active);
            b.classList.toggle('text-[var(--bg-page)]', active);
            b.classList.toggle('text-[var(--text-secondary)]', !active);
          });

          workItems.forEach((item) => {
            const match = selected === 'all' || item.dataset.category === selected;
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

  // --------------------------------------------------------------------------
  // 3. Accessible Marquee Pause Control (WCAG 2.2.2)
  // --------------------------------------------------------------------------
  const marqueeWrap = document.getElementById('marquee-wrap');
  const marqueePauseBtn = document.getElementById('marquee-pause-btn');

  if (marqueeWrap && marqueePauseBtn) {
    marqueePauseBtn.addEventListener('click', () => {
      const isPaused = marqueeWrap.dataset.paused === 'true';
      marqueeWrap.dataset.paused = String(!isPaused);
      marqueePauseBtn.textContent = isPaused ? 'Pause' : 'Play';
    });
  }

  // --------------------------------------------------------------------------
  // 4. Case Study Reader <dialog> + Inquiry <dialog>
  // --------------------------------------------------------------------------
  const CASE_STUDIES = {
    vesper: {
      title: 'Maison Vesper — Architectural Ceramics',
      meta: '2026 · Art Direction · E-Commerce',
      gradient: 'linear-gradient(135deg, #b45309, #1c1917)',
      challenge: 'Reframe handmade ceramic collections into an editorial online flagship without slowing product discovery.',
      solution: 'Asymmetric lookbook grid, tactile finish swatches, and frictionless zero-bloat checkout flow.',
      impact: '+168% Online Ceramic Sales',
    },
    kinetix: {
      title: 'Kinetix Audio — Spatial Synth Hardware',
      meta: '2026 · Interactive Web · 3D Motion',
      gradient: 'linear-gradient(135deg, #4f46e5, #0f172a)',
      challenge: 'Let musicians audition hardware spatial filters directly in the browser before pre-ordering.',
      solution: 'Custom WebAudio preview strip paired with Swiss typographic specs and tactile rotary controls.',
      impact: 'Awwwards SOTD · 60fps WebAudio',
    },
    nord: {
      title: 'Fondation Nord — Contemporary Art Archive',
      meta: '2025 · Editorial System · Typography',
      gradient: 'linear-gradient(135deg, #0f766e, #111827)',
      challenge: 'Make 1,200+ archived exhibitions fast to browse on mobile while honoring museum print heritage.',
      solution: 'Variable serif/sans scale, instant category indexing, and high-contrast keyboard navigation.',
      impact: '1,200+ Works Indexed · 0.4s Search',
    },
    meridian: {
      title: 'Meridian Capital — Climate Venture Fund',
      meta: '2025 · Design System · Web Platform',
      gradient: 'linear-gradient(135deg, #15803d, #09090b)',
      challenge: 'Communicate technical climate theses and portfolio metrics with clarity to institutional LPs.',
      solution: 'Modular tokenized design system, interactive impact index, and accessible data narratives.',
      impact: '$140M Fund Identity Relaunch',
    },
  };

  const caseDialog = document.getElementById('case-dialog');
  const inquiryDialog = document.getElementById('inquiry-dialog');
  const inqScope = document.getElementById('inq-scope');

  setupDialog(caseDialog);
  setupDialog(inquiryDialog);

  if (caseDialog) {
    const banner = document.getElementById('case-visual-banner');
    const metaEl = document.getElementById('case-meta');
    const titleEl = document.getElementById('case-dialog-title');
    const challengeEl = document.getElementById('case-challenge');
    const solutionEl = document.getElementById('case-solution');
    const impactEl = document.getElementById('case-impact');
    const inquireBtn = document.getElementById('case-inquire-btn');
    let activeCaseTitle = '';

    document.querySelectorAll('[data-case-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const data = CASE_STUDIES[btn.dataset.caseId];
        if (!data) return;
        activeCaseTitle = data.title;
        if (banner) banner.style.background = data.gradient;
        if (metaEl) metaEl.textContent = data.meta;
        if (titleEl) titleEl.textContent = data.title;
        if (challengeEl) challengeEl.textContent = data.challenge;
        if (solutionEl) solutionEl.textContent = data.solution;
        if (impactEl) impactEl.textContent = data.impact;
        if (!caseDialog.open) caseDialog.showModal();
      });
    });

    if (inquireBtn && inquiryDialog) {
      inquireBtn.addEventListener('click', async () => {
        await closeTopLayer(caseDialog);
        if (inqScope && activeCaseTitle) {
          inqScope.value = `Similar scope to ${activeCaseTitle} — `;
        }
        if (!inquiryDialog.open) inquiryDialog.showModal();
      });
    }
  }

  if (inquiryDialog) {
    if (!('commandForElement' in HTMLButtonElement.prototype)) {
      document.querySelectorAll('[commandfor="inquiry-dialog"][command="show-modal"]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (!inquiryDialog.open) inquiryDialog.showModal();
        });
      });
    }

    const form = document.getElementById('inquiry-form');
    const success = document.getElementById('inquiry-success');
    if (form && success) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!form.checkValidity()) {
          form.reportValidity();
          return;
        }
        form.classList.add('hidden');
        success.classList.remove('hidden');
      });

      inquiryDialog.addEventListener('close', () => {
        form.reset();
        form.classList.remove('hidden');
        success.classList.add('hidden');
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
