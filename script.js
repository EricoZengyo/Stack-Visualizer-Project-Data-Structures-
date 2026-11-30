const MAX_SIZE = 8;

let mainStack = [];
let operationCount = 0;
let isAnimating = false;

const mainStackEl = document.getElementById("main-stack");
const statusBarEl = document.getElementById("status-bar");
const logListEl = document.getElementById("log-list");
const removeInput = document.getElementById("remove-input");
const speedSlider = document.getElementById("speed-slider");
const speedLabel = document.getElementById("speed-label");
const pushBtn = document.getElementById("push-btn");
const popBtn = document.getElementById("pop-btn");
const removeBtn = document.getElementById("remove-btn");
const resetBtn = document.getElementById("reset-btn");
const clearLogBtn = document.getElementById("clear-log-btn");
const statSizeEl = document.getElementById("stat-size");
const statTopEl = document.getElementById("stat-top");
const statOpsEl = document.getElementById("stat-ops");

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getDelay() {
  const speed = Number(speedSlider.value);
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return 0;
  return 1150 - speed * 100;
}

function updateSpeedLabel() {
  speedLabel.textContent = `${speedSlider.value}/10`;
}

function setControlsDisabled(disabled) {
  isAnimating = disabled;
  pushBtn.disabled = disabled;
  popBtn.disabled = disabled;
  removeBtn.disabled = disabled;
  resetBtn.disabled = disabled;
  removeInput.disabled = disabled;
}

function setStatus(message, type = "") {
  statusBarEl.textContent = message;
  statusBarEl.className = "status-bar" + (type ? ` ${type}` : "");
}

function addLog(message) {
  const item = document.createElement("li");
  item.textContent = message;
  logListEl.prepend(item);
}

function updateStats() {
  statSizeEl.textContent = mainStack.length;
  statTopEl.textContent = mainStack.length > 0 ? mainStack[mainStack.length - 1] : "None";
  statOpsEl.textContent = operationCount;

  const size = mainStack.length;
  if (size === 0) {
    removeInput.placeholder = "Empty";
    removeInput.removeAttribute("max");
  } else {
    removeInput.placeholder = size === 1 ? "1" : `1–${size}`;
    removeInput.max = String(size);
  }
}

// Keep existing elements so only the plate being added or removed moves.
function renderStack() {
  while (mainStackEl.children.length > mainStack.length) {
    mainStackEl.lastElementChild.remove();
  }
  mainStackEl.classList.toggle("empty", mainStack.length === 0);

  mainStack.forEach((value, index) => {
    let plate = mainStackEl.children[index];
    if (!plate) {
      plate = document.createElement("div");
      plate.className = "plate";
      plate.setAttribute("role", "listitem");

      const number = document.createElement("span");
      number.className = "plate-number";
      number.textContent = value;
      plate.appendChild(number);

      const marker = document.createElement("span");
      marker.className = "top-marker";
      marker.textContent = "TOP";
      marker.setAttribute("aria-hidden", "true");
      plate.appendChild(marker);
      mainStackEl.appendChild(plate);
    }

    const isTop = index === mainStack.length - 1;
    plate.classList.toggle("top-plate", isTop);
    plate.style.zIndex = index;
    plate.setAttribute("aria-label", `Plate ${value}${isTop ? ", top of stack" : ""}`);
  });

  updateStats();
}

async function animatePlate(plate, className, duration) {
  plate.style.setProperty("--animation-duration", `${duration}ms`);
  plate.classList.add(className);
  try {
    // Wait for the actual CSS animation, including reduced-motion overrides.
    await Promise.all(plate.getAnimations().map((animation) => animation.finished));
  } finally {
    plate.classList.remove(className);
  }
}

async function handlePush() {
  if (isAnimating) return;

  if (mainStack.length >= MAX_SIZE) {
    setStatus(`Stack overflow. This demo has a capacity of ${MAX_SIZE} plates. Pop a plate to make room.`, "error");
    return;
  }

  setControlsDisabled(true);
  try {
    const plateNumber = mainStack.length + 1;
    mainStack.push(plateNumber);
    operationCount++;
    renderStack();
    setStatus(`push(${plateNumber}): Added plate ${plateNumber} to the top.`, "success");
    addLog(`stack.push(${plateNumber})`);
    await animatePlate(mainStackEl.lastElementChild, "entering", getDelay());
  } finally {
    setControlsDisabled(false);
  }
}

async function popTopAnimated(highlightClass) {
  const topPlateEl = mainStackEl.lastElementChild;
  const removedValue = mainStack[mainStack.length - 1];
  const duration = getDelay();

  topPlateEl.classList.add(highlightClass);
  try {
    await sleep(duration * 0.4);
    await animatePlate(topPlateEl, "popping", duration * 0.6);
    mainStack.pop();
    operationCount++;
    renderStack();
    return removedValue;
  } finally {
    topPlateEl.classList.remove(highlightClass);
  }
}

async function handlePop() {
  if (isAnimating) return;

  if (mainStack.length === 0) {
    setStatus("Stack Underflow! The stack is already empty.", "error");
    return;
  }

  setControlsDisabled(true);

  try {
    const removedValue = await popTopAnimated("highlight-target");
    setStatus(`pop(): Removed top plate ${removedValue}.`);
    addLog(`stack.pop() -> ${removedValue}`);
  } finally {
    setControlsDisabled(false);
  }
}

async function handleRemoveSpecific() {
  if (isAnimating) return;

  const raw = removeInput.value.trim();
  if (raw === "") {
    setStatus("Enter the plate number to pop through.", "error");
    return;
  }

  const target = Number(raw);
  if (Number.isNaN(target) || !Number.isInteger(target)) {
    setStatus("Please enter a valid whole number.", "error");
    return;
  }

  if (mainStack.length === 0) {
    setStatus("The stack is empty.", "error");
    return;
  }

  if (!mainStack.includes(target)) {
    setStatus(`Plate ${target} is not in the stack (available plate numbers: 1 to ${mainStack.length}).`, "error");
    return;
  }

  setControlsDisabled(true);
  removeInput.value = "";

  try {
    let popsUsed = 0;
    const removedPlates = [];

    while (mainStack.length > 0) {
      const topValue = mainStack[mainStack.length - 1];
      const isTarget = topValue === target;

      if (isTarget) {
        setStatus(`Reached plate ${target}. Popping the selected plate now.`);
      } else {
        setStatus(`Plate ${topValue} is above ${target}. Popping ${topValue} first.`);
      }

      const popped = await popTopAnimated(isTarget ? "highlight-target" : "highlight-pop");
      removedPlates.push(popped);
      popsUsed++;
      addLog(`stack.pop() -> ${popped}${isTarget ? " (selected plate)" : ""}`);

      if (isTarget) break;
      await sleep(getDelay() * 0.35);
    }

    setStatus(`Popped ${removedPlates.join(", ")} using ${popsUsed} pop() call${popsUsed === 1 ? "" : "s"}.`, "success");
  } finally {
    setControlsDisabled(false);
  }
}

function resetDemo() {
  if (isAnimating) return;

  mainStack = [];
  operationCount = 0;
  logListEl.innerHTML = "";
  renderStack();
  setStatus("Stack is empty. Push a plate to begin.");
  addLog("Reset stack (empty)");
}

pushBtn.addEventListener("click", handlePush);
popBtn.addEventListener("click", handlePop);
removeBtn.addEventListener("click", handleRemoveSpecific);
resetBtn.addEventListener("click", resetDemo);
speedSlider.addEventListener("input", updateSpeedLabel);
clearLogBtn.addEventListener("click", () => {
  logListEl.innerHTML = "";
});

removeInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") handleRemoveSpecific();
});

updateSpeedLabel();
resetDemo();
