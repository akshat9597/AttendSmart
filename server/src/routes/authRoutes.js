import { createHash, randomInt } from "crypto";
import express from "express";
import User from "../models/User.js";
import { sendOtpEmail } from "../services/emailService.js";
import { hashPassword, verifyPassword } from "../utils/password.js";

const router = express.Router();
const pendingSignups = new Map();
const otpExpiryMs = 10 * 60 * 1000;

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function hashOtp(otp) {
  return createHash("sha256").update(String(otp)).digest("hex");
}

function createOtp() {
  return String(randomInt(100000, 1000000));
}

function formatUser(user) {
  return {
    userId: user.userId,
    email: user.email,
    name: user.userId
  };
}

function validateSignup({ userId, email, password }) {
  if (!userId || userId.trim().length < 3) {
    return "User ID must be at least 3 characters.";
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return "Enter a valid email address.";
  }

  if (!password || password.length < 6) {
    return "Password must be at least 6 characters.";
  }

  return "";
}

router.post("/login", async (req, res, next) => {
  try {
    const { userId, password } = req.body;
    const expectedUserId = process.env.AUTH_USER_ID || "student";
    const expectedPassword = process.env.AUTH_PASSWORD || "attend123";
    const loginId = String(userId || "").trim();

    const user = await User.findOne({
      $or: [{ userId: loginId }, { email: normalizeEmail(loginId) }]
    });

    if (
      user &&
      verifyPassword(password || "", user.passwordHash, user.salt)
    ) {
      return res.json({
        message: "Login successful",
        user: formatUser(user)
      });
    }

    if (loginId === expectedUserId && password === expectedPassword) {
      return res.json({
        message: "Login successful",
        user: {
          userId: expectedUserId,
          email: "student@example.com",
          name: "College Student"
        }
      });
    }

    return res.status(401).json({ message: "Invalid user ID or password" });
  } catch (error) {
    next(error);
  }
});

router.post("/register/request-otp", async (req, res, next) => {
  try {
    const userId = String(req.body.userId || "").trim();
    const email = normalizeEmail(req.body.email);
    const password = String(req.body.password || "");
    const validationError = validateSignup({ userId, email, password });

    if (validationError) {
      return res.status(400).json({ message: validationError });
    }

    const existingUser = await User.findOne({
      $or: [{ userId }, { email }]
    });

    if (existingUser) {
      return res.status(409).json({
        message: "An account with this user ID or email already exists."
      });
    }

    const otp = createOtp();
    const { passwordHash, salt } = hashPassword(password);
    const signupKey = email;
    const emailResult = await sendOtpEmail({ email, otp, userId });

    pendingSignups.set(signupKey, {
      userId,
      email,
      passwordHash,
      salt,
      otpHash: hashOtp(otp),
      expiresAt: Date.now() + otpExpiryMs
    });

    res.json({
      message:
        emailResult.delivery === "email"
          ? "OTP sent to your email."
          : "OTP generated in the server terminal.",
      delivery: emailResult.delivery,
      devOtp: emailResult.delivery === "terminal" ? otp : undefined
    });
  } catch (error) {
    next(error);
  }
});

router.post("/register/verify-otp", async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);
    const otp = String(req.body.otp || "").trim();
    const pendingSignup = pendingSignups.get(email);

    if (!pendingSignup) {
      return res.status(400).json({ message: "Request a new OTP first." });
    }

    if (Date.now() > pendingSignup.expiresAt) {
      pendingSignups.delete(email);
      return res.status(400).json({ message: "OTP expired. Request a new one." });
    }

    if (hashOtp(otp) !== pendingSignup.otpHash) {
      return res.status(400).json({ message: "Invalid OTP." });
    }

    const user = await User.create({
      userId: pendingSignup.userId,
      email: pendingSignup.email,
      passwordHash: pendingSignup.passwordHash,
      salt: pendingSignup.salt
    });

    pendingSignups.delete(email);

    res.status(201).json({
      message: "Account created successfully.",
      user: formatUser(user)
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "An account with this user ID or email already exists."
      });
    }

    next(error);
  }
});

export default router;
