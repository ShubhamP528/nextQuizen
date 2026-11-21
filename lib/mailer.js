import "server-only";
import nodemailer from "nodemailer";

const APP_NAME = process.env.APP_NAME || "Quizen";
let transporter;

function getTransporter() {
  if (transporter) return transporter;
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;

  const port = Number(SMTP_PORT) || 587;
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  return transporter;
}

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function layout({ heading, body, ctaLabel, ctaUrl, footer }) {
  return `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:auto;color:#1b2a4a;padding:24px">
    <p style="font-size:18px;font-weight:bold;margin:0 0 24px">${APP_NAME}</p>
    <h1 style="font-size:22px;margin:0 0 16px">${escapeHtml(heading)}</h1>
    ${body}
    <p style="margin:32px 0">
      <a href="${escapeHtml(ctaUrl)}" style="background:#2346d8;color:#fff;padding:12px 22px;border-radius:6px;text-decoration:none;font-weight:bold">${escapeHtml(ctaLabel)}</a>
    </p>
    <p style="font-size:13px;color:#5b6785">If the button doesn't work, paste this link into your browser:<br>${escapeHtml(ctaUrl)}</p>
    ${footer ? `<p style="font-size:13px;color:#5b6785">${footer}</p>` : ""}
  </div>`;
}

async function send({ to, subject, text, html }) {
  // MAIL_TRANSPORT=log prints emails instead of sending them (staging, E2E tests)
  if (process.env.MAIL_TRANSPORT === "log") {
    console.log(`\n[email] To: ${to}\nSubject: ${subject}\n\n${text}\n`);
    return;
  }
  const t = getTransporter();
  if (!t) {
    // No SMTP configured: print the email in development so flows stay testable
    if (process.env.NODE_ENV !== "production") {
      console.log(`\n[dev email] To: ${to}\nSubject: ${subject}\n\n${text}\n`);
      return;
    }
    throw new Error("SMTP is not configured (set SMTP_HOST, SMTP_USER, SMTP_PASS)");
  }
  await t.sendMail({
    from: process.env.SMTP_FROM || `${APP_NAME} <${process.env.SMTP_USER}>`,
    to,
    subject,
    text,
    html,
  });
}

export function sendPasswordResetEmail({ to, name, resetUrl }) {
  return send({
    to,
    subject: `Reset your ${APP_NAME} password`,
    text: `Hi ${name},\n\nOpen this link to choose a new password (it expires in 1 hour):\n\n${resetUrl}\n\nIf you didn't ask for this, ignore this email and your password stays the same.`,
    html: layout({
      heading: "Reset your password",
      body: `<p>Hi ${escapeHtml(name)},</p><p>Use the button below to choose a new password. The link expires in <strong>1 hour</strong>.</p>`,
      ctaLabel: "Choose a new password",
      ctaUrl: resetUrl,
      footer: "If you didn't ask for this, ignore this email and your password stays the same.",
    }),
  });
}

export function sendInviteEmail({ to, orgName, inviterName, url }) {
  return send({
    to,
    subject: `${inviterName} invited you to ${orgName} on ${APP_NAME}`,
    text: `${inviterName} invited you to join ${orgName} on ${APP_NAME}.\n\nAccept the invite: ${url}\n\nThe invite expires in 14 days.`,
    html: layout({
      heading: `Join ${orgName}`,
      body: `<p>${escapeHtml(inviterName)} invited you to join <strong>${escapeHtml(orgName)}</strong> on ${APP_NAME}, where you'll take assigned tests and see your results.</p>`,
      ctaLabel: "Accept invite",
      ctaUrl: url,
      footer: "This invite expires in 14 days.",
    }),
  });
}
