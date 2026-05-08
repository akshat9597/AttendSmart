import nodemailer from "nodemailer";

function hasSmtpConfig() {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_PORT &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS
  );
}

export async function sendOtpEmail({ email, otp, userId }) {
  const appName = "Smart Attendance Predictor";

  if (!hasSmtpConfig()) {
    console.log(`[DEV OTP] ${email}: ${otp}`);
    return { delivery: "terminal" };
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: process.env.SMTP_SECURE === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: email,
    subject: `${appName} OTP verification`,
    text: `Hi ${userId}, your OTP is ${otp}. It expires in 10 minutes.`,
    html: `
      <div style="font-family:Arial,sans-serif;line-height:1.6;color:#1c1917">
        <h2>${appName}</h2>
        <p>Hi ${userId},</p>
        <p>Use this OTP to create your account:</p>
        <p style="font-size:28px;font-weight:700;letter-spacing:4px">${otp}</p>
        <p>This OTP expires in 10 minutes.</p>
      </div>
    `
  });

  return { delivery: "email" };
}
