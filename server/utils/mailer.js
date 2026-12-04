const nodemailer = require("nodemailer");

// If SMTP_* values are missing in .env we are in "dev mode": instead of sending a
// real email we print the message in the server terminal. This lets you test the
// whole forgot-password flow with no email account at all.
function getTransporter() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT) || 587,
    secure: Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
}

async function sendMail({ to, subject, text, html }) {
  const transporter = getTransporter();
  if (!transporter) {
    console.log("\n========== EMAIL (dev mode, not actually sent) ==========");
    console.log("To:     ", to);
    console.log("Subject:", subject);
    console.log(text);
    console.log("=========================================================\n");
    return;
  }
  await transporter.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to,
    subject,
    text,
    html,
  });
}

module.exports = { sendMail };
