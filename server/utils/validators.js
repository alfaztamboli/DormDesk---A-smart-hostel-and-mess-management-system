// Validation rules shared by every route on the server.
// NEVER trust the browser alone: anyone can bypass the frontend, so we re-check here.

// Indian mobile: exactly 10 digits, first digit 6-9 is the real-world rule,
// but the project requirement is 7, 8 or 9 only.
const PHONE_REGEX = /^[789]\d{9}$/;

// Practical email check (not the full RFC, which is absurdly permissive).
const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;

// Letters and spaces only, 2-60 characters.
const NAME_REGEX = /^[A-Za-z][A-Za-z .'-]{1,59}$/;

// Min 8 chars, at least one letter and one digit.
const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,64}$/;

function isAllowedCollegeEmail(email) {
  // ALLOWED_EMAIL_DOMAIN in .env, e.g. "mitcoer.edu.in". Comma-separate for several.
  const raw = (process.env.ALLOWED_EMAIL_DOMAIN || "").trim();
  if (!raw) return true; // not configured yet -> accept any valid email (dev mode)
  const domains = raw.split(",").map((d) => d.trim().toLowerCase()).filter(Boolean);
  const emailDomain = email.split("@")[1]?.toLowerCase();
  return domains.some((d) => emailDomain === d || emailDomain.endsWith("." + d));
}

module.exports = {
  PHONE_REGEX,
  EMAIL_REGEX,
  NAME_REGEX,
  PASSWORD_REGEX,
  isAllowedCollegeEmail,
};
