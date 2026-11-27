/**
 * Certified Properties - Custom Cursor View & Interactive Parallax Controller
 * Smooth lerp cursor ring with contextual labels + depth parallax on floating imagery
 */

(function () {
  const isTouchOrReduced =
    window.matchMedia('(pointer: coarse)').matches ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (isTouchOrReduced) return;

  document.addEventListener('DOMContentLoaded', () => {
    document.body.classList.add('cp-custom-cursor');

    // Create Cursor DOM Elements
    const dot = document.createElement('div');
    dot.className = 'cp-cursor-dot';

    const ring = document.createElement('div');
    ring.className = 'cp-cursor-ring';

    const label = document.createElement('span');
    label.className = 'cp-cursor-label';
    ring.appendChild(label);

    document.body.appendChild(dot);
    document.body.appendChild(ring);

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let ringX = mouseX;
    let ringY = mouseY;
    let visible = false;

    function setCursorState(mode, text = '') {
      ring.classList.remove('is-link', 'is-badge', 'is-zoom', 'is-hidden');
      if (mode === 'hidden') {
        ring.classList.add('is-hidden');
        dot.classList.add('is-hidden');
        label.textContent = '';
        return;
      }
      dot.classList.remove('is-hidden');
      if (mode === 'badge') {
        ring.classList.add('is-badge');
        label.textContent = text;
      } else if (mode === 'zoom') {
        ring.classList.add('is-zoom');
        label.textContent = '';
      } else if (mode === 'link') {
        ring.classList.add('is-link');
        label.textContent = '';
      } else {
        label.textContent = '';
      }
    }

    // Track Pointer Movement
    window.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!visible) {
        visible = true;
        dot.style.opacity = '1';
        ring.style.opacity = '1';
      }
      dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;

      // Determine Contextual Cursor View State
      const target = e.target;
      if (!target || typeof target.closest !== 'function') return;

      if (target.closest('input, textarea, select')) {
        setCursorState('hidden');
        return;
      }

      const floatCard = target.closest('.float-photo-card');
      if (floatCard) {
        setCursorState('badge', 'PREVIEW');
        return;
      }

      const highlightCard = target.closest('.auth-highlight-card');
      if (highlightCard) {
        setCursorState('zoom');
        return;
      }

      const listingCard = target.closest('.listing-card');
      if (listingCard && !target.closest('button, a')) {
        setCursorState('badge', 'VIEW');
        return;
      }

      const catCard = target.closest('.category-card, .corridor-pill');
      if (catCard) {
        setCursorState('badge', 'EXPLORE');
        return;
      }

      if (target.closest('a, button, .chip-btn, .auth-tab, .search-mode-btn, .fav-btn')) {
        setCursorState('link');
        return;
      }

      setCursorState('default');
    });

    document.addEventListener('mouseleave', () => {
      visible = false;
      dot.style.opacity = '0';
      ring.style.opacity = '0';
    });

    document.addEventListener('mousedown', () => {
      ring.classList.add('is-pressed');
    });

    document.addEventListener('mouseup', () => {
      ring.classList.remove('is-pressed');
    });

    // Smooth Lerp Loop for Ring
    function animateRing() {
      ringX += (mouseX - ringX) * 0.16;
      ringY += (mouseY - ringY) * 0.16;
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      requestAnimationFrame(animateRing);
    }
    requestAnimationFrame(animateRing);

    // Cursor-Reactive Depth Parallax on Floating Stages
    const stages = document.querySelectorAll('.auth-float-stage, .hero-float-stage');
    stages.forEach((stage) => {
      const cards = stage.querySelectorAll('.float-photo-card, .hero-float-pill');
      stage.addEventListener('mousemove', (e) => {
        const rect = stage.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        cards.forEach((card, idx) => {
          const depth = (idx + 1) * 7;
          card.style.setProperty('--px', `${(nx * depth).toFixed(1)}px`);
          card.style.setProperty('--py', `${(ny * depth).toFixed(1)}px`);
        });
      });
      stage.addEventListener('mouseleave', () => {
        cards.forEach((card) => {
          card.style.setProperty('--px', '0px');
          card.style.setProperty('--py', '0px');
        });
      });
    });

    // Subtle Radial Spotlight Glow on Cards
    document.addEventListener('mousemove', (e) => {
      const card = e.target && e.target.closest ? e.target.closest('.listing-card, .category-card, .service-card') : null;
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--glow-x', `${e.clientX - rect.left}px`);
      card.style.setProperty('--glow-y', `${e.clientY - rect.top}px`);
    });
  });
})();
