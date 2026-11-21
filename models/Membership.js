import mongoose from "mongoose";

const MembershipSchema = new mongoose.Schema(
  {
    org: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    role: {
      type: String,
      enum: ["owner", "admin", "instructor", "member"],
      default: "member",
    },
    // Optional identifier inside the org: roll number, employee ID…
    externalId: { type: String, trim: true, maxlength: 60 },
  },
  { timestamps: true }
);

MembershipSchema.index({ org: 1, user: 1 }, { unique: true });
MembershipSchema.index({ user: 1 });

export default mongoose.models.Membership || mongoose.model("Membership", MembershipSchema);
