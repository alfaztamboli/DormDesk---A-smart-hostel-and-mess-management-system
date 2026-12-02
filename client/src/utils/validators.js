// Same rules as server/utils/validators.js. Frontend validation gives instant
// feedback; the server re-checks everything because the browser can be bypassed.

export const PHONE_REGEX = /^[789]\d{9}$/; // Indian mobile: 10 digits starting with 7, 8 or 9
export const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
export const NAME_REGEX = /^[A-Za-z][A-Za-z .'-]{1,59}$/;
export const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,64}$/;
export const STUDENT_ID_REGEX = /^[A-Za-z0-9_-]{3,30}$/;

export const validators = {
  name: (v) => (NAME_REGEX.test(v) ? "" : "Enter your full name (letters only)."),
  email: (v) => (EMAIL_REGEX.test(v) ? "" : "Enter a valid email, e.g. name@college.edu.in"),
  phone: (v) =>
    PHONE_REGEX.test(v) ? "" : "Enter a 10-digit mobile number starting with 7, 8 or 9.",
  password: (v) =>
    PASSWORD_REGEX.test(v) ? "" : "Use 8+ characters with at least one letter and one number.",
  studentId: (v) => (STUDENT_ID_REGEX.test(v) ? "" : "Enter your Student ID (letters/numbers only)."),
  required: (v) => (v ? "" : "This field is required."),
};
