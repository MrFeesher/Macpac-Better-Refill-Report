// Lightweight DOM simulation for interface logic; it does not render styles or print pages.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");

class MockElement {
  constructor(tag = "div") {
    this.tag = tag;
    this.value = "";
    this.checked = false;
    this.hidden = false;
    this.disabled = false;
    this.open = false;
    this.children = [];
    this.dataset = {};
    this.events = {};
    this.attributes = {};
    this._text = "";
    const classes = new Set();
    this.classList = { add: v => classes.add(v), remove: v => classes.delete(v), contains: v => classes.has(v) };
  }
  set textContent(value) { this._text = String(value); this.children = []; }
  get textContent() { return this._text + this.children.map(c => c.textContent).join(""); }
  append(...nodes) {
    for (const node of nodes) this.children.push(...(node.tag === "#fragment" ? node.children : [node]));
  }
  replaceChildren(...nodes) { this.children = []; this._text = ""; this.append(...nodes); }
  addEventListener(event, callback) { (this.events[event] ||= []).push(callback); }
  setAttribute(key, value) { this.attributes[key] = value; }
  emit(event, extra = {}) { for (const cb of this.events[event] || []) cb({ target: this, ...extra }); }
  click() { this.emit("click"); }
  focus() {}
  scrollIntoView() {}
  select() {}
  remove() {}
}

function loadInterface() {
  const folder = path.join(__dirname, "..");
  const html = fs.readFileSync(path.join(folder, "index.html"), "utf8");
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length, "HTML IDs must be unique");
  const elements = Object.fromEntries(ids.map(id => [id, new MockElement()]));
  const body = new MockElement("body");
  const saved = new Map();
  const print = { calls: 0 };
  const sandbox = {
    document: {
      getElementById: id => elements[id] || null,
      createElement: tag => new MockElement(tag),
      createDocumentFragment: () => new MockElement("#fragment"),
      body
    },
    localStorage: {
      getItem: key => saved.get(key) || null,
      setItem: (key, value) => saved.set(key, value),
      removeItem: key => saved.delete(key)
    },
    HTMLInputElement: MockElement,
    location: { pathname: "/refill/index.html" },
    print: () => { print.calls++; },
    navigator: {},
    Blob,
    URL,
    setTimeout: () => {}
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  for (const name of ["catalogue.js", "script.js"]) {
    vm.runInContext(fs.readFileSync(path.join(folder, name), "utf8"), sandbox, { filename: name });
  }
  return { elements, print, saved, body };
}

test("UI logic generates, updates, validates and clears reports", () => {
  const { elements: e, print, body } = loadInterface();
  assert.equal(e.codeCount.textContent, "(15)");
  assert.equal(e.keywordInput.value.split("\n")[5], " HAT ");
  e.reportInput.value = [
    "Transaction Date 01/01/2030",
    "123848 DEMO1 Example Jacket 12 2 8",
    "112612 DEMO2 TECH FLEECE GLO M 3 9",
    "123854 DEMO3 Example Tee M 4 7",
    "123761 DEMO1 Bad row"
  ].join("\n");
  e.generateButton.click();
  assert.equal(e.keptCount.textContent, "2");
  assert.equal(e.excludedCount.textContent, "1");
  assert.equal(e.invalidCount.textContent, "1");
  assert.equal(e.resultBody.children.length, 2);
  assert.ok(e.resultBody.textContent.includes("EXAMPLE JACKET"));
  e.printButton.click();
  assert.equal(print.calls, 1);

  // Receipt size changes do not invalidate the report.
  e.receiptWidth.value = "58";
  e.receiptWidth.emit("change");
  assert.ok(body.classList.contains("receipt-58"));
  assert.equal(e.printButton.disabled, false);
  e.receiptWidth.value = "80";
  e.receiptWidth.emit("change");
  assert.ok(!body.classList.contains("receipt-58"));

  // Removing a code is a manual edit and makes the output stale until regenerated.
  e.codeInput.value = e.codeInput.value.replace("112612", "");
  e.codeInput.emit("input");
  assert.equal(e.codeCount.textContent, "(14)");
  assert.equal(e.printButton.disabled, true);
  assert.ok(body.classList.contains("stale"));
  e.printButton.click();
  assert.equal(print.calls, 1);

  e.allowInput.value = "INVALID";
  e.generateButton.click();
  assert.match(e.inputMessage.textContent, /Invalid product code/);
  e.allowInput.value = "112612";
  e.generateButton.click();
  assert.equal(e.keptCount.textContent, "3");
  assert.equal(e.printButton.disabled, false);
  assert.ok(!body.classList.contains("stale"));

  e.clearButton.click();
  assert.equal(e.outputPanel.hidden, true);
  assert.equal(e.reportInput.value, "");
  assert.equal(e.resultBody.children.length, 0);
});

test("local settings store filter configuration, not report contents", () => {
  const { elements: e, saved } = loadInterface();
  e.reportInput.value = "PRIVATE-DEMO-REPORT-TEXT";
  e.codeInput.value += ", 135000";
  e.codeInput.emit("input");
  assert.equal(e.codeCount.textContent, "(16)");
  e.saveFilters.click();
  const settings = [...saved.values()][0];
  assert.equal(JSON.parse(settings).codes.length, 16);
  assert.ok(!settings.includes("PRIVATE-DEMO-REPORT-TEXT"));
  e.resetFilters.click();
  assert.equal(e.codeCount.textContent, "(15)");
  assert.equal(saved.size, 0);
});
