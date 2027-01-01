// Edit this file to change the default filters for everyone.
// Use six-digit codes in quotes. Keep spaces in keywords such as " HAT ".
(function (root) {
  const config = { 
    excluded_codes: [
      "112608", "112612", "112878",
      "112880", "113178", "114618",
      "114707", "114752", "115320",
      "115429", "118552", "119119",
      "119120", "119204", "119207",
      "119245", "120033", "120430",
      "120736", "120831", "121113",
      "121181", "121756", "122578",
      "122656", "122657", "122871",
      "123126", "123136", "123210",
      "123708", "123712", "123754", 
      "124007", "124008", "124193",
    ],

    excluded_keywords: [
      "220", "150", "SOCK", "GLOVE",
      "GEOTHERMAL", " HAT ", "HIKING", "ANKLE", "EARHED",
      "BEANIE", "180 LONG", "FIRST ASCENT", "FULLY", "LINER",
      "EXOTHERMAL", "TORLESSE"
    ],

    excluded_sizes: [
      "ST", "OS", "S1", "S2", "S3",
      "W1", "W2", "LHZ", "RHZ"
    ],

    name_overrides: {
      "122549": "UBER JKT W",
      "122552": "UBER HOOD W",
      "122553": "UBER LONG W",
      "122551": "UBER VEST W",
      "120326": "UBER PRIM JKT W",
      "122154": "UBER PRIM VEST W",
      "122548": "UBER JKT M",
      "122545": "UBER HOOD M",
      "122550": "UBER VEST M",
      "120325": "UBER PRIM JKT M",
      "122094": "UBER PRIM VEST M",
      "122546": "UBER HOOD KIDS",
      "123623": "HRTG FLEECE M",
      "123625": "HRTG FLC PANT M",
      "123624": "HRTG FLEECE W",
      "123626": "HRTG FLC PANT W",
      "123630": "HRTG FLEECE KID",
      "123631": "HRTG PANT KIDS",
      "123560": "HRTG FLC WBRK W",
      "123554": "HRTG FLC WBRK M",
      "122639": "HRTF FLC WPRF W",
      "122632": "HRTF FLC WPRF M",
      "121300": "MNTN CARGO PANT",
      "121237": "MNTN CARGO SHORT",
      "124021": "WESTPORT PANT",
      "124020": "WESTPORT SHORT",
      "119656": "LYELL MERINO LS",
      "113532": "LYELL MERINO SS",
      "113471": "ROCKOVER M",
      "113480": "ROCKOVER W",
      "114651": "ROCKOVER KIDS",
      "123210": "STASH-IT RAIN PANT",
      "123826": "STASH-IT PANT M",
      "123832": "STASH-IT PANT W",
      "123829": "STASH-IT SHORT M",
      "123835": "STASH-IT SHORT W",
      "120985": "HALO JKT KIDS",
    },

    // Optional overrides and the original punctuation-based size rule.
    always_include_codes: [],
    exclude_complex_sizes: true
  };

  if (typeof module === "object" && module.exports) module.exports = config;
  else root.REFILL_CONFIG = config;
})(typeof globalThis !== "undefined" ? globalThis : this);
