import nodemailer from "nodemailer";
import { env } from "../config/env.js";

const transporter = env.smtp.host
  ? nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: { user: env.smtp.user, pass: env.smtp.pass },
    })
  : null;

export const emailDelivery = !transporter && !env.isProd ? "console" : undefined;

interface Mail {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export async function sendEmail(mail: Mail) {
  if (!transporter) {
    console.log(
      `\n📧 ─── Email (console mode) ───\nTo: ${mail.to}\nSubject: ${mail.subject}\n\n${mail.text}\n────────────────────────────\n`
    );
    return;
  }
  await transporter.sendMail({ from: env.smtp.from, ...mail });
}

function layout(title: string, body: string, ctaUrl: string, ctaLabel: string) {
  return `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:auto;padding:24px">
  <h2 style="color:#4f46e5">CollabHub</h2><h3>${title}</h3><p>${body}</p>
  <p><a href="${ctaUrl}" style="display:inline-block;background:#4f46e5;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">${ctaLabel}</a></p>
  <p style="color:#6b7280;font-size:12px">If the button doesn't work, open: ${ctaUrl}</p></div>`;
}

export function sendVerificationEmail(to: string, name: string, token: string) {
  const url = `${env.clientUrl}/auth/verify.html?token=${token}`;
  return sendEmail({
    to,
    subject: "Verify your CollabHub email",
    text: `Hi ${name},\n\nConfirm your email to activate your CollabHub account:\n${url}\n\nThis link expires in 24 hours.`,
    html: layout(`Hi ${name},`, "Confirm your email to activate your account. This link expires in 24 hours.", url, "Verify email"),
  });
}

export function sendPasswordResetEmail(to: string, name: string, token: string) {
  const url = `${env.clientUrl}/auth/password.html?token=${token}`;
  return sendEmail({
    to,
    subject: "Reset your CollabHub password",
    text: `Hi ${name},\n\nReset your password here:\n${url}\n\nThis link expires in 1 hour. If you didn't ask for this, ignore this email.`,
    html: layout(`Hi ${name},`, "Click below to reset your password. This link expires in 1 hour.", url, "Reset password"),
  });
}
