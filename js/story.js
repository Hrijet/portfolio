const TOTAL = 250;
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const reel = document.querySelector("[data-reel]");
const progress = document.querySelector("[data-progress]");
const loader = document.querySelector("[data-loader]");

function frameSrc(index) {
  const n = String(index).padStart(3, "0");
  return `assets/frames/frame-${n}.jpg`;
}

const cache = new Map();

function loadFrame(index) {
  if (cache.has(index)) return cache.get(index);
  const request = new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = frameSrc(index);
  });
  cache.set(index, request);
  if (cache.size > 24) {
    const first = cache.keys().next().value;
    if (first !== index) cache.delete(first);
  }
  return request;
}

function setFrame(index) {
  const clamped = Math.min(TOTAL, Math.max(1, index));
  if (!reel) return;
  reel.src = frameSrc(clamped);
  for (let offset = -4; offset <= 8; offset += 1) {
    const nearby = clamped + offset;
    if (nearby >= 1 && nearby <= TOTAL) loadFrame(nearby);
  }
}

function scrollProgress() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  if (max <= 0) return 0;
  return Math.min(1, Math.max(0, window.scrollY / max));
}

function onScroll() {
  const amount = scrollProgress();
  if (progress) progress.style.width = `${amount * 100}%`;
  if (reduced) return;
  const index = 1 + Math.round(amount * (TOTAL - 1));
  setFrame(index);
}

function prepareTilt(target) {
  if (!target) return;

  target.addEventListener("pointermove", (event) => {
    const rect = target.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    const rotateY = (x - 0.5) * 9;
    const rotateX = (0.5 - y) * 9;
    const shiftX = (x - 0.5) * 18;
    const shiftY = (y - 0.5) * 18;

    target.style.setProperty("--rx", `${rotateX}deg`);
    target.style.setProperty("--ry", `${rotateY}deg`);
    target.style.setProperty("--mx", `${shiftX}px`);
    target.style.setProperty("--my", `${shiftY}px`);
  });

  target.addEventListener("pointerleave", () => {
    target.style.setProperty("--rx", "0deg");
    target.style.setProperty("--ry", "0deg");
    target.style.setProperty("--mx", "0px");
    target.style.setProperty("--my", "0px");
  });
}

function setupProjectFilters() {
  const chips = document.querySelectorAll("[data-filter]");
  const cards = document.querySelectorAll(".work-card[data-tags]");
  const status = document.querySelector("[data-filter-status]");
  if (!chips.length || !cards.length) return;

  function apply(filter) {
    let visible = 0;

    cards.forEach((card) => {
      const tags = (card.dataset.tags || "").split(/\s+/).filter(Boolean);
      const show = filter === "all" || tags.includes(filter);
      card.hidden = !show;
      if (show) visible += 1;
    });

    chips.forEach((chip) => {
      const active = chip.dataset.filter === filter;
      chip.classList.toggle("is-active", active);
      chip.setAttribute("aria-pressed", String(active));
    });

    if (status) {
      status.textContent =
        filter === "all"
          ? `Showing all ${cards.length} projects`
          : `Showing ${visible} of ${cards.length} projects`;
    }
  }

  chips.forEach((chip) => {
    chip.addEventListener("click", () => apply(chip.dataset.filter));
  });

  apply("all");
}

function setupCursor() {
  const cursor = document.querySelector(".custom-cursor");
  if (!cursor || window.matchMedia("(pointer: coarse)").matches) return;

  const ring = cursor.querySelector(".cursor-ring");
  const dot = cursor.querySelector(".cursor-dot");
  const interactive = document.querySelectorAll(
    "a, button, .tech-object, .project-portal, .premium-name, .filter-chip, .work-card"
  );

  let x = window.innerWidth / 2;
  let y = window.innerHeight / 2;

  function moveCursor(event) {
    x = event.clientX;
    y = event.clientY;
    cursor.style.left = `${x}px`;
    cursor.style.top = `${y}px`;
  }

  window.addEventListener("pointermove", moveCursor, { passive: true });
  window.addEventListener("pointerdown", () => cursor.classList.add("is-active"));
  window.addEventListener("pointerup", () => cursor.classList.remove("is-active"));

  interactive.forEach((element) => {
    element.addEventListener("pointerenter", () => {
      cursor.classList.add("is-visible");
      cursor.classList.add("is-active");
      const label = element.getAttribute("aria-label") || element.textContent.trim();
      if (label && label.length > 0) {
        cursor.classList.add("has-label");
      }
    });

    element.addEventListener("pointerleave", () => {
      cursor.classList.remove("is-active");
      cursor.classList.remove("has-label");
    });
  });

  cursor.classList.add("is-visible");
  cursor.style.left = `${x}px`;
  cursor.style.top = `${y}px`;
}

async function boot() {
  try {
    await loadFrame(1);
    if (reduced) {
      setFrame(TOTAL);
    } else {
      setFrame(1);
    }
  } finally {
    document.body.classList.remove("is-loading");
    if (loader) loader.classList.add("is-gone");
  }

  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);

  const tiltTargets = document.querySelectorAll("[data-tilt]");
  tiltTargets.forEach(prepareTilt);
  setupCursor();
  setupProjectFilters();
}

boot();
