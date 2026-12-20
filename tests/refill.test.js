const test = require("node:test");
const assert = require("node:assert/strict");
const { defaults, parseCodes, parseLine, filterReport, formatText, DEFAULT_CODES, DEFAULT_KEYWORDS, DEFAULT_SIZES } = require("../script.js");

const report = [
  "STOCK REFILL REPORT",
  "Transaction Date 01/01/2030",
  "Product Colour Name Size Sold SOH",
  "123848 DEMO1 Example Jacket 12 2 8",
  "112612 DEMO2 TECH FLEECE GLO M 3 9",
  "123854 DEMO3 Example LS Tee V2 M 4 7",
  "123702 TEST99 Example returned L -1 2",
  "123703 TEST99 Example out of stock L 1 0",
  "123704 TEST99 Example no sales L 0 5",
  "123705 TEST99 Example footwear 08-0_U 1 5",
  "123706 TEST99 Example equipment OS 1 5",
  "123707 TEST99 Example hiking shoe 9 1 5",
  "123760 TEST99 Trail Tank W 12 NaN 2",
  "123761 TEST99 Bad row",
  "Printed by Example"
].join("\n");

test("default exclusions exactly match the user's supplied lists", () => {
  assert.deepEqual(DEFAULT_CODES, [
    "112608", "112612", "112878", "112880", "113178",
    "115429", "118552", "119119", "120430", "122578",
    "122657", "123708", "123712", "123754", "124193"
  ]);
  assert.deepEqual(DEFAULT_KEYWORDS, [
    "220", "150", "SOCK", "GLOVE", "GEOTHERMAL", " HAT ",
    "HIKING", "ANKLE", "EARHED", "BEANIE", "180 LONG",
    "FIRST ASCENT", "FULLY", "LINER", "EXOTHERMAL", "TORLESSE"
  ]);
  assert.deepEqual(DEFAULT_SIZES, ["ST", "OS", "S1", "S2", "S3", "W1", "W2", "LHZ", "RHZ"]);
  const kept = filterReport("122871 DEMO1 MERINO 180 BOXE M 1 3");
  assert.equal(kept.kept.length, 1, "No extra catalogue codes should be excluded");
});

test("parses variable length names with fixed fields and no quotation marks", () => {
  const parsed = parseLine("123854   DEMO3 Example LS Tee V2 M 4 7");
  assert.deepEqual(parsed, { kind: "row", row: {
    code: "123854", colour: "DEMO3", name: "EXAMPLE LS TEE V2", size: "M", sold: 4, soh: 7
  }});
  assert.equal(parseLine("123854   DEMO3 TEE M 4 7").row.name, "TEE");
  assert.equal(parseLine("Product Colour Name Size Sold SOH").kind, "ignore");
});

test("applies code, sales, stock, size, complex size and name filters", () => {
  const result = filterReport(report);
  assert.deepEqual(result.kept.map(row => row.code), ["123848", "123854"]);
  assert.equal(result.excluded.length, 7);
  assert.equal(result.invalid.length, 2);
  assert.deepEqual(result.dates, ["01/01/2030"]);
  assert.equal(result.excluded.find(row => row.code === "112612").reason, "Excluded product code");
});

test("always-include overrides marketing/category filters but not stock or returns", () => {
  const config = defaults();
  config.allowCodes = ["112612", "123703", "123702", "123707"];
  const result = filterReport(report, config);
  assert.deepEqual(result.kept.map(row => row.code),
    ["123848", "112612", "123854", "123707"]);
});

test("size exclusions are exact and the padded HAT keyword preserves its spaces", () => {
  const config = defaults();
  const input = [
    "123700 DEMO1 THAT JACKET M 1 2",
    "123701 DEMO1 WATERPROOF HAT M 1 2",
    "123702 DEMO1 JACKET S10 1 2",
    "123703 DEMO1 JACKET S1 1 2"
  ].join("\n");
  const result = filterReport(input, config);
  assert.deepEqual(result.kept.map(row => row.code), ["123700", "123702"]);
});

test("keeps original ordering and duplicate rows", () => {
  const input = "123848 DEMO1 Example Jacket 12 2 8\n123848 DEMO1 Example Jacket 12 2 8";
  assert.equal(filterReport(input).kept.length, 2);
});

test("formatted text provides headings and unquoted rows", () => {
  const output = formatText(filterReport(report));
  assert.match(output, /Prod\s+Col\s+Name\s+Sz\s+Sold\s+SOH/);
  assert.match(output, /^123848\s+DEMO1\s+EXAMPLE JACKET\s+12\s+2\s+8$/m);
  assert.match(output, /Total rows to replenish: 2/);
  assert.doesNotMatch(output, /112612/);
  assert.doesNotMatch(output, /^-+$/m, "No divider lines");
});

test("validates editable product codes", () => {
  assert.deepEqual(parseCodes("123848, 123848\n112612; bad"), {
    codes: ["112612", "123848"], invalid: ["bad"]
  });
});
