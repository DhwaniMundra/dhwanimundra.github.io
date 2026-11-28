if (window.location.protocol === "file:") {
  for (const anchor of document.querySelectorAll("a[href]")) {
    const address = new URL(anchor.href);
    if (address.protocol === "file:" && address.pathname.endsWith("/")) {
      address.pathname += "index.html";
      anchor.href = address.href;
    }
  }
}
const dialog = document.querySelector("#image-dialog");
if (typeof dialog.showModal === "function") {
  const photo = dialog.querySelector("#large-image");
  const caption = dialog.querySelector("#image-caption");
  const close = dialog.querySelector(".close-dialog");
  let opener;
  for (const link of document.querySelectorAll(".enlarge")) {
    link.addEventListener("click", event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      photo.src = link.href;
      photo.alt = link.querySelector("img").alt;
      caption.textContent = link.dataset.caption || photo.alt;
      dialog.showModal();
      close.focus();
    });
  }
  dialog.addEventListener("keydown", event => {
    if (event.key === "Tab") {
      event.preventDefault();
      close.focus();
    }
  });
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    photo.removeAttribute("src");
    opener?.focus({preventScroll: true});
  });
}
