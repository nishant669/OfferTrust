import nodemailer from 'nodemailer';
import crypto from 'crypto';

let transporter;
function getTransporter() {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    const error = new Error('Email service is not configured. Set EMAIL_USER and EMAIL_PASS in backend/.env.');
    error.status = 503;
    throw error;
  }
  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: process.env.EMAIL_SERVICE || 'gmail',
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
    });
  }
  return transporter;
}
export function generateOTP() {
  return crypto.randomInt(100000, 1000000).toString();
}
export function hashOTP(otp) {
  return crypto.createHmac('sha256', process.env.OTP_SECRET || process.env.JWT_SECRET)
    .update(String(otp)).digest('hex');
}
export async function sendVerificationOTP(email, otp) {
  const mailer = getTransporter();
  return mailer.sendMail({
    from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
    to: email,
    subject: 'OfferTrust email verification code',
    text: `Your OfferTrust verification code is ${otp}. It expires in 10 minutes. Do not share this code.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto"><h2>Verify your email</h2><p>Your OfferTrust verification code is:</p><p style="font-size:28px;font-weight:bold;letter-spacing:6px">${otp}</p><p>This code expires in 10 minutes. Never share it with anyone.</p></div>`
  });
}
