// Stack Visualizer - Simple Vanilla JS Prototype

const MAX_SIZE = 8;

let mainStack = [];
let operationCount = 0;
let isAnimating = false;

// DOM Elements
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

// Pause helper for step-by-step animations
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Slider 1 (slowest: 1050ms) to 10 (fastest: 150ms)
function getDelay() {
  const speed = Number(speedSlider.value);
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
}

// Render the Main Stack as plate divs
function renderStack(highlightTopClass = "") {
  mainStackEl.innerHTML = "";
  mainStackEl.classList.toggle("empty", mainStack.length === 0);

  mainStack.forEach((value, index) => {
    const plate = document.createElement("div");
    plate.className = "plate";
    plate.textContent = `${value}`;

    const isTop = index === mainStack.length - 1;
    if (isTop) {
      plate.classList.add("top-plate");
      if (highlightTopClass) {
        plate.classList.add(highlightTopClass);
      }
    }

    mainStackEl.appendChild(plate);
  });

  updateStats();
}

// Button #3: Push a new plate using its current stack index (0, 1, 2, ...)
function handlePush() {
  if (isAnimating) return;

  if (mainStack.length >= MAX_SIZE) {
    setStatus(`Stack Overflow! Maximum capacity is ${MAX_SIZE} plates.`, "error");
    return;
  }

  const indexValue = mainStack.length;
  mainStack.push(indexValue);
  operationCount++;
  renderStack();
  setStatus(`push(${indexValue}): Added plate ${indexValue} to the top of the stack.`, "success");
  addLog(`stack.push(${indexValue})`);
}

// Helper to animate popping the top plate once
async function popTopAnimated(highlightClass) {
  const topPlateEl = mainStackEl.lastElementChild;
  const removedValue = mainStack[mainStack.length - 1];

  if (topPlateEl) {
    topPlateEl.classList.add(highlightClass);
    await sleep(getDelay() * 0.65);
    topPlateEl.classList.add("popping");
    await sleep(200);
  }

  mainStack.pop();
  operationCount++;
  renderStack();
  return removedValue;
}

// Button #1: Pop the top plate from the stack
async function handlePop() {
  if (isAnimating) return;

  if (mainStack.length === 0) {
    setStatus("Stack Underflow! The stack is already empty.", "error");
    return;
  }

  setControlsDisabled(true);

  const removedValue = await popTopAnimated("highlight-target");
  setStatus(`pop(): Removed top plate ${removedValue}.`);
  addLog(`stack.pop() -> ${removedValue}`);

  setControlsDisabled(false);
}

// Button #2: Remove a specific plate by calling pop() until it is removed
async function handleRemoveSpecific() {
  if (isAnimating) return;

  const raw = removeInput.value.trim();
  if (raw === "") {
    setStatus("Enter a plate index to remove.", "error");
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
    setStatus(`Plate ${target} is not in the stack (valid indices: 0 to ${mainStack.length - 1}).`, "error");
    return;
  }

  setControlsDisabled(true);
  removeInput.value = "";

  let popsUsed = 0;
  setStatus(`Removing plate ${target} by popping from the top...`);

  while (mainStack.length > 0) {
    const topValue = mainStack[mainStack.length - 1];
    const isTarget = topValue === target;

    if (isTarget) {
      setStatus(`Reached plate ${target}! Calling pop() to remove it.`);
    } else {
      setStatus(`Plate ${topValue} is above ${target}. Calling pop()...`);
    }

    const popped = await popTopAnimated(isTarget ? "highlight-target" : "highlight-pop");
    popsUsed++;
    addLog(`stack.pop() -> ${popped}${isTarget ? " (target removed)" : ""}`);

    if (isTarget) {
      break;
    }

    await sleep(getDelay() * 0.35);
  }

  setStatus(`Removed plate ${target} using ${popsUsed} pop() call${popsUsed === 1 ? "" : "s"}.`, "success");
  setControlsDisabled(false);
}

// Reset to an empty stack
function resetDemo() {
  if (isAnimating) return;

  mainStack = [];
  operationCount = 0;
  logListEl.innerHTML = "";
  renderStack();
  setStatus("Stack is empty. Click Push Plate to add plates.");
  addLog("Reset stack (empty)");
}

// Event Listeners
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

// Initialize
updateSpeedLabel();
resetDemo();
