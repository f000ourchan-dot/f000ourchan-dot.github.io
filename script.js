(function () {
  'use strict';

  /* =======================================================
     Данные для быстрой замены
     ======================================================= */

  const TELEGRAM = "Hatte_all";
  const ORDER_MESSAGE = "Привет! Хочу заказать сайт. Идея: ... Сроки: ... Бюджет: ...";

  const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointerQuery = window.matchMedia('(pointer: fine)');
  const mobileMenuQuery = window.matchMedia('(max-width: 960px)');

  const prefersReducedMotion = function () {
    return reduceMotionQuery.matches;
  };

  const hasFinePointer = function () {
    return finePointerQuery.matches;
  };

  function onReady(callback) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', callback, { once: true });
    } else {
      callback();
    }
  }

  function isVisible(element) {
    if (!element || typeof element.getClientRects !== 'function') {
      return false;
    }

    const styles = window.getComputedStyle(element);
    return styles.display !== 'none' && styles.visibility !== 'hidden' && element.getClientRects().length > 0;
  }

  function subscribeToMedia(query, handler) {
    if (typeof query.addEventListener === 'function') {
      query.addEventListener('change', handler);
    } else if (typeof query.addListener === 'function') {
      query.addListener(handler);
    }
  }

  /* =======================================================
     Telegram и год
     ======================================================= */

  function setupTelegramLinks() {
    const telegramUrl = 'https://t.me/' + TELEGRAM + '?text=' + encodeURIComponent(ORDER_MESSAGE);

    document.querySelectorAll('a[data-telegram]').forEach(function (link) {
      link.setAttribute('href', telegramUrl);
    });
  }

  function setupCurrentYear() {
    const yearNode = document.getElementById('year');

    if (yearNode) {
      yearNode.textContent = String(new Date().getFullYear());
    }
  }

  /* =======================================================
     Навигация и мобильное меню
     ======================================================= */

  function setupNavigation() {
    const header = document.querySelector('.site-header');
    const nav = document.getElementById('primary-nav');
    const menuToggle = document.querySelector('.menu-toggle');

    if (!header || !nav || !menuToggle) {
      return;
    }

    const brand = header.querySelector('.brand');
    const firstNavLink = nav.querySelector('.nav__link');
    const pageContent = [
      document.getElementById('main'),
      document.querySelector('.site-footer'),
      document.querySelector('.skip-link')
    ].filter(Boolean);
    let menuIsOpen = false;
    let lastFocusedElement = null;

    function getFocusableElements() {
      return Array.from(header.querySelectorAll('a[href], button:not([disabled])')).filter(isVisible);
    }

    function setBackgroundInert(isInert) {
      pageContent.forEach(function (element) {
        if (isInert) {
          element.setAttribute('inert', '');
        } else {
          element.removeAttribute('inert');
        }
      });
    }

    function setMenuState(isOpen, restoreFocus) {
      if (isOpen === menuIsOpen) {
        return;
      }

      menuIsOpen = isOpen;
      document.body.classList.toggle('nav-open', isOpen);
      setBackgroundInert(isOpen);
      menuToggle.setAttribute('aria-expanded', String(isOpen));
      menuToggle.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');

      if (isOpen) {
        lastFocusedElement = document.activeElement && document.activeElement !== document.body
          ? document.activeElement
          : menuToggle;

        const focusFirstLink = function () {
          if (menuIsOpen && firstNavLink) {
            firstNavLink.focus({ preventScroll: true });
          }
        };

        window.requestAnimationFrame(focusFirstLink);
        window.setTimeout(focusFirstLink, 50);
      } else if (restoreFocus) {
        const focusTarget = lastFocusedElement instanceof HTMLElement ? lastFocusedElement : menuToggle;
        focusTarget.focus({ preventScroll: true });
      }
    }

    menuToggle.addEventListener('click', function () {
      setMenuState(!menuIsOpen, true);
    });

    function focusNavigationTarget(link) {
      const href = link.getAttribute('href');

      if (!href || href.charAt(0) !== '#' || href.length < 2) {
        return;
      }

      const destination = document.getElementById(href.slice(1));

      if (!destination) {
        return;
      }

      destination.setAttribute('tabindex', '-1');
      destination.classList.add('focus-target');
      destination.focus({ preventScroll: true });

      destination.addEventListener('blur', function () {
        destination.removeAttribute('tabindex');
        destination.classList.remove('focus-target');
      }, { once: true });
    }

    nav.addEventListener('click', function (event) {
      if (!mobileMenuQuery.matches) {
        return;
      }

      const target = event.target;

      if (target instanceof Element) {
        const link = target.closest('a[href]');

        if (link) {
          setMenuState(false, false);

          if (link.classList.contains('nav__link')) {
            focusNavigationTarget(link);
          }

          return;
        }

        if (target === nav) {
          setMenuState(false, true);
        }
      }
    });

    if (brand) {
      brand.addEventListener('click', function () {
        if (menuIsOpen) {
          setMenuState(false, false);
        }
      });
    }

    document.addEventListener('keydown', function (event) {
      if (!menuIsOpen) {
        return;
      }

      if (event.key === 'Escape') {
        event.preventDefault();
        setMenuState(false, true);
        return;
      }

      if (event.key !== 'Tab') {
        return;
      }

      const focusableElements = getFocusableElements();

      if (!focusableElements.length) {
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (!header.contains(document.activeElement)) {
        event.preventDefault();
        firstElement.focus();
        return;
      }

      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    });

    subscribeToMedia(mobileMenuQuery, function (event) {
      if (!event.matches && menuIsOpen) {
        setMenuState(false, false);
      }
    });
  }

  /* =======================================================
     Появление блоков + stagger
     ======================================================= */

  function setupReveals() {
    const revealItems = Array.from(document.querySelectorAll('[data-reveal]'));
    let observer = null;

    document.querySelectorAll('[data-stagger]').forEach(function (group) {
      const children = Array.from(group.children).filter(function (child) {
        return child.hasAttribute('data-reveal');
      });

      children.forEach(function (child, index) {
        child.style.setProperty('--reveal-delay', Math.min(index * 72, 430) + 'ms');
      });
    });

    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) {
            return;
          }

          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      }, {
        threshold: 0.08,
        rootMargin: '0px 0px -6% 0px'
      });
    }

    function applyMotionPreference() {
      if (prefersReducedMotion() || !observer) {
        revealItems.forEach(function (item) {
          item.classList.add('is-visible');
        });

        if (observer) {
          observer.disconnect();
        }

        return;
      }

      revealItems.forEach(function (item) {
        if (!item.classList.contains('is-visible')) {
          observer.observe(item);
        }
      });
    }

    applyMotionPreference();
    subscribeToMedia(reduceMotionQuery, applyMotionPreference);
  }

  /* =======================================================
     Скролл: прогресс, шапка, активная навигация, параллакс
     ======================================================= */

  function setupScrollEffects() {
    const header = document.querySelector('.site-header');
    const progressBar = document.getElementById('scroll-progress-bar');
    const parallaxItems = Array.from(document.querySelectorAll('[data-parallax]'));
    const navLinks = Array.from(document.querySelectorAll('.nav__link'));
    const sections = Array.from(document.querySelectorAll('main > section[id]'));
    let updateQueued = false;

    function updateActiveNavigation(scrollPosition) {
      const marker = scrollPosition + Math.min(window.innerHeight * 0.35, 330);
      let activeSectionId = null;

      sections.forEach(function (section) {
        const sectionTop = section.getBoundingClientRect().top + scrollPosition;

        if (sectionTop <= marker) {
          activeSectionId = section.id;
        }
      });

      navLinks.forEach(function (link) {
        if (activeSectionId && link.getAttribute('href') === '#' + activeSectionId) {
          link.setAttribute('aria-current', 'location');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    }

    function updateScrollEffects() {
      updateQueued = false;
      const scrollPosition = window.scrollY || window.pageYOffset || 0;
      const documentHeight = document.documentElement.scrollHeight;
      const maxScroll = documentHeight - window.innerHeight;
      const progress = maxScroll > 0 ? Math.min(1, Math.max(0, scrollPosition / maxScroll)) : 0;

      if (header) {
        header.classList.toggle('is-scrolled', scrollPosition > 16);
      }

      if (progressBar) {
        progressBar.style.transform = 'scaleX(' + progress.toFixed(5) + ')';
      }

      updateActiveNavigation(scrollPosition);

      if (!prefersReducedMotion()) {
        const parallaxBase = Math.min(scrollPosition, window.innerHeight * 1.25);

        parallaxItems.forEach(function (item) {
          const speed = parseFloat(item.getAttribute('data-parallax')) || 0;
          item.style.transform = 'translate3d(0, ' + (parallaxBase * speed).toFixed(2) + 'px, 0)';
        });
      }
    }

    function queueUpdate() {
      if (updateQueued) {
        return;
      }

      updateQueued = true;
      window.requestAnimationFrame(updateScrollEffects);
    }

    window.addEventListener('scroll', queueUpdate, { passive: true });
    window.addEventListener('resize', queueUpdate);
    window.addEventListener('load', queueUpdate, { once: true });

    subscribeToMedia(reduceMotionQuery, function () {
      if (prefersReducedMotion()) {
        parallaxItems.forEach(function (item) {
          item.style.removeProperty('transform');
        });
      }

      queueUpdate();
    });

    queueUpdate();
  }

  /* =======================================================
     Подсветка карточек курсором
     ======================================================= */

  function setupGlowCards() {
    if (!hasFinePointer()) {
      return;
    }

    document.querySelectorAll('.glow-card').forEach(function (card) {
      let frameId = 0;
      let pointerX = 0;
      let pointerY = 0;

      function paintGlow() {
        frameId = 0;
        const rect = card.getBoundingClientRect();

        if (!rect.width || !rect.height) {
          return;
        }

        card.style.setProperty('--mx', (pointerX - rect.left).toFixed(0) + 'px');
        card.style.setProperty('--my', (pointerY - rect.top).toFixed(0) + 'px');
      }

      card.addEventListener('pointermove', function (event) {
        if (prefersReducedMotion()) {
          return;
        }

        pointerX = event.clientX;
        pointerY = event.clientY;

        if (!frameId) {
          frameId = window.requestAnimationFrame(paintGlow);
        }
      }, { passive: true });

      card.addEventListener('pointerleave', function () {
        if (frameId) {
          window.cancelAnimationFrame(frameId);
          frameId = 0;
        }

        card.style.setProperty('--mx', '50%');
        card.style.setProperty('--my', '50%');
      });
    });

    subscribeToMedia(reduceMotionQuery, function () {
      if (!prefersReducedMotion()) {
        return;
      }

      document.querySelectorAll('.glow-card').forEach(function (card) {
        card.style.setProperty('--mx', '50%');
        card.style.setProperty('--my', '50%');
      });
    });
  }

  /* =======================================================
     3D-tilt карточки браузера
     ======================================================= */

  function setupTilt() {
    const visual = document.querySelector('.hero__visual');
    const stage = visual ? visual.querySelector('[data-tilt]') : null;

    if (!visual || !stage || !hasFinePointer()) {
      return;
    }

    let frameId = 0;
    let clientX = 0;
    let clientY = 0;

    function paintTilt() {
      frameId = 0;
      const rect = stage.getBoundingClientRect();

      if (!rect.width || !rect.height) {
        return;
      }

      const normalizedX = (clientX - rect.left) / rect.width - 0.5;
      const normalizedY = (clientY - rect.top) / rect.height - 0.5;
      const rotateX = (2.5 - normalizedY * 7).toFixed(2);
      const rotateY = (-6 + normalizedX * 11).toFixed(2);
      const glareX = Math.round((normalizedX + 0.5) * 100);
      const glareY = Math.round((normalizedY + 0.5) * 100);

      stage.style.setProperty('--rx', rotateX + 'deg');
      stage.style.setProperty('--ry', rotateY + 'deg');
      stage.style.setProperty('--gx', glareX + '%');
      stage.style.setProperty('--gy', glareY + '%');
    }

    function resetTilt() {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }

      stage.style.removeProperty('--rx');
      stage.style.removeProperty('--ry');
      stage.style.removeProperty('--gx');
      stage.style.removeProperty('--gy');
      visual.classList.remove('is-tilting');
    }

    visual.addEventListener('pointerenter', function () {
      if (!prefersReducedMotion()) {
        visual.classList.add('is-tilting');
      }
    });

    visual.addEventListener('pointermove', function (event) {
      if (event.pointerType === 'touch' || prefersReducedMotion()) {
        return;
      }

      clientX = event.clientX;
      clientY = event.clientY;

      if (!frameId) {
        frameId = window.requestAnimationFrame(paintTilt);
      }
    }, { passive: true });

    visual.addEventListener('pointerleave', resetTilt);
    visual.addEventListener('pointercancel', resetTilt);
    window.addEventListener('blur', resetTilt);

    subscribeToMedia(reduceMotionQuery, function () {
      if (prefersReducedMotion()) {
        resetTilt();
      }
    });
  }

  /* =======================================================
     Магнитные кнопки
     ======================================================= */

  function setupMagneticButtons() {
    if (!hasFinePointer()) {
      return;
    }

    const resetters = [];

    document.querySelectorAll('[data-magnetic]').forEach(function (element) {
      let frameId = 0;
      let targetX = 0;
      let targetY = 0;
      let resetTimer = 0;

      function paintMagnet() {
        frameId = 0;
        element.style.transform = 'translate3d(' + targetX.toFixed(1) + 'px, ' + targetY.toFixed(1) + 'px, 0)';
      }

      function resetMagnetNow() {
        if (frameId) {
          window.cancelAnimationFrame(frameId);
          frameId = 0;
        }

        window.clearTimeout(resetTimer);
        element.classList.remove('is-resetting');
        element.style.removeProperty('transform');
      }

      function resetMagnet() {
        if (frameId) {
          window.cancelAnimationFrame(frameId);
          frameId = 0;
        }

        window.clearTimeout(resetTimer);
        element.classList.add('is-resetting');
        element.style.transform = 'translate3d(0, 0, 0)';

        resetTimer = window.setTimeout(function () {
          element.classList.remove('is-resetting');
          element.style.removeProperty('transform');
        }, 470);
      }

      element.addEventListener('pointermove', function (event) {
        if (event.pointerType === 'touch' || prefersReducedMotion()) {
          return;
        }

        const rect = element.getBoundingClientRect();
        targetX = Math.max(-12, Math.min(12, (event.clientX - rect.left - rect.width / 2) * 0.18));
        targetY = Math.max(-10, Math.min(10, (event.clientY - rect.top - rect.height / 2) * 0.18));

        if (!frameId) {
          frameId = window.requestAnimationFrame(paintMagnet);
        }
      }, { passive: true });

      element.addEventListener('pointerenter', function () {
        window.clearTimeout(resetTimer);
        element.classList.remove('is-resetting');
      });

      element.addEventListener('pointerleave', resetMagnet);
      element.addEventListener('blur', function () {
        window.clearTimeout(resetTimer);
        element.classList.remove('is-resetting');
        element.style.removeProperty('transform');
      });

      resetters.push(resetMagnetNow);
    });

    subscribeToMedia(reduceMotionQuery, function () {
      if (prefersReducedMotion()) {
        resetters.forEach(function (reset) {
          reset();
        });
      }
    });
  }

  /* =======================================================
     Кастомный курсор
     ======================================================= */

  function setupCustomCursor() {
    if (!hasFinePointer()) {
      return;
    }

    const cursor = document.getElementById('cursor');

    if (!cursor) {
      return;
    }

    const dot = cursor.querySelector('.cursor__dot');
    const ring = cursor.querySelector('.cursor__ring');

    if (!dot || !ring) {
      return;
    }

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 2;
    let ringX = targetX;
    let ringY = targetY;
    let frameId = 0;

    function isEnabled() {
      return hasFinePointer() && !prefersReducedMotion();
    }

    function paintCursor() {
      dot.style.setProperty('--x', targetX.toFixed(2) + 'px');
      dot.style.setProperty('--y', targetY.toFixed(2) + 'px');
      ring.style.setProperty('--x', ringX.toFixed(2) + 'px');
      ring.style.setProperty('--y', ringY.toFixed(2) + 'px');
    }

    function renderCursor() {
      frameId = 0;

      if (!isEnabled() || document.hidden) {
        return;
      }

      const deltaX = targetX - ringX;
      const deltaY = targetY - ringY;
      const settled = Math.abs(deltaX) < 0.12 && Math.abs(deltaY) < 0.12;

      if (settled) {
        ringX = targetX;
        ringY = targetY;
      } else {
        ringX += deltaX * 0.16;
        ringY += deltaY * 0.16;
      }

      paintCursor();

      if (!settled) {
        frameId = window.requestAnimationFrame(renderCursor);
      }
    }

    function startCursor() {
      if (frameId || !isEnabled() || document.hidden) {
        return;
      }

      frameId = window.requestAnimationFrame(renderCursor);
    }

    function stopCursor() {
      if (frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
      }
    }

    function showCursor() {
      if (!isEnabled()) {
        return;
      }

      cursor.classList.add('is-visible');
    }

    function hideCursor() {
      stopCursor();
      cursor.classList.remove('is-visible', 'is-hover', 'is-pressed');
    }

    function syncPointerMode() {
      if (isEnabled()) {
        document.body.classList.add('has-custom-cursor');
      } else {
        document.body.classList.remove('has-custom-cursor');
        hideCursor();
      }
    }

    syncPointerMode();

    document.addEventListener('pointermove', function (event) {
      if (event.pointerType === 'touch' || !isEnabled()) {
        return;
      }

      targetX = event.clientX;
      targetY = event.clientY;
      showCursor();
      startCursor();
    }, { passive: true });

    document.addEventListener('pointerdown', function () {
      if (isEnabled()) {
        cursor.classList.add('is-pressed');
      }
    });

    document.addEventListener('pointerup', function () {
      cursor.classList.remove('is-pressed');
    });

    document.documentElement.addEventListener('pointerleave', hideCursor);
    window.addEventListener('blur', hideCursor);

    document.querySelectorAll('a[href], button, [data-cursor-hover]').forEach(function (element) {
      element.addEventListener('pointerenter', function () {
        if (isEnabled()) {
          cursor.classList.add('is-hover');
        }
      });

      element.addEventListener('pointerleave', function () {
        cursor.classList.remove('is-hover');
      });
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        hideCursor();
      }
    });

    subscribeToMedia(reduceMotionQuery, syncPointerMode);
  }

  /* =======================================================
     Печатающаяся строка
     ======================================================= */

  function setupTypewriter() {
    const typewriter = document.getElementById('typewriter');

    if (!typewriter) {
      return;
    }

    const words = (typewriter.getAttribute('data-words') || 'лендинги,портфолио,промо-сайты')
      .split(',')
      .map(function (word) {
        return word.trim();
      })
      .filter(Boolean);

    if (!words.length) {
      return;
    }

    let wordIndex = 0;
    let characterIndex = 0;
    let isDeleting = false;
    let timerId = 0;

    function schedule(delay) {
      window.clearTimeout(timerId);
      timerId = window.setTimeout(typeNext, delay);
    }

    function stopTyping() {
      window.clearTimeout(timerId);
      timerId = 0;
    }

    function typeNext() {
      if (prefersReducedMotion() || document.hidden) {
        timerId = 0;
        return;
      }

      const word = words[wordIndex];

      if (!isDeleting) {
        characterIndex += 1;
        typewriter.textContent = word.slice(0, characterIndex);

        if (characterIndex >= word.length) {
          isDeleting = true;
          schedule(1450);
          return;
        }

        schedule(65 + Math.random() * 45);
      } else {
        characterIndex -= 1;
        typewriter.textContent = word.slice(0, Math.max(characterIndex, 0));

        if (characterIndex <= 0) {
          isDeleting = false;
          wordIndex = (wordIndex + 1) % words.length;
          schedule(340);
          return;
        }

        schedule(34);
      }
    }

    function startTyping() {
      stopTyping();

      if (prefersReducedMotion()) {
        typewriter.textContent = words.join(', ');
        return;
      }

      wordIndex = 0;
      characterIndex = 0;
      isDeleting = false;
      typewriter.textContent = '';
      schedule(520);
    }

    function syncMotionPreference() {
      if (prefersReducedMotion()) {
        stopTyping();
        typewriter.textContent = words.join(', ');
      } else {
        startTyping();
      }
    }

    startTyping();

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        stopTyping();
      } else if (!prefersReducedMotion()) {
        schedule(360);
      }
    });

    subscribeToMedia(reduceMotionQuery, syncMotionPreference);
  }

  /* =======================================================
     Canvas: сеть частиц с глубиной
     ======================================================= */

  function setupParticles() {
    const canvas = document.getElementById('particle-canvas');

    if (!(canvas instanceof HTMLCanvasElement)) {
      return;
    }

    const context = canvas.getContext('2d', { alpha: true });

    if (!context) {
      return;
    }

    let heroVisible = true;
    const palette = {
      violet: '0, 124, 124',
      purple: '0, 158, 158',
      cyan: '0, 190, 190'
    };
    const state = {
      width: 0,
      height: 0,
      dpr: 1,
      nodes: [],
      frameId: 0,
      resizeTimer: 0,
      pointer: {
        x: 0,
        y: 0,
        active: false
      }
    };

    function createNodes() {
      const count = Math.max(26, Math.min(84, Math.round((state.width * state.height) / 19000)));

      state.nodes = Array.from({ length: count }, function () {
        return {
          x: Math.random() * state.width,
          y: Math.random() * state.height,
          z: 0.24 + Math.random() * 0.76,
          vx: (Math.random() - 0.5) * 0.16,
          vy: (Math.random() - 0.5) * 0.14,
          radius: 0.65 + Math.random() * 1.45,
          phase: Math.random() * Math.PI * 2,
          tone: Math.random() > 0.7 ? 'cyan' : (Math.random() > 0.5 ? 'purple' : 'violet'),
          px: 0,
          py: 0
        };
      });
    }

    function draw(now, stillFrame) {
      const width = state.width;
      const height = state.height;
      const nodes = state.nodes;
      const pointer = state.pointer;
      const linkDistance = width < 640 ? 88 : 124;
      const linkDistanceSquared = linkDistance * linkDistance;
      const normalizedPointerX = pointer.active ? pointer.x / width - 0.5 : 0;
      const normalizedPointerY = pointer.active ? pointer.y / height - 0.5 : 0;

      context.clearRect(0, 0, width, height);
      context.lineCap = 'round';

      nodes.forEach(function (node) {
        if (!stillFrame) {
          node.x += node.vx * (0.35 + node.z * 0.75);
          node.y += node.vy * (0.35 + node.z * 0.75);

          if (pointer.active) {
            const dx = node.x - pointer.x;
            const dy = node.y - pointer.y;
            const distanceSquared = dx * dx + dy * dy;
            const reactionRadius = 140;

            if (distanceSquared > 0 && distanceSquared < reactionRadius * reactionRadius) {
              const distance = Math.sqrt(distanceSquared);
              const force = (1 - distance / reactionRadius) * 0.58;
              node.x += (dx / distance) * force;
              node.y += (dy / distance) * force;
            }
          }

          if (node.x < -24) {
            node.x = width + 24;
          } else if (node.x > width + 24) {
            node.x = -24;
          }

          if (node.y < -24) {
            node.y = height + 24;
          } else if (node.y > height + 24) {
            node.y = -24;
          }
        }

        const sway = stillFrame ? 0 : Math.sin(now * 0.00018 + node.phase) * (2.5 + node.z * 4);
        const bob = stillFrame ? 0 : Math.cos(now * 0.00013 + node.phase) * (1.5 + node.z * 2.5);

        node.px = node.x + normalizedPointerX * 34 * node.z + sway;
        node.py = node.y + normalizedPointerY * 24 * node.z + bob;
      });

      for (let i = 0; i < nodes.length; i += 1) {
        const first = nodes[i];

        for (let j = i + 1; j < nodes.length; j += 1) {
          const second = nodes[j];
          const dx = first.px - second.px;
          const dy = first.py - second.py;
          const distanceSquared = dx * dx + dy * dy;

          if (distanceSquared >= linkDistanceSquared) {
            continue;
          }

          const distance = Math.sqrt(distanceSquared);
          const alpha = (1 - distance / linkDistance) * (0.11 + Math.min(first.z, second.z) * 0.15);
          const color = first.tone === 'cyan' || second.tone === 'cyan' ? palette.cyan : palette.violet;

          context.beginPath();
          context.strokeStyle = 'rgba(' + color + ', ' + alpha.toFixed(3) + ')';
          context.lineWidth = 0.6;
          context.moveTo(first.px, first.py);
          context.lineTo(second.px, second.py);
          context.stroke();
        }
      }

      if (pointer.active && !stillFrame) {
        nodes.forEach(function (node) {
          const dx = node.px - pointer.x;
          const dy = node.py - pointer.y;
          const distanceSquared = dx * dx + dy * dy;
          const pointerLinkDistance = 160;

          if (distanceSquared < pointerLinkDistance * pointerLinkDistance) {
            const distance = Math.sqrt(distanceSquared);
            const alpha = (1 - distance / pointerLinkDistance) * 0.2;

            context.beginPath();
            context.strokeStyle = 'rgba(' + palette.cyan + ', ' + alpha.toFixed(3) + ')';
            context.lineWidth = 0.65;
            context.moveTo(node.px, node.py);
            context.lineTo(pointer.x, pointer.y);
            context.stroke();
          }
        });
      }

      nodes.forEach(function (node) {
        const color = palette[node.tone];
        const alpha = 0.22 + node.z * 0.52;
        const radius = node.radius * (0.7 + node.z * 0.8);

        if (node.z > 0.84) {
          context.beginPath();
          context.fillStyle = 'rgba(' + color + ', 0.055)';
          context.arc(node.px, node.py, radius * 5.5, 0, Math.PI * 2);
          context.fill();
        }

        context.beginPath();
        context.fillStyle = 'rgba(' + color + ', ' + alpha.toFixed(3) + ')';
        context.arc(node.px, node.py, radius, 0, Math.PI * 2);
        context.fill();
      });
    }

    function animationFrame(now) {
      state.frameId = 0;

      if (document.hidden || prefersReducedMotion() || !heroVisible) {
        return;
      }

      draw(now, false);
      state.frameId = window.requestAnimationFrame(animationFrame);
    }

    function startAnimation() {
      if (prefersReducedMotion() || state.frameId || document.hidden || !heroVisible) {
        return;
      }

      state.frameId = window.requestAnimationFrame(animationFrame);
    }

    function stopAnimation() {
      if (state.frameId) {
        window.cancelAnimationFrame(state.frameId);
        state.frameId = 0;
      }
    }

    function resizeCanvas() {
      state.width = Math.max(1, window.innerWidth);
      state.height = Math.max(1, window.innerHeight);
      state.dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(state.width * state.dpr);
      canvas.height = Math.round(state.height * state.dpr);
      context.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      createNodes();
      draw(0, true);

      if (!prefersReducedMotion()) {
        startAnimation();
      }
    }

    resizeCanvas();

    const hero = document.getElementById('home');

    if (hero && 'IntersectionObserver' in window) {
      const heroObserver = new IntersectionObserver(function (entries) {
        heroVisible = entries[0].isIntersecting;

        if (heroVisible) {
          startAnimation();
        } else {
          stopAnimation();
        }
      }, { threshold: 0 });

      heroObserver.observe(hero);
    }

    window.addEventListener('pointermove', function (event) {
      if (event.pointerType === 'touch' || prefersReducedMotion()) {
        return;
      }

      state.pointer.x = event.clientX;
      state.pointer.y = event.clientY;
      state.pointer.active = true;
    }, { passive: true });

    document.documentElement.addEventListener('pointerleave', function () {
      state.pointer.active = false;
    });

    window.addEventListener('blur', function () {
      state.pointer.active = false;
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        stopAnimation();
      } else {
        startAnimation();
      }
    });

    subscribeToMedia(reduceMotionQuery, function () {
      if (prefersReducedMotion()) {
        stopAnimation();
        state.pointer.active = false;
        draw(0, true);
      } else {
        startAnimation();
      }
    });

    window.addEventListener('resize', function () {
      window.clearTimeout(state.resizeTimer);
      state.resizeTimer = window.setTimeout(function () {
        stopAnimation();
        resizeCanvas();
      }, 160);
    });
  }

  /* =======================================================
     Бегущая строка: пауза
     ======================================================= */

  function setupMarquee() {
    const marquee = document.querySelector('.marquee');
    const toggle = document.querySelector('.marquee__toggle');

    if (!marquee || !toggle) {
      return;
    }

    const label = toggle.querySelector('.marquee__toggle-label');
    const icon = toggle.querySelector('.marquee__toggle-icon use');

    function setPaused(isPaused) {
      marquee.classList.toggle('is-paused', isPaused);
      toggle.setAttribute('aria-pressed', String(isPaused));

      if (label) {
        label.textContent = isPaused ? 'Продолжить' : 'Пауза';
      }

      if (icon) {
        icon.setAttribute('href', isPaused ? '#i-play' : '#i-pause');
      }
    }

    toggle.addEventListener('click', function () {
      setPaused(!marquee.classList.contains('is-paused'));
    });
  }

  /* =======================================================
     Защита от копирования
     ======================================================= */

  function setupCopyProtection() {
    const blockEvent = function (event) {
      event.preventDefault();
    };

    ['copy', 'cut', 'contextmenu', 'dragstart', 'selectstart'].forEach(function (type) {
      document.addEventListener(type, blockEvent);
    });

    document.addEventListener('keydown', function (event) {
      if (!(event.ctrlKey || event.metaKey)) {
        return;
      }

      const key = event.key.toLowerCase();

      if (key === 'c' || key === 'x' || key === 'a' || key === 'insert') {
        event.preventDefault();
      }
    });
  }

  /* =======================================================
     Инициализация
     ======================================================= */

  onReady(function () {
    setupTelegramLinks();
    setupCurrentYear();
    setupNavigation();
    setupReveals();
    setupScrollEffects();
    setupGlowCards();
    setupTilt();
    setupMagneticButtons();
    setupCustomCursor();
    setupTypewriter();
    setupParticles();
    setupMarquee();
    setupCopyProtection();

    window.__siteReady = true;

    if (window.__siteFallbackTimer) {
      window.clearTimeout(window.__siteFallbackTimer);
    }

    document.documentElement.classList.remove('no-js');
    document.documentElement.classList.add('js');
  });
})();
