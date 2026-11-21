import mongoose from "mongoose";

/** A class, batch, department or team inside an organization. */
const GroupSchema = new mongoose.Schema(
  {
    org: { type: mongoose.Schema.Types.ObjectId, ref: "Organization", required: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 300 },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

GroupSchema.index({ org: 1, name: 1 }, { unique: true });
GroupSchema.index({ members: 1 });

export default mongoose.models.Group || mongoose.model("Group", GroupSchema);
