import mongoose from "mongoose";

const InviteSchema = new mongoose.Schema(
  {
    org: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    role: { type: String, enum: ["admin", "instructor", "member"], default: "member" },
    groups: [{ type: mongoose.Schema.Types.ObjectId, ref: "Group" }],
    // SHA-256 of the token in the emailed link
    tokenHash: { type: String, required: true, unique: true, select: false },
    invitedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    expiresAt: { type: Date, required: true },
    acceptedAt: Date,
  },
  { timestamps: true }
);

InviteSchema.index({ org: 1, email: 1 });

export default mongoose.models.Invite || mongoose.model("Invite", InviteSchema);
