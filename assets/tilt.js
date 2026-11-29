(() => {
  const model = document.querySelector(".tilt-model");
  if (!model) return;

  const board = model.querySelector(".tilt-board");
  const status = model.querySelector(".tilt-announcement");
  const sideValue = model.querySelector('[data-angle="side"]');
  const depthValue = model.querySelector('[data-angle="depth"]');
  const directions = {
    left: ["side", -3], right: ["side", 3],
    forward: ["depth", -3], back: ["depth", 3],
  };
  const angles = {side: 90, depth: 90};
  let timer;
  let heldButton;
  let repeated = false;

  function render() {
    sideValue.textContent = angles.side + "°";
    depthValue.textContent = angles.depth + "°";
    board.style.setProperty("--board-roll", (angles.side - 90) * .45 + "deg");
    board.style.setProperty("--board-pitch", 25 + (90 - angles.depth) * .38 + "deg");
  }

  function announce() {
    status.textContent = "Left / right servo " + angles.side + " degrees. Forward / back servo " + angles.depth + " degrees.";
  }

  function move(button) {
    const [axis, step] = directions[button.dataset.tilt];
    angles[axis] = Math.max(0, Math.min(180, angles[axis] + step));
    render();
  }

  function stopHold() {
    window.clearInterval(timer);
    if (heldButton) {
      heldButton.removeAttribute("data-held");
      heldButton = null;
      if (repeated) announce();
    }
  }

  function startHold(button) {
    stopHold();
    heldButton = button;
    repeated = false;
    button.setAttribute("data-held", "");
    timer = window.setInterval(() => {
      repeated = true;
      move(button);
    }, 100);
  }

  for (const button of model.querySelectorAll(".tilt-pad button")) {
    button.addEventListener("pointerdown", event => {
      if (event.isPrimary && event.button === 0) startHold(button);
    });
    button.addEventListener("pointerleave", stopHold);
    button.addEventListener("pointercancel", stopHold);
    button.addEventListener("blur", stopHold);
    button.addEventListener("keydown", event => {
      if (event.key !== " " && event.key !== "Enter") return;
      event.preventDefault();
      if (!event.repeat) startHold(button);
    });
    button.addEventListener("keyup", event => {
      if (event.key !== " " && event.key !== "Enter") return;
      event.preventDefault();
      if (heldButton === button && !repeated) move(button);
      stopHold();
      announce();
      repeated = false;
    });
    button.addEventListener("click", event => {
      if (!repeated || event.detail === 0) move(button);
      repeated = false;
      announce();
    });
  }
  model.querySelector('[data-tilt="reset"]').addEventListener("click", () => {
    stopHold();
    angles.side = 90;
    angles.depth = 90;
    render();
    announce();
  });
  window.addEventListener("pointerup", stopHold);
  window.addEventListener("blur", stopHold);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopHold();
  });
  model.hidden = false;
})();
