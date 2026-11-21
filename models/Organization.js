import mongoose from "mongoose";

const OrganizationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true },
    type: {
      type: String,
      enum: ["school", "college", "company", "other"],
      default: "other",
    },
    // Short code people can enter to join as a member (e.g. shared in class)
    joinCode: { type: String, required: true, unique: true },
    joinEnabled: { type: Boolean, default: true },
    // Optional: only allow sign-ups via join code from these email domains (e.g. "acme.com")
    allowedDomains: [{ type: String, lowercase: true, trim: true }],
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

export default mongoose.models.Organization ||
  mongoose.model("Organization", OrganizationSchema);
