import nodemailer from 'nodemailer';
import { logger } from '../../utils/logger.js';

// Configure with your SMTP (e.g., SendGrid, Mailgun, AWS SES)
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.mailtrap.io',
  port: process.env.SMTP_PORT || 587,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export const sendTicketEmail = async ({ to, name, eventTitle, qrCodeBase64, transactionRef }) => {
  try {
    const html = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; background: #050505; color: #fff; padding: 20px; border-radius: 10px;">
        <h1 style="color: #34d399;">Ticket Confirmed!</h1>
        <p>Hi ${name},</p>
        <p>Your ticket for <strong>${eventTitle}</strong> has been confirmed.</p>
        <p><strong>Transaction Ref:</strong> ${transactionRef}</p>
        <div style="text-align: center; margin: 30px 0;">
          <p style="font-size: 12px; color: #888;">Scan this QR code at the gate:</p>
          <img src="${qrCodeBase64}" alt="Ticket QR Code" style="width: 250px; height: 250px; background: #fff; padding: 10px; border-radius: 8px;" />
        </div>
        <p style="font-size: 12px; color: #888;">Do not share this QR code. It is unique to you.</p>
      </div>
    `;

    await transporter.sendMail({
      from: '"TikitiHub" <tickets@tikiti-hub.com>',
      to,
      subject: `Your Tickets for ${eventTitle}`,
      html,
    });
    logger.info(`Email sent to ${to}`);
  } catch (error) {
    logger.error('Email sending failed:', error);
  }
};

export const sendPasswordResetEmail = async ({ to, name, resetUrl }) => {
  try {
    await transporter.sendMail({
      from: '"TikitiHub" <security@tikiti-hub.com>',
      to,
      subject: 'Reset your TikitiHub password',
      html: `<div style="font-family:sans-serif;max-width:600px;margin:auto;background:#050505;color:#fff;padding:24px;border-radius:10px"><h1 style="color:#34d399">Password reset</h1><p>Hi ${name || 'there'},</p><p>Use the button below to choose a new password. This link expires in 30 minutes.</p><p><a href="${resetUrl}" style="display:inline-block;background:#34d399;color:#050505;padding:12px 18px;border-radius:8px;font-weight:bold;text-decoration:none">Reset password</a></p><p style="font-size:12px;color:#888">If you did not request this, you can ignore this email.</p></div>`,
    });
    logger.info(`Password reset email sent to ${to}`);
  } catch (error) {
    logger.error('Password reset email failed:', error);
  }
};
