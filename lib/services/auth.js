import "server-only";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import User from "@/models/User";
import { badRequest, conflict, unauthorized } from "../errors";
import { env } from "../env";
import { sendPasswordResetEmail } from "../mailer";

const BCRYPT_ROUNDS = 12;
const RESET_TTL_MS = 60 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;

// Compared against when the email doesn't exist, so response time doesn't reveal registered emails
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", BCRYPT_ROUNDS);

export async function registerUser({ name, email, password }) {
  if (await User.exists({ email })) throw conflict("An account with this email already exists. Sign in instead.");
  try {
    return await User.create({ name, email, password: await bcrypt.hash(password, BCRYPT_ROUNDS) });
  } catch (e) {
    if (e?.code === 11000) throw conflict("An account with this email already exists. Sign in instead.");
    throw e;
  }
}

export async function authenticate({ email, password }) {
  const user = await User.findOne({ email }).collation({ locale: "en", strength: 2 }).select("+password");
  const ok = await bcrypt.compare(password, user?.password || DUMMY_HASH);
  if (!user || !ok) throw unauthorized("Email or password is incorrect");
  user.lastLoginAt = new Date();
  await user.save();
  return user;
}

export async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select("+password");
  if (!user || !(await bcrypt.compare(currentPassword, user.password))) {
    throw badRequest("Your current password is incorrect", { currentPassword: "Incorrect password" });
  }
  user.password = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  user.sessionVersion = (user.sessionVersion || 0) + 1; // sign out other devices
  await user.save();
  return user;
}

export async function signOutEverywhere(userId) {
  return User.findByIdAndUpdate(userId, { $inc: { sessionVersion: 1 } }, { new: true });
}

export async function requestPasswordReset(email) {
  const user = await User.findOne({ email }).collation({ locale: "en", strength: 2 }).select("+resetPasswordExpires");
  if (!user) return;

  // Throttle: a token issued less than a minute ago is still fresh
  if (user.resetPasswordExpires && user.resetPasswordExpires.getTime() - RESET_TTL_MS + RESEND_COOLDOWN_MS > Date.now()) {
    return;
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  user.resetPasswordToken = crypto.createHash("sha256").update(rawToken).digest("hex");
  user.resetPasswordExpires = new Date(Date.now() + RESET_TTL_MS);
  await user.save();

  try {
    await sendPasswordResetEmail({ to: user.email, name: user.name, resetUrl: `${env.appUrl}/reset-password?token=${rawToken}` });
  } catch (e) {
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();
    throw e;
  }
}

export async function resetPassword({ token, password }) {
  const hashed = crypto.createHash("sha256").update(token).digest("hex");
  const user = await User.findOne({ resetPasswordToken: hashed, resetPasswordExpires: { $gt: new Date() } });
  if (!user) throw badRequest("This reset link is invalid or has expired. Request a new one.");
  user.password = await bcrypt.hash(password, BCRYPT_ROUNDS);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  user.sessionVersion = (user.sessionVersion || 0) + 1;
  await user.save();
}
