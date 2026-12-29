if (window.location.protocol === "file:") {
  for (const anchor of document.querySelectorAll("a[href]")) {
    const address = new URL(anchor.href);
    if (address.protocol === "file:" && address.pathname.endsWith("/")) {
      address.pathname += "index.html";
      anchor.href = address.href;
    }
  }
}

// Start from a readable picture sequence. Only collapse it once its controls exist.
for (const viewer of document.querySelectorAll("[data-viewer]")) {
  const sequence = viewer.querySelector(".process-steps");
  const panels = Array.from(sequence.children);
  if (panels.length < 2) continue;
  const tabs = document.createElement("div");
  tabs.className = "view-choices";
  tabs.setAttribute("role", "tablist");
  tabs.setAttribute("aria-labelledby", viewer.getAttribute("aria-labelledby"));
  const buttons = panels.map((panel, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.id = "view-choice-" + index;
    button.textContent = panel.dataset.label;
    button.setAttribute("role", "tab");
    panel.id = "view-panel-" + index;
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", button.id);
    button.setAttribute("aria-controls", panel.id);
    tabs.append(button);
    return button;
  });
  const region = viewer.querySelector(".figure-region");
  function show(selected) {
    panels.forEach((panel, index) => {
      const active = index === selected;
      panel.hidden = !active;
      buttons[index].tabIndex = active ? 0 : -1;
      buttons[index].setAttribute("aria-selected", String(active));
    });
    if (region && panels[selected].dataset.region) {
      const [left, top, width, height] = panels[selected].dataset.region.split(" ");
      Object.assign(region.style, {left: left + "%", top: top + "%", width: width + "%", height: height + "%"});
    }
  }
  buttons.forEach((button, index) => {
    button.addEventListener("click", () => show(index));
    button.addEventListener("keydown", event => {
      let next = index;
      switch (event.key) {
        case "ArrowLeft": next = (index + buttons.length - 1) % buttons.length; break;
        case "ArrowRight": next = (index + 1) % buttons.length; break;
        case "Home": next = 0; break;
        case "End": next = buttons.length - 1; break;
        default: return;
      }
      event.preventDefault();
      show(next);
      buttons[next].focus();
    });
  });
  sequence.setAttribute("role", "presentation");
  viewer.querySelector(".process-art").before(tabs);
  viewer.classList.add("has-choices");
  show(0);
}

const dialog = document.querySelector("#image-dialog");
if (typeof dialog.showModal === "function") {
  const photo = dialog.querySelector("#large-image");
  const caption = dialog.querySelector("#image-caption");
  const close = dialog.querySelector(".close-dialog");
  const scale = dialog.querySelector(".image-scale");
  const stage = dialog.querySelector("#image-stage");
  let opener;
  function updateScaleControl() {
    if (!dialog.open || !photo.naturalWidth) return;
    dialog.style.setProperty("--image-width", Math.max(290, photo.naturalWidth + 16) + "px");
    scale.hidden = !stage.hasAttribute("data-actual") && photo.clientWidth >= photo.naturalWidth;
  }
  photo.addEventListener("load", updateScaleControl);
  window.addEventListener("resize", updateScaleControl);
  scale.addEventListener("click", () => {
    const actual = stage.toggleAttribute("data-actual");
    stage.tabIndex = actual ? 0 : -1;
    scale.textContent = actual ? "Fit image" : "View actual size";
    stage.scrollTo(0, 0);
    if (actual) stage.focus({preventScroll: true});
    else updateScaleControl();
  });
  for (const link of document.querySelectorAll(".enlarge")) {
    link.addEventListener("click", event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      stage.removeAttribute("data-actual");
      stage.tabIndex = -1;
      stage.scrollTo(0, 0);
      scale.textContent = "View actual size";
      scale.hidden = true;
      dialog.style.removeProperty("--image-width");
      photo.src = link.href;
      photo.alt = link.querySelector("img").alt;
      caption.textContent = link.dataset.caption || photo.alt;
      // A picture can name a related page, such as the project a sketch belongs to.
      if (link.dataset.more) {
        const more = document.createElement("a");
        const arrow = document.createElement("span");
        more.href = link.dataset.more;
        more.textContent = link.dataset.moreLabel + " ";
        arrow.setAttribute("aria-hidden", "true");
        arrow.textContent = "→";
        more.append(arrow);
        caption.append(" ", more);
      }
      dialog.showModal();
      updateScaleControl();
      close.focus();
    });
  }
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    // A previous close event can arrive after the next image has opened.
    if (dialog.open) return;
    photo.removeAttribute("src");
    // The reader may already have moved to the next image before this event runs.
    if (document.activeElement === document.body || dialog.contains(document.activeElement)) {
      opener?.focus({preventScroll: true});
    }
  });
}

// Short silent loops: card pictures and project openers. Each plays only while it is in view. Readers who ask for
// reduced motion get stills. The page carries motion-on when motion was not refused, which also sets the strip of
// logos on the homepage moving.
const moving = matchMedia("(prefers-reduced-motion: no-preference)").matches;
document.documentElement.classList.toggle("motion-on", moving);
const films = Array.from(document.querySelectorAll("video[data-auto]"));
if (films.length && moving && "IntersectionObserver" in window) {
  const watcher = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) entry.target.play().catch(() => {});
      else entry.target.pause();
    }
  }, {threshold: 0.2});
  films.forEach(film => watcher.observe(film));
}

// The strip of logos moves only while it is on screen, so its first names are still there when the reader arrives.
// For a keyboard reader it waits at its start, and the logo in focus is brought into view within it.
const logoRun = document.querySelector(".logo-run");
if (logoRun) {
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(entries => {
      for (const entry of entries) logoRun.classList.toggle("in-view", entry.isIntersecting);
    }, {threshold: 0.6}).observe(logoRun);
  } else {
    logoRun.classList.add("in-view");
  }
  logoRun.addEventListener("focusin", event => {
    requestAnimationFrame(() => event.target.scrollIntoView({block: "nearest", inline: "nearest"}));
  });
}

// On a phone the quotations sit in one row that slides sideways. Dots say which one is in view. While the row is on
// screen it moves on by itself every few seconds, until the reader touches it. It stays still for readers who ask
// for reduced motion.
const quoteRow = document.querySelector(".notes ol");

// The quotations differ in length, and each speaker sits right under the words. Where the cards sit side by side, a
// shorter quotation is set a little larger, up to a quarter, when that brings it level with the tallest one. If it
// cannot, it keeps the common size and the spare room stays at the foot of its card.
const sayings = Array.from(document.querySelectorAll(".notes .quote"));
if (sayings.length > 1) {
  const words = sayings.map(saying => saying.querySelector(".note-text"));
  const height = saying => Array.from(saying.children).reduce((sum, part) => sum + part.offsetHeight, 0);
  function even() {
    words.forEach(text => text.style.removeProperty("font-size"));
    if (Math.abs(sayings[0].getBoundingClientRect().top - sayings[1].getBoundingClientRect().top) > 2) return;
    const tallest = Math.max(...sayings.map(height));
    sayings.forEach((saying, index) => {
      if (tallest - height(saying) < 5) return;
      const base = parseFloat(getComputedStyle(words[index]).fontSize);
      let low = base;
      let high = base * 1.25;
      for (let turn = 0; turn < 9; turn++) {
        const size = (low + high) / 2;
        words[index].style.fontSize = size + "px";
        if (height(saying) <= tallest) low = size;
        else high = size;
      }
      // A little under the last size that fitted, so that rounding cannot add a line.
      words[index].style.fontSize = Math.floor((low - 0.1) * 10) / 10 + "px";
      if (height(saying) > tallest || tallest - height(saying) > 5) words[index].style.removeProperty("font-size");
    });
  }
  let waiting;
  window.addEventListener("resize", () => {
    clearTimeout(waiting);
    waiting = setTimeout(even, 150);
  });
  window.addEventListener("load", even);
  if (document.fonts) {
    document.fonts.ready.then(even);
    document.fonts.addEventListener("loadingdone", even);
  }
  even();
}

if (quoteRow && quoteRow.children.length > 1) {
  const cards = Array.from(quoteRow.children);
  const dots = document.createElement("div");
  dots.className = "note-dots";
  dots.setAttribute("aria-hidden", "true");
  cards.forEach(() => dots.append(document.createElement("span")));
  quoteRow.before(dots);
  const place = card => card.offsetLeft - cards[0].offsetLeft;
  const slides = () => quoteRow.scrollWidth - quoteRow.clientWidth > 8;
  let current = 0;
  function mark() {
    current = 0;
    cards.forEach((card, index) => {
      if (Math.abs(place(card) - quoteRow.scrollLeft) < Math.abs(place(cards[current]) - quoteRow.scrollLeft)) current = index;
    });
    Array.from(dots.children).forEach((dot, index) => dot.classList.toggle("on", index === current));
  }
  quoteRow.addEventListener("scroll", () => requestAnimationFrame(mark), {passive: true});
  mark();
  let touched = false;
  let inView = false;
  let timer;
  function plan() {
    clearTimeout(timer);
    if (moving && inView && !touched) timer = setTimeout(step, 6000);
  }
  function step() {
    if (!document.hidden && slides()) {
      quoteRow.scrollTo({left: place(cards[(current + 1) % cards.length]), behavior: "smooth"});
    }
    plan();
  }
  for (const type of ["pointerdown", "touchstart", "wheel", "keydown", "focusin"]) {
    quoteRow.addEventListener(type, () => {
      touched = true;
      plan();
    }, {passive: true});
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(entries => {
      inView = entries[entries.length - 1].isIntersecting;
      plan();
    }, {threshold: 0.6}).observe(quoteRow);
  }
}

// Motion while scrolling, kept quiet. Blocks below the first screen fade in and rise 10 px as the reader reaches them,
// once, and blocks that arrive together follow one another. Nothing is hidden unless this code is running, and it does
// not run for readers who ask for reduced motion. A block that is already on screen, or in a closed fold or an
// unselected tab, is left alone.
if ("IntersectionObserver" in window && matchMedia("(prefers-reduced-motion: no-preference)").matches) {
  const wide = matchMedia("(min-width: 621px)").matches;
  const blocks = document.querySelectorAll([
    ".hero .about-lead ~ .about-lead", ".collabs h2", ".logo-run", wide ? ".notes li" : ".notes ol", ".work-heading",
    ".chapter-opening", ".entry", ".earlier h4", ".earlier li", ".off-clock-head", wide ? ".off-clock li" : ".off-clock ul",
    ".project-facts", ".stats > div", ".journal-copy", ".plates > *", ".process > h2", ".figure-overview",
    ".process-steps > li", ".decision-figure > h2", ".decision-steps > li", ".decision-tiles > li", ".board-note",
    ".decision-table", ".case-navigation", ".theme > h2", ".sketch"
  ].join(","));
  const arrivals = new IntersectionObserver(entries => {
    const arriving = entries.filter(entry => entry.isIntersecting).map(entry => entry.target);
    const where = new Map(arriving.map(block => [block, block.getBoundingClientRect()]));
    arriving.sort((a, b) => where.get(a).top - where.get(b).top || where.get(a).left - where.get(b).left);
    arriving.forEach((block, index) => {
      const delay = Math.min(index, 5) * 0.07;
      arrivals.unobserve(block);
      block.style.setProperty("--d", delay + "s");
      block.classList.add("arrive-go");
      block.classList.remove("arrive-wait");
      setTimeout(() => {
        block.classList.remove("arrive-go");
        block.style.removeProperty("--d");
      }, (delay + 0.8) * 1000);
    });
  }, {rootMargin: "0px 0px -6% 0px"});
  for (const block of blocks) {
    if (block.getBoundingClientRect().top > window.innerHeight && !block.closest("details:not([open]), [hidden]")) {
      block.classList.add("arrive-wait");
      arrivals.observe(block);
    }
  }
}
