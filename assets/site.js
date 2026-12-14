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
