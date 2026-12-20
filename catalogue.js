// The only default product exclusions are the codes supplied by the user.
// Add or remove entries here to update the defaults for all staff.
// Staff can also edit their own filters from the web interface.
(function (root) {
  const codes = [
    "112608", "112612", "112878",
    "112880", "113178", "115429",
    "118552", "119119", "120430",
    "122578", "122657", "123708",
    "123712", "123754", "124193", "test"
  ];
  if (typeof module === "object" && module.exports) module.exports = codes;
  else root.REFILL_EXCLUDED_CODES = codes;
})(typeof globalThis !== "undefined" ? globalThis : this);
