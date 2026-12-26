// Stops and starts every moving picture on the Sketchbook. Readers who ask for reduced motion begin with stills.
const button = document.querySelector(".motion-switch");
const sources = document.querySelectorAll(".sketches source.motion");
if (button && sources.length) {
  let moving = matchMedia("(prefers-reduced-motion: no-preference)").matches;
  function apply() {
    for (const source of sources) source.media = moving ? "all" : "not all";
    button.textContent = moving ? "Pause motion" : "Play motion";
  }
  button.addEventListener("click", () => {
    moving = !moving;
    apply();
  });
  apply();
  button.hidden = false;
}
