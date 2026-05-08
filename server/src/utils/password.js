import { randomBytes, scryptSync, timingSafeEqual } from "crypto";

export function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const passwordHash = scryptSync(password, salt, 64).toString("hex");

  return { passwordHash, salt };
}

export function verifyPassword(password, passwordHash, salt) {
  const hashedInput = scryptSync(password, salt, 64);
  const storedHash = Buffer.from(passwordHash, "hex");

  return (
    storedHash.length === hashedInput.length &&
    timingSafeEqual(storedHash, hashedInput)
  );
}
