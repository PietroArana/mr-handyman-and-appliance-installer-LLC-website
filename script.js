/* ==========================================================================
   Main Script - Fade-in, Before/After Slider, Category Filter
   ========================================================================== */

(function() {
  'use strict';

  // ==========================================================================
  // IntersectionObserver for fade-in animations
  // ==========================================================================
  const fadeObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        fadeObserver.unobserve(entry.target);
      }
    });
  }, {
    rootMargin: '0px 0px -50px 0px',
    threshold: 0.1
  });

  document.querySelectorAll('.fade-in').forEach(el => fadeObserver.observe(el));

  // ==========================================================================
  // Before/After Image Slider
  // ==========================================================================
  function initBeforeAfterSliders() {
    const sliders = document.querySelectorAll('.ba-wrapper');

    sliders.forEach(wrapper => {
      const beforeImg = wrapper.querySelector('.ba-before');
      const handle = wrapper.querySelector('.ba-handle');
      if (!beforeImg || !handle) return;

      let isDragging = false;

      // Accessible slider semantics: role/tabindex/aria-* are applied here so
      // every slider stays consistent even if the markup is edited later.
      handle.setAttribute('role', 'slider');
      handle.setAttribute('tabindex', '0');
      handle.setAttribute('aria-orientation', 'horizontal');
      handle.setAttribute('aria-valuemin', '0');
      handle.setAttribute('aria-valuemax', '100');
      handle.setAttribute('aria-valuenow', '50');
      if (!handle.getAttribute('aria-label')) {
        const title = wrapper.closest('.project-card')?.querySelector('h3')?.textContent?.trim();
        handle.setAttribute('aria-label',
          title ? `Compare before and after: ${title}` : 'Compare before and after');
      }
      function applyPercent(percent) {
        const value = Math.round(Math.max(0, Math.min(100, percent)));
        beforeImg.style.clipPath = `inset(0 ${100 - value}% 0 0)`;
        handle.style.left = `${value}%`;
        handle.setAttribute('aria-valuenow', String(value));
        handle.setAttribute('aria-valuetext',
          `${value}% before / ${100 - value}% after`);
      }

      function setPosition(clientX) {
        const rect = wrapper.getBoundingClientRect();
        if (!rect.width) return;
        const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
        applyPercent((x / rect.width) * 100);
      }

      function onPointerDown(e) {
        isDragging = true;
        setPosition(e.clientX || (e.touches && e.touches[0].clientX));
        e.preventDefault();
      }

      function onPointerMove(e) {
        if (!isDragging) return;
        setPosition(e.clientX || (e.touches && e.touches[0].clientX));
      }

      function onPointerUp() {
        isDragging = false;
      }

      // Mouse events
      wrapper.addEventListener('mousedown', onPointerDown);
      window.addEventListener('mousemove', onPointerMove);
      window.addEventListener('mouseup', onPointerUp);

      // Touch events
      wrapper.addEventListener('touchstart', onPointerDown, { passive: true });
      window.addEventListener('touchmove', onPointerMove, { passive: false });
      window.addEventListener('touchend', onPointerUp);

      // Keyboard accessibility
      handle.addEventListener('keydown', (e) => {
        const current = parseFloat(handle.getAttribute('aria-valuenow'));
        const step = e.shiftKey ? 20 : 5;
        let newLeft = null;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') newLeft = current - step;
        else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') newLeft = current + step;
        else if (e.key === 'Home') newLeft = 0;
        else if (e.key === 'End') newLeft = 100;
        else return;
        e.preventDefault();
        applyPercent(newLeft);
      });

      // Click on wrapper to jump to position
      wrapper.addEventListener('click', (e) => {
        if (e.target === handle) return;
        setPosition(e.clientX);
      });
    });
  }

  // ==========================================================================
  // Category Filter for Project Cards
  // ==========================================================================
  function initCategoryFilter() {
    const buttons = document.querySelectorAll('.category-btn');
    const cards = document.querySelectorAll('.project-card');
    const countEl = document.querySelector('.work-count');

    buttons.forEach(btn => {
      btn.addEventListener('click', () => {
        const category = btn.dataset.category;

        // Update active button
        buttons.forEach(b => {
          b.classList.remove('active');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');

        // Filter cards with animation
        let shown = 0;
        cards.forEach((card, index) => {
          const cardCat = card.dataset.category;
          const shouldShow = category === 'all' || cardCat === category;

          if (shouldShow) {
            card.style.display = '';
            // Force reflow for animation
            card.offsetHeight;
            card.style.transitionDelay = `${shown * 40}ms`;
            card.classList.add('visible');
            card.classList.remove('hidden');
            shown++;
          } else {
            card.classList.remove('visible');
            card.classList.add('hidden');
            // Wait for fade out before hiding
            setTimeout(() => {
              if (card.classList.contains('hidden')) {
                card.style.display = 'none';
              }
            }, 300);
          }
        });

        if (countEl) {
          const label = btn.textContent.trim();
          countEl.textContent = `${label}: showing ${shown} of ${cards.length} projects`;
        }
      });
    });
  }

  // ==========================================================================
  // Current Year in Footer
  // ==========================================================================
  function setCurrentYear() {
    const yearEl = document.getElementById('year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();
  }

  // ==========================================================================
  // "Last updated" date on the Privacy Policy page
  // ==========================================================================
  function setPolicyDate() {
    const dateEl = document.getElementById('policy-date');
    if (!dateEl) return;

    // Show the policy's real revision date when the article provides one
    // (data-last-updated as YYYY-MM-DD); otherwise fall back to today.
    const article = document.querySelector('.policy-card[data-last-updated]');
    const source = article ? article.getAttribute('data-last-updated') : null;
    const date = source ? new Date(`${source}T12:00:00`) : new Date();

    dateEl.textContent = Number.isNaN(date.getTime())
      ? new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
      : date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  }

  // ==========================================================================
  // Smooth Scroll Offset for Sticky Header
  // ==========================================================================
  function initSmoothScrollOffset() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
      anchor.addEventListener('click', function(e) {
        const targetId = this.getAttribute('href');
        if (targetId === '#') return;
        const target = document.querySelector(targetId);
        if (target) {
          e.preventDefault();
          const headerHeight = document.querySelector('.site-header').offsetHeight;
          const targetPosition = target.getBoundingClientRect().top + window.pageYOffset - headerHeight;
          window.scrollTo({ top: targetPosition, behavior: 'smooth' });
          // Update URL without scrolling
          history.pushState(null, '', targetId);
        }
      });
    });
  }

  // ==========================================================================
  // Form Submission Feedback (Formspree)
  // ==========================================================================
  function initFormFeedback() {
    const form = document.querySelector('.contact-form');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      // Prevent the browser's native POST/navigation so the inline
      // "Sent!" feedback stays visible.
      e.preventDefault();

      const submitBtn = form.querySelector('button[type="submit"]');
      const originalText = submitBtn.textContent;
      const status = form.querySelector('.form-status');

      function setStatus(message, isError) {
        if (status) {
          status.textContent = message;
          status.classList.toggle('error', !!isError);
        }
      }

      // Honeypot: a filled hidden field means a bot submitted the form.
      const gotcha = form.querySelector('[name="_gotcha"]');
      if (gotcha && gotcha.value) {
        setStatus('Your request was received.', false);
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending...';

      try {
        const response = await fetch(form.action, {
          method: 'POST',
          body: new FormData(form),
          headers: { 'Accept': 'application/json' }
        });

        if (response.ok) {
          submitBtn.textContent = 'Sent!';
          submitBtn.style.backgroundColor = 'var(--color-primary)';
          setStatus('Thanks! Your estimate request was sent. We will reply within 2 business hours.', false);
          form.reset();
          setTimeout(() => {
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
            submitBtn.style.backgroundColor = '';
            setStatus('', false);
          }, 3000);
        } else {
          throw new Error('Form submission failed');
        }
      } catch (err) {
        submitBtn.textContent = 'Error - Try Again';
        submitBtn.style.backgroundColor = 'var(--color-error)';
        setStatus('Something went wrong. Please call +1 (571) 470-1312 or email Mrhandyman0821@gmail.com instead.', true);
        setTimeout(() => {
          submitBtn.textContent = originalText;
          submitBtn.disabled = false;
          submitBtn.style.backgroundColor = '';
        }, 3000);
      }
    });
  }

  // ==========================================================================
  // Initialize Everything
  // ==========================================================================
  function init() {
    initBeforeAfterSliders();
    initCategoryFilter();
    setCurrentYear();
    setPolicyDate();
    initSmoothScrollOffset();
    initFormFeedback();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
