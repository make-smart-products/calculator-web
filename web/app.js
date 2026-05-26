const screen = document.getElementById("screen");
const result = document.getElementById("result");
const statusLine = document.getElementById("status-line");
const keypad = document.querySelector(".keypad");
const themeToggle = document.getElementById("theme-toggle");
const angleToggle = document.getElementById("angle-toggle");
const copyResultButton = document.getElementById("copy-result");
const historyList = document.getElementById("history-list");
const clearHistoryButton = document.getElementById("clear-history");
const historyStorageKey = "calc_history_v1";
const angleStorageKey = "calc_angle_mode";
const binaryOps = new Set(["+", "-", "*", "/", "pow", "%"]);
const unaryOps = new Set([
  "square",
  "sqrt",
  "cube",
  "cbrt",
  "sin",
  "cos",
  "tan",
  "ln",
  "log",
  "exp",
  "inverse",
]);
const trigOps = new Set(["sin", "cos", "tan"]);
const constants = {
  pi: Math.PI,
  e: Math.E,
};
const operationLabels = {
  "+": "+",
  "-": "−",
  "*": "×",
  "/": "÷",
  "%": "mod",
  pow: "^",
  square: "x²",
  sqrt: "√",
  cube: "x³",
  cbrt: "∛",
  sin: "sin",
  cos: "cos",
  tan: "tan",
  ln: "ln",
  log: "log",
  exp: "exp",
  inverse: "1/",
};

let lastResultValue = null;
let historyItems = [];
let displayValue = "0";
let firstOperand = null;
let pendingOp = null;
let replaceDisplay = false;
let angleMode = "deg";

function updateScreen() {
  screen.textContent = displayValue;
}

function formatOperation(left, op, right, resultValue) {
  const label = operationLabels[op] || op;
  switch (op) {
    case "square":
      return `${left}² = ${resultValue}`;
    case "sqrt":
      return `√${left} = ${resultValue}`;
    case "cube":
      return `${left}³ = ${resultValue}`;
    case "cbrt":
      return `∛${left} = ${resultValue}`;
    case "inverse":
      return `1/${left} = ${resultValue}`;
    case "sin":
    case "cos":
    case "tan": {
      const suffix = angleMode === "deg" ? "°" : " рад";
      return `${label}(${left}${suffix}) = ${resultValue}`;
    }
    case "ln":
    case "log":
    case "exp":
      return `${label}(${left}) = ${resultValue}`;
    case "pow":
      return `${left} ^ ${right} = ${resultValue}`;
    case "%":
      return `${left} mod ${right} = ${resultValue}`;
    default:
      return `${left} ${label} ${right} = ${resultValue}`;
  }
}

function parseDisplay() {
  return Number(displayValue);
}

function formatNumber(value) {
  if (!Number.isFinite(value)) {
    return "Ошибка";
  }
  if (Object.is(value, -0)) {
    return "0";
  }
  if (Number.isInteger(value) && Math.abs(value) < 1e15) {
    return String(value);
  }
  return Number.parseFloat(value.toPrecision(12)).toString();
}

function setDisplayFromNumber(value) {
  displayValue = formatNumber(value);
  updateScreen();
}

function setStatus(message, isError = false) {
  statusLine.textContent = message;
  result.textContent = message;
  result.classList.toggle("error", isError);
}

function appendDigit(digit) {
  if (replaceDisplay) {
    displayValue = digit === "." ? "0." : digit;
    replaceDisplay = false;
    updateScreen();
    return;
  }

  if (digit === "." && displayValue.includes(".")) return;
  if (displayValue === "0" && digit !== ".") {
    displayValue = digit;
  } else {
    displayValue += digit;
  }
  updateScreen();
}

function clearAll() {
  displayValue = "0";
  firstOperand = null;
  pendingOp = null;
  replaceDisplay = false;
  setStatus("Готов к вычислениям");
  updateScreen();
}

function backspace() {
  if (replaceDisplay) return;
  if (displayValue.length <= 1 || (displayValue.startsWith("-") && displayValue.length <= 2)) {
    displayValue = "0";
  } else {
    displayValue = displayValue.slice(0, -1);
  }
  updateScreen();
}

async function apiCompute(left, op, right) {
  const response = await fetch("/api/calc", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ left, right, op }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "неизвестная ошибка");
  }
  return data.result;
}

function normalizeUnaryInput(op, value) {
  if (trigOps.has(op) && angleMode === "deg") {
    return (value * Math.PI) / 180;
  }
  return value;
}

function toggleSign() {
  if (displayValue === "0") return;
  displayValue = displayValue.startsWith("-") ? displayValue.slice(1) : `-${displayValue}`;
  updateScreen();
}

function insertConstant(name) {
  const value = constants[name];
  if (value === undefined) return;
  setDisplayFromNumber(value);
  replaceDisplay = true;
  setStatus(`Вставлена константа ${name === "pi" ? "π" : "e"}`);
}

function toggleAngleMode() {
  angleMode = angleMode === "deg" ? "rad" : "deg";
  localStorage.setItem(angleStorageKey, angleMode);
  angleToggle.textContent = angleMode.toUpperCase();
  setStatus(`Режим углов: ${angleMode.toUpperCase()}`);
}

function saveHistory() {
  localStorage.setItem(historyStorageKey, JSON.stringify(historyItems));
}

function renderHistory() {
  historyList.innerHTML = "";
  if (historyItems.length === 0) {
    historyList.innerHTML = '<li class="history-empty">История пока пустая</li>';
    return;
  }

  historyItems.forEach((item) => {
    const li = document.createElement("li");
    li.className = "history-item";
    const text = document.createElement("span");
    text.textContent = item.text;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "reuse-btn";
    button.dataset.value = String(item.result);
    button.textContent = "Использовать";
    li.append(text, button);
    historyList.appendChild(li);
  });
}

function addHistoryItem(left, op, right, resultValue) {
  const text = formatOperation(left, op, right, resultValue);
  historyItems.unshift({ text, result: resultValue });
  historyItems = historyItems.slice(0, 10);
  saveHistory();
  renderHistory();
}

function loadHistory() {
  const stored = localStorage.getItem(historyStorageKey);
  if (!stored) return;
  try {
    const parsed = JSON.parse(stored);
    if (Array.isArray(parsed)) {
      historyItems = parsed.slice(0, 10);
    }
  } catch (_) {
    historyItems = [];
  }
}

async function applyUnary(op) {
  const left = parseDisplay();
  const requestLeft = normalizeUnaryInput(op, left);
  try {
    const computed = await apiCompute(requestLeft, op, 0);
    setDisplayFromNumber(computed);
    setStatus(`Результат: ${displayValue}`);
    lastResultValue = computed;
    addHistoryItem(left, op, 0, formatNumber(computed));
    replaceDisplay = true;
  } catch (error) {
    setStatus(`Ошибка: ${error.message}`, true);
    lastResultValue = null;
  }
}

function selectBinaryOp(op) {
  firstOperand = parseDisplay();
  pendingOp = op;
  replaceDisplay = true;
  setStatus(`Выбрана операция: ${operationLabels[op] || op}`);
}

async function calculateResult() {
  if (!pendingOp || firstOperand === null) return;
  const right = parseDisplay();
  try {
    const computed = await apiCompute(firstOperand, pendingOp, right);
    setDisplayFromNumber(computed);
    setStatus(`Результат: ${displayValue}`);
    lastResultValue = computed;
    addHistoryItem(firstOperand, pendingOp, right, formatNumber(computed));
    firstOperand = null;
    pendingOp = null;
    replaceDisplay = true;
  } catch (error) {
    setStatus(`Ошибка: ${error.message}`, true);
    lastResultValue = null;
  }
}

keypad.addEventListener("click", async (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  if (!target.classList.contains("key")) return;

  const digit = target.dataset.digit;
  const op = target.dataset.op;
  const action = target.dataset.action;
  const constant = target.dataset.constant;

  if (digit) {
    appendDigit(digit);
    return;
  }

  if (constant) {
    insertConstant(constant);
    return;
  }

  if (unaryOps.has(op)) {
    await applyUnary(op);
    return;
  }

  if (binaryOps.has(op)) {
    selectBinaryOp(op);
    return;
  }

  if (action === "clear") {
    clearAll();
    return;
  }

  if (action === "backspace") {
    backspace();
    return;
  }

  if (action === "toggle-sign") {
    toggleSign();
    return;
  }

  if (action === "toggle-angle") {
    toggleAngleMode();
    return;
  }

  if (action === "equals") {
    await calculateResult();
  }
});

copyResultButton.addEventListener("click", async () => {
  if (lastResultValue === null) {
    setStatus("Сначала выполните вычисление.", true);
    return;
  }

  try {
    await navigator.clipboard.writeText(String(lastResultValue));
    setStatus(`Результат: ${formatNumber(lastResultValue)} (скопировано)`);
  } catch (_) {
    setStatus("Не удалось скопировать результат.", true);
  }
});

historyList.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  if (!target.classList.contains("reuse-btn")) return;

  const value = Number(target.dataset.value);
  if (!Number.isNaN(value)) {
    displayValue = formatNumber(value);
    replaceDisplay = true;
    updateScreen();
    setStatus("Значение из истории готово к использованию");
  }
});

clearHistoryButton.addEventListener("click", () => {
  historyItems = [];
  saveHistory();
  renderHistory();
});

themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  const darkEnabled = document.body.classList.contains("dark");
  localStorage.setItem("calc_theme", darkEnabled ? "dark" : "light");
  themeToggle.textContent = darkEnabled ? "☀️" : "🌙";
});

document.addEventListener("keydown", (event) => {
  if ((event.key >= "0" && event.key <= "9") || event.key === ".") {
    appendDigit(event.key);
    return;
  }
  if (["+", "-", "*", "/", "%"].includes(event.key)) {
    selectBinaryOp(event.key);
    return;
  }
  if (event.key === "^") {
    selectBinaryOp("pow");
    return;
  }
  if (event.key === "Backspace") {
    backspace();
    return;
  }
  if (event.key === "Escape") {
    clearAll();
    return;
  }
  if (event.key === "=" || event.key === "Enter") {
    calculateResult();
  }
});

const storedTheme = localStorage.getItem("calc_theme");
if (storedTheme === "dark") {
  document.body.classList.add("dark");
  themeToggle.textContent = "☀️";
}

const storedAngleMode = localStorage.getItem(angleStorageKey);
if (storedAngleMode === "rad") {
  angleMode = "rad";
}
angleToggle.textContent = angleMode.toUpperCase();

loadHistory();
renderHistory();
updateScreen();
