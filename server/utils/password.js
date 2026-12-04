const crypto = require("crypto");

// Random initial password for students, e.g. "Kd7mQx2Rbn".
// Uses crypto (secure randomness), not Math.random().
// Letters/digits only, with no look-alike characters (0/O, 1/l/I).
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";

function generatePassword(length = 10) {
  // Keep generating until the result has at least one letter AND one digit,
  // so it always passes the same rule students must follow when choosing their own.
  for (;;) {
    let out = "";
    for (let i = 0; i < length; i++) out += ALPHABET[crypto.randomInt(ALPHABET.length)];
    if (/[A-Za-z]/.test(out) && /\d/.test(out)) return out;
  }
}

module.exports = { generatePassword };
