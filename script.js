(function (root) {
  "use strict";

  const DEFAULT_CODES = typeof module === "object" && module.exports
    ? require("./catalogue.js")
    : root.REFILL_EXCLUDED_CODES;

  const DEFAULT_KEYWORDS = [
    "220", "150", "SOCK", "GLOVE",
    "GEOTHERMAL", " HAT ", "HIKING", "ANKLE", "EARHED",
    "BEANIE", "180 LONG", "FIRST ASCENT", "FULLY", "LINER",
    "EXOTHERMAL", "TORLESSE", "test"
  ];
  const DEFAULT_SIZES = [
    "ST", "OS", "S1", "S2", "S3", "W1", "W2", "LHZ", "RHZ", "test"
  ];

  function defaults() {
    return {
      codes: [...DEFAULT_CODES],
      keywords: [...DEFAULT_KEYWORDS],
      sizes: [...DEFAULT_SIZES],
      allowCodes: [],
      excludeComplexSizes: true
    };
  }

  function parseCodes(text) {
    const tokens = String(text).split(/[\s,;]+/).filter(Boolean);
    return {
      codes: [...new Set(tokens.filter(value => /^\d{6}$/.test(value)))].sort(),
      invalid: [...new Set(tokens.filter(value => !/^\d{6}$/.test(value)))]
    };
  }

  // The first two fields and last three fields are fixed.
  // All intervening words form the product name, whether truncated or not.
  function parseLine(line) {
    const trimmed = line.trim();
    if (!/^\d{6}(?:\s|$)/.test(trimmed)) return { kind: "ignore" };

    const parts = trimmed.toUpperCase().split(/\s+/);
    if (parts.length < 6) return { kind: "invalid" };

    const code = parts[0];
    const colour = parts[1];
    const name = parts.slice(2, -3).join(" ");
    const size = parts.at(-3);
    const soldText = parts.at(-2);
    const sohText = parts.at(-1);

    if (!/^[+-]?\d+$/.test(soldText) || !/^[+-]?\d+$/.test(sohText)) {
      return { kind: "invalid" };
    }

    const sold = Number(soldText);
    const soh = Number(sohText);
    if (!Number.isSafeInteger(sold) || !Number.isSafeInteger(soh)) {
      return { kind: "invalid" };
    }

    return { kind: "row", row: { code, colour, name, size, sold, soh } };
  }

  function prepareFilters(settings) {
    return {
      codes: new Set(settings.codes),
      keywords: settings.keywords.map(value => String(value).toUpperCase()).filter(value => value.trim()),
      sizes: new Set(settings.sizes.map(value => String(value).trim().toUpperCase())),
      allowCodes: new Set(settings.allowCodes),
      excludeComplexSizes: Boolean(settings.excludeComplexSizes)
    };
  }

  function getReason(row, filters) {
    // Sales and SOH rules cannot be overridden by an always-include code.
    if (row.sold < 1) return "No positive sales / return";
    if (row.soh < 1) return "No stock on hand";

    if (filters.allowCodes.has(row.code)) return "";
    if (filters.codes.has(row.code)) return "Excluded product code";

    // Match the Python report's 15-character padded name and preserve spaces
    // in keywords such as " HAT ".
    const paddedName = row.name.padEnd(15, " ");
    const keyword = filters.keywords.find(word => paddedName.includes(word));
    if (keyword) return "Name keyword: " + keyword;

    if (filters.sizes.has(row.size)) return "Excluded size: " + row.size;
    if (filters.excludeComplexSizes && !/^[A-Z0-9]+$/.test(row.size)) {
      return "Non-alphanumeric size";
    }

    return "";
  }

  function filterReport(report, settings = defaults()) {
    const filters = prepareFilters(settings);
    const kept = [];
    const excluded = [];
    const invalid = [];
    const dates = new Set();
    let ignored = 0;
    String(report).split(/\r\n|\n|\r/).forEach((line, index) => {
      const date = line.match(/^\s*Transaction Date\s*[:]?\s*(.+?)\s*$/i);
      if (date) dates.add(date[1].slice(0, 80));

      const parsed = parseLine(line);
      if (parsed.kind === "ignore") { ignored++; return; }
      if (parsed.kind === "invalid") {
        invalid.push({ line: index + 1, text: line });
        return;
      }
      const reason = getReason(parsed.row, filters);
      if (reason) excluded.push({ ...parsed.row, reason });
      else kept.push(parsed.row);
    });
    return { kept, excluded, invalid, ignored, dates: [...dates] };
  }

  function formatText(result) {
    const labels = ["Prod", "Col", "Name", "Sz", "Sold", "SOH"];
    const fields = result.kept.map(row =>
      [row.code, row.colour, row.name, row.size, String(row.sold), String(row.soh)]
    );
    const widths = labels.map((label, index) =>
      fields.reduce((width, row) => Math.max(width, row[index].length),
        Math.max(index === 2 ? 15 : 0, label.length))
    );
    const format = row => row.map((cell, index) =>
      index >= 4 ? cell.padStart(widths[index]) : cell.padEnd(widths[index])
    ).join(" ");
    const header = format(labels);
    return [
      ...(result.dates.length ? ["Transaction date: " + result.dates.join(", "), ""] : []),
      header,
      ...fields.map(format),
      "",
      "Total rows to replenish: " + result.kept.length
    ].join("\n");
  }

  const api = { defaults, parseCodes, parseLine, filterReport, formatText, DEFAULT_CODES, DEFAULT_KEYWORDS, DEFAULT_SIZES };
  if (typeof module === "object" && module.exports) {
    module.exports = api;
    return;
  }
  root.REFILL_TOOL = api;

  const $ = id => document.getElementById(id);
  const STORAGE_KEY = "stock-refill-settings-v2:" + location.pathname.replace(/index\.html$/, "");
  const reportInput = $("reportInput");
  const codeInput = $("codeInput");
  const keywordInput = $("keywordInput");
  const sizeInput = $("sizeInput");
  const allowInput = $("allowInput");
  const complexSizes = $("excludeComplexSizes");
  let currentResult = null;
  let stale = false;

  function formatCodeList(codes) {
    const sorted = [...new Set(codes)].sort();
    const lines = [];
    for (let i = 0; i < sorted.length; i += 6) lines.push(sorted.slice(i, i + 6).join(", "));
    return lines.join("\n");
  }

  function loadSavedSettings() {
    try {
      const value = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (value && [value.codes, value.keywords, value.sizes, value.allowCodes]
        .every(list => Array.isArray(list) && list.every(entry => typeof entry === "string"))) {
        return { ...value, excludeComplexSizes: Boolean(value.excludeComplexSizes) };
      }
    } catch (_) { /* A blocked or unavailable localStorage should not prevent use. */ }
    return defaults();
  }

  function getSettings() {
    const codeValues = parseCodes(codeInput.value);
    const allowValues = parseCodes(allowInput.value);
    const errors = [...codeValues.invalid, ...allowValues.invalid];
    if (errors.length) {
      throw new Error("Invalid product code(s): " + errors.slice(0, 8).join(", ") + ". Use six digits only.");
    }
    return {
      codes: codeValues.codes,
      keywords: [...new Set(keywordInput.value.split(/\r?\n/).map(v => v.toUpperCase()).filter(v => v.trim()))],
      sizes: [...new Set(sizeInput.value.split(/[\s,;]+/).map(v => v.trim().toUpperCase()).filter(Boolean))],
      allowCodes: allowValues.codes,
      excludeComplexSizes: complexSizes.checked
    };
  }

  function setSettings(settings) {
    codeInput.value = formatCodeList(settings.codes);
    keywordInput.value = settings.keywords.join("\n");
    sizeInput.value = settings.sizes.join(", ");
    allowInput.value = formatCodeList(settings.allowCodes);
    complexSizes.checked = settings.excludeComplexSizes;
    refreshSettings();
  }

  function setMessage(element, message) {
    element.textContent = message;
    element.hidden = !message;
  }

  function setOutputEnabled(enabled) {
    ["copyButton", "downloadButton", "printButton"].forEach(id => { $(id).disabled = !enabled; });
  }

  function markStale() {
    if (!currentResult) return;
    stale = true;
    document.body.classList.add("stale");
    setOutputEnabled(false);
    setMessage($("warning"), "The report or filters have changed. Generate a new report before printing or copying.");
  }

  function refreshSettings() {
    const { codes, invalid } = parseCodes(codeInput.value);
    $("codeCount").textContent = "(" + codes.length + ")";
    $("filterSummary").textContent = codes.length + " product codes · editable name and size filters"
      + (invalid.length ? " · Check invalid codes" : "");
  }

  function appendRows(tbody, rows, showReason) {
    const fragment = document.createDocumentFragment();
    rows.forEach(row => {
      const tr = document.createElement("tr");
      const values = [row.code, row.colour, row.name, row.size, row.sold, row.soh];
      if (showReason) values.push(row.reason);
      values.forEach(value => {
        const td = document.createElement("td");
        td.textContent = String(value);
        tr.append(td);
      });
      fragment.append(tr);
    });
    tbody.replaceChildren(fragment);
  }

  function generate() {
    setMessage($("inputMessage"), "");
    if (!reportInput.value.trim()) {
      setMessage($("inputMessage"), "Paste a stock refill report first.");
      reportInput.focus();
      return;
    }
    let settings;
    try { settings = getSettings(); }
    catch (error) {
      setMessage($("inputMessage"), error.message);
      $("filterPanel").open = true;
      return;
    }

    const result = filterReport(reportInput.value, settings);
    currentResult = result;
    stale = false;
    document.body.classList.remove("stale");
    $("outputPanel").hidden = false;
    $("keptCount").textContent = result.kept.length;
    $("excludedCount").textContent = result.excluded.length;
    $("invalidCount").textContent = result.invalid.length;
    $("reportDate").textContent = result.dates.length
      ? "Transaction date: " + result.dates.join(", ") : "";
    $("printTotal").textContent = "Total rows to replenish: " + result.kept.length;
    appendRows($("resultBody"), result.kept, false);
    appendRows($("excludedBody"), result.excluded, true);
    $("tableWrap").hidden = !result.kept.length;
    $("emptyResult").hidden = Boolean(result.kept.length);
    $("excludedDetails").hidden = !result.excluded.length;
    $("excludedHeading").textContent = "Review excluded rows (" + result.excluded.length + ")";
    $("invalidDetails").hidden = !result.invalid.length;
    $("invalidRows").textContent = result.invalid
      .map(row => "Line " + row.line + ": " + row.text).join("\n");
    $("actionStatus").textContent = "";
    const warning = result.invalid.length
      ? result.invalid.length + " product-looking row(s) could not be parsed. Review the invalid rows below before printing."
      : !result.kept.length && !result.excluded.length
        ? "No valid product rows found. Check that the report was pasted as plain text."
        : "";
    setMessage($("warning"), warning);
    setOutputEnabled(result.kept.length > 0);
    $("outputPanel").scrollIntoView({ block: "start", behavior: "smooth" });
  }

  $("generateButton").addEventListener("click", generate);
  reportInput.addEventListener("input", markStale);
  $("clearButton").addEventListener("click", () => {
    reportInput.value = "";
    currentResult = null;
    stale = false;
    document.body.classList.remove("stale");
    $("outputPanel").hidden = true;
    // Purge report data from the DOM too, rather than merely hiding it.
    for (const id of ["resultBody", "excludedBody"]) $(id).replaceChildren();
    for (const id of ["invalidRows", "reportDate", "printTotal", "actionStatus", "warning"]) $(id).textContent = "";
    setMessage($("inputMessage"), "");
    reportInput.focus();
  });

  codeInput.addEventListener("input", () => { refreshSettings(); markStale(); });
  [keywordInput, sizeInput, allowInput, complexSizes].forEach(element => {
    element.addEventListener("input", markStale);
  });
  // The printer driver sets the actual paper size; this switch fits the content
  // to the printable width of the receipt roll.
  const receiptWidth = $("receiptWidth");
  function updateReceiptWidth() {
    if (receiptWidth.value === "58") document.body.classList.add("receipt-58");
    else document.body.classList.remove("receipt-58");
  }
  receiptWidth.addEventListener("change", updateReceiptWidth);
  updateReceiptWidth();

  $("saveFilters").addEventListener("click", () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(getSettings()));
      $("settingsStatus").textContent = "Filters saved in this browser.";
    } catch (error) {
      $("settingsStatus").textContent = error.message || "Could not save local settings.";
    }
  });

  $("resetFilters").addEventListener("click", () => {
    setSettings(defaults());
    markStale();
    try {
      localStorage.removeItem(STORAGE_KEY);
      $("settingsStatus").textContent = "Default filters restored.";
    } catch (_) {
      $("settingsStatus").textContent = "Default filters restored for this session.";
    }
  });

  $("copyButton").addEventListener("click", async () => {
    if (stale || !currentResult || !currentResult.kept.length) return;
    const value = formatText(currentResult);
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(value);
      else throw new Error("Clipboard unavailable");
      $("actionStatus").textContent = "Report copied to clipboard.";
    } catch (_) {
      const textarea = document.createElement("textarea");
      textarea.value = value;
      textarea.className = "sr-only";
      document.body.append(textarea);
      textarea.select();
      let copied = false;
      try { copied = document.execCommand("copy"); } catch (_) {}
      textarea.remove();
      $("actionStatus").textContent = copied
        ? "Report copied to clipboard."
        : "Clipboard access unavailable. Use Save text instead.";
    }
  });

  $("downloadButton").addEventListener("click", () => {
    if (stale || !currentResult || !currentResult.kept.length) return;
    const blob = new Blob([formatText(currentResult)], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "refill_report.txt";
    document.body.append(a);
    a.click();
    a.remove();
    // Keep the object URL valid briefly for browsers that start downloads asynchronously.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    $("actionStatus").textContent = "Text download requested.";
  });

  $("printButton").addEventListener("click", () => {
    if (stale || !currentResult || !currentResult.kept.length) return;
    window.print();
  });

  setSettings(loadSavedSettings());
  setOutputEnabled(false);
})(typeof globalThis !== "undefined" ? globalThis : this);
