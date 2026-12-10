// Image protection
document.addEventListener('contextmenu', (e) => {
  if (e.target.tagName === 'IMG') e.preventDefault();
});

const header = document.querySelector('.header');
const preloader = document.getElementById('site-preloader');
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let smoothScrollRaf = null;
let preloaderDone = false;
let startDecodeSequence = null; // To be populated later
const startBtn = document.getElementById('startBtn');
const preloaderPrompt = preloader?.querySelector('.preloader-prompt');
if (preloaderPrompt && !document.documentElement.classList.contains('is-project-preview')) {
  const prompts = [
    ['Keep smiling', 'ri-emotion-happy-line'],
    ['Stay hydrated', 'ri-drop-line'],
    ['Grab coffee', 'ri-cup-line'],
  ];
  const promptKey = 'portfolio-intro-prompt';
  const promptIcon = preloader.querySelector('.preloader-prompt-icon');

  try {
    const savedIndex = Number(localStorage.getItem(promptKey));
    const index = Number.isInteger(savedIndex) && savedIndex >= 0 && savedIndex < prompts.length ? savedIndex : 0;
    const [prompt, icon] = prompts[index];
    preloaderPrompt.textContent = prompt;
    promptIcon.className = `preloader-prompt-icon ${icon}`;
    localStorage.setItem(promptKey, String((index + 1) % prompts.length));
  } catch {
    // The initial prompt remains available when storage is disabled.
  }
}

const preloaderSignature = preloader?.querySelector('.preloader-watermark');
if (preloaderSignature && !prefersReducedMotion) {
  preloaderSignature.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
    const { left, width } = preloaderSignature.getBoundingClientRect();
    preloaderSignature.style.setProperty('--signature-light', `${(event.clientX - left) / width * 100}%`);
    preloaderSignature.classList.add('is-illuminated');
  });

  preloaderSignature.addEventListener('pointerleave', () => {
    preloaderSignature.classList.remove('is-illuminated');
    preloaderSignature.style.removeProperty('--signature-light');
  });
}

const navBrand = document.querySelector('.nav-brand');
let greetingTransitionTimer = null;
const greetingLetters = [...document.querySelectorAll('.nav-greeting--english > span')];
let greetingScrambleTimers = [];
const greetingScrambleCharacters = '!<>-_\\/[]{}—=+*^?#_';

function playGreetingDecode() {
  if (!greetingLetters.length) return;

  greetingScrambleTimers.forEach(window.clearInterval);
  greetingScrambleTimers = [];

  greetingLetters.forEach((letter, index) => {
    if (!letter.dataset.letter) letter.dataset.letter = letter.textContent;
    let iterations = 0;
    const maxIterations = 8 + (index * 3);
    const timer = window.setInterval(() => {
      if (iterations >= maxIterations) {
        window.clearInterval(timer);
        letter.textContent = letter.dataset.letter;
        letter.classList.remove('is-decoded');
        void letter.offsetWidth;
        letter.classList.add('is-decoded');
        window.setTimeout(() => letter.classList.remove('is-decoded'), 400);
        return;
      }

      letter.textContent = greetingScrambleCharacters[Math.floor(Math.random() * greetingScrambleCharacters.length)];
      iterations++;
    }, 50);
    greetingScrambleTimers.push(timer);
  });
}

if (navBrand) {
  navBrand.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;

    window.clearTimeout(greetingTransitionTimer);
    navBrand.classList.remove('is-greeting-active');
    void navBrand.offsetWidth;
    navBrand.classList.add('is-greeting-active');

    greetingTransitionTimer = window.setTimeout(() => {
      navBrand.classList.remove('is-greeting-active');
      navBrand.classList.add('suppress-hover');
      navBrand.blur();
      window.setTimeout(playGreetingDecode, 300);
      window.setTimeout(() => navBrand.classList.remove('suppress-hover'), 2100);
    }, 1100);
  });

  navBrand.addEventListener('mouseleave', () => window.setTimeout(playGreetingDecode, 300));
}

function finishPreload() {
  if (preloaderDone) return;
  preloaderDone = true;
  document.documentElement.classList.remove('is-loading');

  if (preloader) {
    const rect = startBtn ? startBtn.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0, height: 0 };
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;

    // Massive Music Wipe Transition
    if (typeof spawnNoteBurst === 'function') {
      spawnNoteBurst(x, y, 25);
    }

    preloader.classList.add('is-hidden');
    preloader.inert = true;
    document.getElementById('main')?.focus({ preventScroll: true });
  }

  // Cinematic Timing: Delay entrance animations
  if (window.startDecodeSequence) {
    setTimeout(window.startDecodeSequence, 500);
  }
  window.setTimeout(playGreetingDecode, 1000);
}
window.finishPreload = finishPreload;

if (startBtn) {
  startBtn.addEventListener('click', finishPreload);
} else {
  window.addEventListener('load', finishPreload);
}

window.setTimeout(finishPreload, 6000);

function clearMainHashFromUrl() {
  if (window.location.hash !== '#main' || !history.replaceState) return;
  history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
}
clearMainHashFromUrl();
window.addEventListener('hashchange', clearMainHashFromUrl);

function syncHeaderOffset() {
  if (!header) return;
  document.documentElement.style.setProperty('--header-height', `${header.offsetHeight}px`);
}
syncHeaderOffset();
window.addEventListener('load', syncHeaderOffset);
window.addEventListener('resize', syncHeaderOffset);

function cancelSmoothScroll() {
  if (smoothScrollRaf !== null) cancelAnimationFrame(smoothScrollRaf);
  smoothScrollRaf = null;
}

function smoothScrollToY(targetY, duration = 1000) {
  cancelSmoothScroll();
  wheelTarget = null;
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const finalY = Math.min(Math.max(targetY, 0), maxScroll);

  if (prefersReducedMotion) {
    window.scrollTo({ top: finalY, behavior: 'instant' });
    return;
  }

  const startY = window.scrollY;
  const distance = finalY - startY;
  if (Math.abs(distance) < 1) {
    window.scrollTo({ top: finalY, behavior: 'instant' });
    return;
  }

  const startTime = performance.now();
  const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  const step = (now) => {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = easeInOutCubic(progress);
    window.scrollTo({ top: startY + distance * eased, behavior: 'instant' });
    if (progress < 1) {
      smoothScrollRaf = requestAnimationFrame(step);
    } else {
      smoothScrollRaf = null;
    }
  };

  smoothScrollRaf = requestAnimationFrame(step);
}

let wheelTarget = null;
let wheelPosition = 0;
let wheelTime = 0;

function stepWheelScroll(now) {
  const distance = wheelTarget - wheelPosition;
  const remaining = Math.abs(distance);
  const ease = 1 - Math.exp(-(now - wheelTime) / 145);
  wheelTime = now;
  wheelPosition = remaining < 0.5 ? wheelTarget : wheelPosition + distance * ease;
  window.scrollTo({ top: wheelPosition, behavior: 'instant' });

  smoothScrollRaf = remaining < 0.5 ? null : requestAnimationFrame(stepWheelScroll);
  if (smoothScrollRaf === null) wheelTarget = null;
}

function stopWheelScroll() {
  if (wheelTarget === null) return;
  cancelSmoothScroll();
  wheelTarget = null;
}

if (!prefersReducedMotion) {
  window.addEventListener('wheel', event => {
    const mode = event.deltaMode;
    if (event.defaultPrevented || !event.cancelable || event.ctrlKey || event.shiftKey ||
        Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.deltaY ||
        document.documentElement.classList.contains('is-loading')) return;

    const scrollingElement = document.scrollingElement;
    const maxScroll = scrollingElement.scrollHeight - scrollingElement.clientHeight;
    if (maxScroll <= 0) return;

    for (const element of event.composedPath()) {
      if (element === document.body || element === scrollingElement) break;
      if (element instanceof Element && element.scrollHeight > element.clientHeight &&
          /^(auto|scroll)$/.test(getComputedStyle(element).overflowY)) {
        stopWheelScroll();
        return;
      }
    }

    event.preventDefault();
    const unit = mode === 1 ? 16 : mode === 2 ? window.innerHeight : 1;
    if (wheelTarget === null) {
      cancelSmoothScroll();
      wheelPosition = window.scrollY;
      wheelTime = performance.now();
      wheelTarget = wheelPosition;
      smoothScrollRaf = requestAnimationFrame(stepWheelScroll);
    }
    wheelTarget = Math.min(maxScroll, Math.max(0, wheelTarget + event.deltaY * unit * 0.75));
  }, { passive: false });

  window.addEventListener('keydown', stopWheelScroll);
  window.addEventListener('pointerdown', stopWheelScroll);
}

document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  if (anchor.closest('.projects-index')) return;
  anchor.addEventListener('click', function (e) {
    const href = this.getAttribute('href');
    if (href === '#') return;
    const target = document.querySelector(href);
    if (!target) return;
    e.preventDefault();
    const headerOffset = header?.offsetHeight || 0;
    const targetY = target.getBoundingClientRect().top + window.scrollY - headerOffset;
    if (target.getAttribute('tabindex') === '-1') target.focus({ preventScroll: true });
    smoothScrollToY(targetY);
  });
});

// Footer date/time
const footerDateTime = document.getElementById('footerDateTime');
function updateDateTime() {
  if (!footerDateTime) return;
  const now = new Date();
  const y = now.getFullYear();
  const m = now.toLocaleString('default', { month: 'short' });
  const d = now.getDate().toString().padStart(2, '0');
  const h = now.getHours().toString().padStart(2, '0');
  const min = now.getMinutes().toString().padStart(2, '0');
  footerDateTime.textContent = `${y} | ${m} ${d} | ${h}:${min}`;
}
updateDateTime();
setInterval(updateDateTime, 60000);

// Theme
const themeToggle = document.getElementById('themeToggle');
function setTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('theme', theme);
  const nextThemeLabel = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
  themeToggle?.setAttribute('aria-label', nextThemeLabel);
  themeToggle?.setAttribute('title', nextThemeLabel);
}
setTheme(localStorage.getItem('theme') === 'dark' ? 'dark' : 'light');
themeToggle?.addEventListener('click', () => setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'));

const navDisclosure = document.getElementById('navDisclosure');
const navActions = document.getElementById('navActions');
if (navDisclosure && navActions) {
  function setNavExpanded(expanded) {
    navDisclosure.setAttribute('aria-expanded', String(expanded));
    navDisclosure.setAttribute('aria-label', expanded ? 'Close menu' : 'Open menu');
    if (expanded) {
      navActions.querySelector('a')?.focus();
    } else {
      navDisclosure.focus();
    }
  }

  navDisclosure.hidden = false;
  navDisclosure.addEventListener('click', () => setNavExpanded(navDisclosure.getAttribute('aria-expanded') !== 'true'));
  navDisclosure.parentElement.addEventListener('keydown', event => {
    if (event.key === 'Escape' && navDisclosure.getAttribute('aria-expanded') === 'true' && navDisclosure.offsetWidth) {
      event.preventDefault();
      setNavExpanded(false);
    }
  });
}

// Render the live site at desktop width and scale it to its preview card.
const livePreviews = document.querySelectorAll('[data-live-preview]');
if (livePreviews.length && typeof ResizeObserver !== 'undefined') {
  const previewWidth = 1440;
  const previewHeight = 714;
  const resizePreviews = new ResizeObserver(entries => {
    entries.forEach(({ target, contentRect }) => {
      target.style.setProperty('--preview-scale', contentRect.width / previewWidth);
    });
  });

  livePreviews.forEach(preview => {
    const url = new URL(preview.dataset.livePreview, window.location.href);
    const sameOrigin = url.origin === window.location.origin;
    const frame = document.createElement('iframe');
    frame.className = 'project-live-preview';
    frame.title = preview.querySelector('img').alt;
    frame.width = previewWidth;
    frame.height = previewHeight;
    frame.tabIndex = -1;
    frame.setAttribute('aria-hidden', 'true');

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 8000);
    const frameReady = new Promise((resolve, reject) => {
      const fail = () => reject(new Error('Preview unavailable'));
      controller.signal.addEventListener('abort', fail, { once: true });
      frame.addEventListener('error', fail, { once: true });
      frame.addEventListener('load', () => {
        if (sameOrigin && !frame.contentDocument?.documentElement.classList.contains('is-project-preview')) {
          fail();
          return;
        }
        resolve();
      }, { once: true });
    });
    const siteAvailable = fetch(url, { method: 'HEAD', mode: 'no-cors', signal: controller.signal })
      .then(response => {
        if (!response.ok && response.type !== 'opaque') throw new Error('Preview site unavailable');
      });

    Promise.all([frameReady, siteAvailable])
      .then(() => frame.classList.add('is-loaded'))
      .catch(() => {
        controller.abort();
        frame.remove();
        preview.classList.add('is-unavailable');
        resizePreviews.unobserve(preview);
      })
      .finally(() => window.clearTimeout(timeout));

    frame.src = url.href;
    preview.appendChild(frame);
    resizePreviews.observe(preview);
  });
}

document.querySelectorAll('.project-stack-toggle').forEach(button => {
  button.addEventListener('click', () => {
    const expanded = button.getAttribute('aria-expanded') === 'true';
    button.setAttribute('aria-expanded', String(!expanded));
  });
  button.hidden = false;
});

// Back to top
const backToTop = document.getElementById('backToTop');
window.addEventListener('scroll', () => backToTop?.classList.toggle('visible', window.scrollY > 300));
backToTop?.addEventListener('click', () => smoothScrollToY(0));

// === GSAP Animations & Creative Interactions ===
if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined' && !prefersReducedMotion) {
  gsap.registerPlugin(ScrollTrigger);

  // These will be triggered from finishPreload() when the START button is clicked
  window.startDecodeSequence = () => {
    // 1. Clean, cinematic reveal for hero elements
    gsap.from('.hero-title', { opacity: 0, y: 30, duration: 1.2, ease: 'power3.out', delay: 0.1 });
    gsap.from('.hero-desc', { opacity: 0, y: 20, duration: 1, ease: 'power3.out', delay: 0.3 });
    gsap.from('.btn-primary', { opacity: 0, y: 15, duration: 0.8, ease: 'power3.out', delay: 0.5 });
    gsap.from('.hero-image-wrap', { opacity: 0, scale: 0.9, duration: 1.4, ease: 'expo.out', delay: 0.2 });
  };

  // === Ultra-Premium Minh Pham Style Text Animations ===
  // The greeting decoder is intentionally library-independent and initialized
  // above so it works on touchscreens as well as desktop.
  const greeting = null;
  if (greeting) {
    const originalText = greeting.dataset.original || greeting.textContent.trim();
    greeting.dataset.original = originalText;
    greeting.innerHTML = '';

    greeting.style.display = 'inline-flex';
    greeting.style.overflow = 'hidden';
    greeting.style.lineHeight = '1';

    const chars = [...originalText].map(char => {
      const wrapper = document.createElement('span');
      wrapper.style.display = 'inline-flex';
      wrapper.style.flexDirection = 'column';
      wrapper.style.position = 'relative';
      wrapper.style.height = '1em';
      wrapper.style.minWidth = char.trim() === '' ? '0.5em' : 'auto';

      const mainChar = document.createElement('span');
      mainChar.textContent = char;
      mainChar.style.height = '1em';

      const hoverChar = document.createElement('span');
      hoverChar.textContent = char;
      hoverChar.style.position = 'absolute';
      hoverChar.style.top = '100%';
      hoverChar.style.color = 'var(--accent)';

      wrapper.appendChild(mainChar);
      wrapper.appendChild(hoverChar);
      greeting.appendChild(wrapper);

      return { wrapper, mainChar, hoverChar, char };
    });

    // 1. "Animated into Namastey" - Page Load Decode Sequence (Minh Pham signature)
    const scrambleChars = '!<>-_\\/[]{}—=+*^?#_';
    let scrambleIntervals = [];

    const playGreetingDecode = () => {
      scrambleIntervals.forEach(window.clearInterval);
      scrambleIntervals = [];

      chars.forEach((c, i) => {
        let iterations = 0;
        const maxIterations = 8 + (i * 3);
        const scrambleInterval = window.setInterval(() => {
          if (iterations >= maxIterations) {
            window.clearInterval(scrambleInterval);
            c.mainChar.textContent = c.char;
            c.hoverChar.textContent = c.char;
            gsap.fromTo(c.mainChar, { color: 'var(--accent)', scale: 1.2 }, { color: 'var(--text)', scale: 1, duration: 0.4 });
            return;
          }

          const randomChar = scrambleChars[Math.floor(Math.random() * scrambleChars.length)];
          c.mainChar.textContent = randomChar;
          c.hoverChar.textContent = randomChar;
          iterations++;
        }, 50);
        scrambleIntervals.push(scrambleInterval);
      });
    };

    const oldStart = window.startDecodeSequence;
    window.startDecodeSequence = () => {
      if (oldStart) oldStart();
      gsap.delayedCall(0.5, playGreetingDecode);
    };

    document.addEventListener('namastey:decode', playGreetingDecode);
    navBrand?.addEventListener('mouseleave', () => window.setTimeout(playGreetingDecode, 180));

    // 2. 3D Hover Roll Effect
    greeting.addEventListener('mouseenter', () => {
      chars.forEach((c, i) => {
        gsap.to([c.mainChar, c.hoverChar], {
          y: '-100%',
          duration: 0.4,
          ease: 'power3.inOut',
          delay: i * 0.03
        });
      });
    });

    greeting.addEventListener('mouseleave', () => {
      chars.forEach((c, i) => {
        gsap.to([c.mainChar, c.hoverChar], {
          y: '0%',
          duration: 0.4,
          ease: 'power3.inOut',
          delay: i * 0.03
        });
      });
    });
  }

  const heroWrap = document.querySelector('.hero-image-wrap');
  if (heroWrap) {
    gsap.to(heroWrap, {
      y: -12,
      duration: 3,
      ease: 'sine.inOut',
      yoyo: true,
      repeat: -1,
      delay: 1.4
    });
  }

  // === Ambient Music Particles ===
  const particleContainer = document.createElement('div');
  particleContainer.className = 'ambient-particles';
  document.querySelector('.main-container')?.prepend(particleContainer);

  const notes = ['\u2669', '\u266A', '\u266B', '\u266C', '\u2728'];
  for (let i = 0; i < 12; i++) {
    const p = document.createElement('div');
    p.className = 'ambient-particle';
    p.textContent = notes[Math.floor(Math.random() * notes.length)];
    particleContainer.appendChild(p);

    gsap.set(p, {
      x: () => Math.random() * window.innerWidth,
      y: () => window.innerHeight + Math.random() * 200,
      scale: () => 0.5 + Math.random() * 1.5,
      opacity: () => 0.05 + Math.random() * 0.15,
      rotation: () => Math.random() * 360
    });

    gsap.to(p, {
      y: () => -100,
      x: () => '+=' + (Math.random() * 100 - 50),
      rotation: () => '+=' + (Math.random() * 180),
      duration: () => 15 + Math.random() * 25,
      ease: 'none',
      repeat: -1,
      delay: () => Math.random() * -30
    });
  }

  // === Redundant burst listener removed to unify logic ===

  // === Magnetic Button ===
  const magneticBtn = document.querySelector('.btn-primary');
  if (magneticBtn) {
    magneticBtn.addEventListener('mousemove', (e) => {
      const rect = magneticBtn.getBoundingClientRect();
      const h = rect.width / 2;
      const v = rect.height / 2;
      const x = e.clientX - rect.left - h;
      const y = e.clientY - rect.top - v;

      gsap.to(magneticBtn, {
        x: x * 0.3,
        y: y * 0.3,
        duration: 0.4,
        ease: 'power3.out'
      });

      const icon = magneticBtn.querySelector('i');
      if (icon) {
        gsap.to(icon, { x: x * 0.2, y: y * 0.2, duration: 0.3, ease: 'power3.out' });
      }
    });

    magneticBtn.addEventListener('mouseleave', () => {
      gsap.to(magneticBtn, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1, 0.3)' });
      const icon = magneticBtn.querySelector('i');
      if (icon) gsap.to(icon, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1, 0.3)' });
    });
  }

  // Focus section scroll reveal
  gsap.from('.focus-heading, .focus-hint', {
    scrollTrigger: {
      trigger: '.focus',
      start: 'top 80%',
      toggleActions: 'play none none reverse'
    },
    opacity: 0,
    y: 30,
    duration: 0.6,
    stagger: 0.15,
    ease: 'power3.out'
  });

  gsap.from('.pulse-bars .bar', {
    scrollTrigger: {
      trigger: '.focus-visual',
      start: 'top 85%',
      toggleActions: 'play none none reverse'
    },
    scaleY: 0,
    duration: 0.6,
    stagger: 0.04,
    ease: 'back.out(1.4)'
  });
}


// === Fully Animated Premium Custom Cursor ===
const interactiveSelector = 'a, button, input, .btn-primary, .focus-visual, .theme-toggle, .work-link, .contact-link';

function spawnNoteBurst(x, y, count = 6) {
  const notes = ['\u2669', '\u266A', '\u266B', '\u266C'];
  for (let i = 0; i < count; i += 1) {
    const note = document.createElement('span');
    note.className = 'note-particle';
    note.textContent = notes[Math.floor(Math.random() * notes.length)];
    note.style.left = `${x}px`;
    note.style.top = `${y}px`;
    note.style.setProperty('--x', `${(Math.random() - 0.5) * 140}px`);
    note.style.setProperty('--y', `${-50 - Math.random() * 110}px`);
    note.style.setProperty('--r', `${(Math.random() - 0.5) * 70}deg`);
    document.body.appendChild(note);
    note.addEventListener('animationend', () => note.remove(), { once: true });
  }
}

const heroVisual = document.querySelector('.hero-visual');
const heroFrame = heroVisual?.querySelector('.hero-image-frame');
const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const canAnimateCursor = typeof gsap !== 'undefined' && hasFinePointer && !prefersReducedMotion;

if (canAnimateCursor) {
  const customCursor = document.createElement('div');
  customCursor.className = 'custom-cursor';
  customCursor.setAttribute('aria-hidden', 'true');
  customCursor.innerHTML = '<i class="ri-music-2-fill" aria-hidden="true"></i>';
  document.body.appendChild(customCursor);

  const cursorX = gsap.quickTo(customCursor, "x", { duration: 0.25, ease: "power3" });
  const cursorY = gsap.quickTo(customCursor, "y", { duration: 0.25, ease: "power3" });

  gsap.set(customCursor, { xPercent: -50, yPercent: -50, x: window.innerWidth / 2, y: window.innerHeight / 2 });

  document.body.style.cursor = 'none';
  const style = document.createElement('style');
  style.innerHTML = '* { cursor: none !important; }';
  document.head.appendChild(style);

  let activeHover = false;
  document.addEventListener('pointermove', (e) => {
    cursorX(e.clientX);
    cursorY(e.clientY);
  });

  const setHoverState = (isHover) => {
    if (activeHover === isHover) return;
    activeHover = isHover;
    if (isHover) {
      customCursor.classList.add('hover-active');
      gsap.to(customCursor, { scale: 1.25, rotation: -10, duration: 0.3, ease: 'back.out(1.5)' });
    } else {
      customCursor.classList.remove('hover-active');
      gsap.to(customCursor, { scale: 1, rotation: 0, duration: 0.3, ease: 'power2.out' });
    }
  };

  document.addEventListener('pointerover', (e) => {
    if (e.target.closest(interactiveSelector)) setHoverState(true);
  });

  document.addEventListener('pointerout', (e) => {
    if (activeHover) {
      const next = e.relatedTarget;
      if (!(next instanceof Element) || !next.closest(interactiveSelector)) setHoverState(false);
    }
  });

  document.addEventListener('click', (e) => {
    const x = e.clientX || window.innerWidth / 2;
    const y = e.clientY || window.innerHeight / 2;
    if (e.target.closest('.hero-content, .hero-image-frame')) return;
    if (e.target.closest('.hero-visual, .custom-cursor, ' + interactiveSelector)) {
      spawnNoteBurst(x, y, 12);
      gsap.fromTo(customCursor, { scale: 0.8 }, { scale: 1.25, duration: 0.4, ease: "elastic.out(1, 0.4)" });
    } else {
      spawnNoteBurst(x, y, 6);
    }
  });
} else if (!prefersReducedMotion) {
  document.addEventListener('click', (e) => {
    if (e.target.closest('.hero-content, .hero-image-frame')) return;
    const x = e.clientX || window.innerWidth / 2;
    const y = e.clientY || window.innerHeight / 2;
    spawnNoteBurst(x, y, 6);
  });
}

if (heroFrame) {
  const heart = document.createElement('i');
  heart.className = 'ri-heart-fill hero-image-heart';
  heart.setAttribute('aria-hidden', 'true');
  heroFrame.appendChild(heart);

  if (!prefersReducedMotion) {
    heroFrame.addEventListener('click', (event) => {
      if (event.detail === 1) spawnNoteBurst(event.clientX, event.clientY, 3);
    });
  }

  const heartKeyframes = prefersReducedMotion
    ? [{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }]
    : [
        { opacity: 0, transform: 'scale(0.45)', easing: 'ease-out' },
        { opacity: 1, transform: 'scale(1.18)', offset: 0.26, easing: 'ease-in-out' },
        { opacity: 1, transform: 'scale(1)', offset: 0.45 },
        { opacity: 1, transform: 'scale(1)', offset: 0.68, easing: 'ease-in' },
        { opacity: 0, transform: 'scale(0.9)' }
      ];

  let heartAnimation;
  heroFrame.addEventListener('dblclick', () => {
    heartAnimation?.cancel();
    heartAnimation = heart.animate(heartKeyframes, { duration: 850 });
  });
}

if (heroFrame && canAnimateCursor) {
  const light = document.createElement('div');
  light.className = 'hero-image-light';
  light.setAttribute('aria-hidden', 'true');
  heroFrame.appendChild(light);

  gsap.set(light, { xPercent: -50, yPercent: -50 });
  const moveLightX = gsap.quickTo(light, 'x', { duration: 0.35, ease: 'power2.out' });
  const moveLightY = gsap.quickTo(light, 'y', { duration: 0.35, ease: 'power2.out' });
  const tiltX = gsap.quickTo(heroFrame, 'rotationX', { duration: 0.5, ease: 'power2.out' });
  const tiltY = gsap.quickTo(heroFrame, 'rotationY', { duration: 0.5, ease: 'power2.out' });
  gsap.set(heroFrame, { transformPerspective: 1200 });

  const resetPortrait = () => {
    if (!light.classList.contains('is-visible')) return;
    light.classList.remove('is-visible');
    tiltX(0);
    tiltY(0);
  };

  document.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;

    const rect = heroVisual.getBoundingClientRect();
    const size = heroFrame.offsetWidth;
    if (!size) return;
    const x = event.clientX - (rect.left + rect.width / 2);
    const y = event.clientY - (rect.top + rect.height / 2);
    if (Math.hypot(x, y) > size / 2 + 28) {
      resetPortrait();
      return;
    }

    const lightX = gsap.utils.clamp(0, size, size / 2 + x);
    const lightY = gsap.utils.clamp(0, size, size / 2 + y);
    if (light.classList.contains('is-visible')) {
      moveLightX(lightX);
      moveLightY(lightY);
    } else {
      moveLightX(lightX, lightX);
      moveLightY(lightY, lightY);
      light.classList.add('is-visible');
    }
    tiltX(gsap.utils.clamp(-5, 5, -10 * y / size));
    tiltY(gsap.utils.clamp(-5, 5, 10 * x / size));
  });

  document.documentElement.addEventListener('pointerleave', resetPortrait);
  document.addEventListener('pointercancel', resetPortrait);
  window.addEventListener('blur', resetPortrait);
}
