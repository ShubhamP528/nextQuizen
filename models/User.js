import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    // Bumped on password change/reset or "sign out everywhere" to invalidate existing sessions
    sessionVersion: { type: Number, default: 0 },
    // The organization the user last worked in (null = personal space)
    activeOrg: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", default: null },
    // SHA-256 hash of the password-reset token (the raw token is only emailed)
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
    lastLoginAt: Date,
  },
  { timestamps: true }
);

export default mongoose.models.User || mongoose.model("User", UserSchema);
