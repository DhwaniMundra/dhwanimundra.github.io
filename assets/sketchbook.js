const table = document.querySelector(".worktable");
const shuffle = document.querySelector(".shuffle");

if (table.children.length > 1) {
  shuffle.hidden = false;
  const status = document.querySelector(".shuffle-status");
  shuffle.addEventListener("click", () => {
    const cards = Array.from(table.children);
    // Swap the first card as well so there is always a new piece at the top.
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * i);
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    table.append(...cards);
    status.textContent = "The first card is now “" + cards[0].querySelector("h2").textContent + "”.";
  });
}
