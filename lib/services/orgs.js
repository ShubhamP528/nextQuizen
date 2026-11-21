import "server-only";
import crypto from "crypto";
import mongoose from "mongoose";
import Organization from "@/models/Organization";
import Membership from "@/models/Membership";
import Group from "@/models/Group";
import Invite from "@/models/Invite";
import User from "@/models/User";
import { badRequest, conflict, forbidden, notFound } from "../errors";
import { assignableRoles, atLeast } from "../permissions";
import { env } from "../env";
import { sendInviteEmail } from "../mailer";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I
const INVITE_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

export function generateJoinCode(length = 8) {
  const bytes = crypto.randomBytes(length);
  return Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
}

export const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

function slugify(name) {
  const base = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `${base || "org"}-${crypto.randomBytes(3).toString("hex")}`;
}

const oid = (id) => new mongoose.Types.ObjectId(String(id));

// ---------- Organizations ----------

export async function createOrganization(ctx, { name, type }) {
  const org = await Organization.create({
    name,
    type,
    slug: slugify(name),
    joinCode: generateJoinCode(),
    owner: ctx.user.id,
  });
  await Membership.create({ org: org._id, user: ctx.user.id, role: "owner" });
  await User.updateOne({ _id: ctx.user.id }, { activeOrg: org._id });
  return org;
}

export async function listMyOrganizations(userId) {
  const memberships = await Membership.find({ user: userId }).populate("org", "name type").lean();
  return memberships
    .filter((m) => m.org)
    .map((m) => ({ id: String(m.org._id), name: m.org.name, type: m.org.type, role: m.role }));
}

export async function switchOrganization(ctx, orgId) {
  if (orgId === null) {
    await User.updateOne({ _id: ctx.user.id }, { activeOrg: null });
    return;
  }
  if (!mongoose.isValidObjectId(orgId)) throw notFound("Organization not found");
  const membership = await Membership.exists({ user: ctx.user.id, org: orgId });
  if (!membership) throw forbidden("You're not a member of that organization");
  await User.updateOne({ _id: ctx.user.id }, { activeOrg: orgId });
}

export async function getOrganization(orgId) {
  return Organization.findById(orgId).lean();
}

export async function updateOrganization(ctx, data) {
  const org = await Organization.findByIdAndUpdate(ctx.org.id, data, { new: true }).lean();
  if (!org) throw notFound("Organization not found");
  return org;
}

export async function regenerateJoinCode(ctx) {
  const org = await Organization.findByIdAndUpdate(
    ctx.org.id,
    { joinCode: generateJoinCode() },
    { new: true }
  ).lean();
  return org.joinCode;
}

export async function joinByCode(ctx, code) {
  const org = await Organization.findOne({ joinCode: code.toUpperCase() }).lean();
  if (!org || !org.joinEnabled) throw notFound("That join code doesn't match any organization. Check it and try again.");

  if (org.allowedDomains?.length) {
    const domain = ctx.user.email.split("@")[1];
    if (!org.allowedDomains.includes(domain)) {
      throw forbidden(`${org.name} only accepts ${org.allowedDomains.map((d) => "@" + d).join(", ")} email addresses`);
    }
  }

  await Membership.updateOne(
    { org: org._id, user: ctx.user.id },
    { $setOnInsert: { role: "member" } },
    { upsert: true }
  );
  await User.updateOne({ _id: ctx.user.id }, { activeOrg: org._id });
  return org;
}

export async function leaveOrganization(ctx) {
  if (ctx.role === "owner") throw badRequest("Owners can't leave. Transfer ownership or delete the organization first.");
  await Membership.deleteOne({ org: ctx.org.id, user: ctx.user.id });
  await Group.updateMany({ org: ctx.org.id }, { $pull: { members: oid(ctx.user.id) } });
  await User.updateOne({ _id: ctx.user.id }, { activeOrg: null });
}

// ---------- Members ----------

export async function listMembers(orgId, { search = "", role } = {}) {
  const filter = { org: orgId };
  if (role) filter.role = role;
  const memberships = await Membership.find(filter).populate("user", "name email lastLoginAt").sort({ createdAt: 1 }).lean();
  const groups = await Group.find({ org: orgId }).select("name members").lean();

  const q = search.trim().toLowerCase();
  return memberships
    .filter((m) => m.user)
    .filter((m) => !q || m.user.name.toLowerCase().includes(q) || m.user.email.includes(q) || m.externalId?.toLowerCase().includes(q))
    .map((m) => ({
      id: String(m._id),
      userId: String(m.user._id),
      name: m.user.name,
      email: m.user.email,
      role: m.role,
      externalId: m.externalId || "",
      joinedAt: m.createdAt,
      lastLoginAt: m.user.lastLoginAt || null,
      groups: groups
        .filter((g) => g.members.some((u) => String(u) === String(m.user._id)))
        .map((g) => ({ id: String(g._id), name: g.name })),
    }));
}

async function loadTargetMembership(ctx, membershipId) {
  if (!mongoose.isValidObjectId(membershipId)) throw notFound("Member not found");
  const target = await Membership.findOne({ _id: membershipId, org: ctx.org.id });
  if (!target) throw notFound("Member not found");
  if (String(target.user) === ctx.user.id) throw badRequest("You can't change your own role or remove yourself here");
  if (target.role === "owner") throw forbidden("The owner can't be changed");
  // Admins can only manage people below them
  if (ctx.role !== "owner" && atLeast(target.role, "admin")) throw forbidden("Only the owner can manage admins");
  return target;
}

export async function updateMember(ctx, membershipId, { role, externalId }) {
  const target = await loadTargetMembership(ctx, membershipId);
  if (role) {
    if (!assignableRoles(ctx.role).includes(role)) throw forbidden("You can't assign that role");
    target.role = role;
  }
  if (externalId !== undefined) target.externalId = externalId;
  await target.save();
  return target;
}

export async function removeMember(ctx, membershipId) {
  const target = await loadTargetMembership(ctx, membershipId);
  await target.deleteOne();
  await Group.updateMany({ org: ctx.org.id }, { $pull: { members: target.user } });
  await User.updateOne({ _id: target.user, activeOrg: ctx.org.id }, { activeOrg: null });
}

// ---------- Invites ----------

export async function createInvites(ctx, { emails, role, groups }) {
  if (!assignableRoles(ctx.role).includes(role)) throw forbidden("You can't invite people with that role");

  const validGroups = groups.length
    ? (await Group.find({ _id: { $in: groups }, org: ctx.org.id }).select("_id").lean()).map((g) => g._id)
    : [];

  const unique = [...new Set(emails)];
  const existingUsers = await User.find({ email: { $in: unique } }).select("_id email").lean();
  const existingMembers = new Set(
    (await Membership.find({ org: ctx.org.id, user: { $in: existingUsers.map((u) => u._id) } }).populate("user", "email").lean())
      .map((m) => m.user?.email)
  );

  const org = await Organization.findById(ctx.org.id).lean();
  const results = { invited: [], skipped: [] };

  for (const email of unique) {
    if (existingMembers.has(email)) {
      results.skipped.push({ email, reason: "Already a member" });
      continue;
    }
    const token = crypto.randomBytes(32).toString("hex");
    // Replace any pending invite for the same email
    await Invite.deleteMany({ org: ctx.org.id, email, acceptedAt: null });
    await Invite.create({
      org: ctx.org.id,
      email,
      role,
      groups: validGroups,
      tokenHash: hashToken(token),
      invitedBy: ctx.user.id,
      expiresAt: new Date(Date.now() + INVITE_TTL_MS),
    });
    try {
      await sendInviteEmail({
        to: email,
        orgName: org.name,
        inviterName: ctx.user.name,
        url: `${env.appUrl}/invite/${token}`,
      });
      results.invited.push(email);
    } catch (e) {
      console.error("Invite email failed", email, e);
      results.skipped.push({ email, reason: "Email could not be sent" });
    }
  }
  return results;
}

export async function listPendingInvites(orgId) {
  const invites = await Invite.find({ org: orgId, acceptedAt: null, expiresAt: { $gt: new Date() } })
    .sort({ createdAt: -1 })
    .lean();
  return invites.map((i) => ({ id: String(i._id), email: i.email, role: i.role, expiresAt: i.expiresAt, createdAt: i.createdAt }));
}

export async function revokeInvite(ctx, inviteId) {
  if (!mongoose.isValidObjectId(inviteId)) throw notFound("Invite not found");
  const res = await Invite.deleteOne({ _id: inviteId, org: ctx.org.id, acceptedAt: null });
  if (!res.deletedCount) throw notFound("Invite not found");
}

/** Public preview of an invite (for the accept page). */
export async function previewInvite(token) {
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  const invite = await Invite.findOne({ tokenHash: hashToken(token) }).populate("org", "name type").lean();
  if (!invite || !invite.org) return null;
  return {
    email: invite.email,
    role: invite.role,
    orgName: invite.org.name,
    orgType: invite.org.type,
    expired: invite.expiresAt < new Date(),
    accepted: !!invite.acceptedAt,
  };
}

export async function acceptInvite(ctx, token) {
  const invite = await Invite.findOne({ tokenHash: hashToken(token) });
  if (!invite || invite.acceptedAt) throw notFound("This invite is no longer valid");
  if (invite.expiresAt < new Date()) throw badRequest("This invite has expired. Ask for a new one.");
  if (invite.email !== ctx.user.email) {
    throw forbidden(`This invite was sent to ${invite.email}. Sign in with that email to accept it.`);
  }

  const existing = await Membership.findOne({ org: invite.org, user: ctx.user.id });
  if (!existing) {
    await Membership.create({ org: invite.org, user: ctx.user.id, role: invite.role });
  } else if (!atLeast(existing.role, invite.role)) {
    existing.role = invite.role;
    await existing.save();
  }
  if (invite.groups.length) {
    await Group.updateMany({ _id: { $in: invite.groups }, org: invite.org }, { $addToSet: { members: oid(ctx.user.id) } });
  }
  invite.acceptedAt = new Date();
  await invite.save();
  await User.updateOne({ _id: ctx.user.id }, { activeOrg: invite.org });
  return invite.org;
}

// ---------- Groups ----------

export async function listGroups(orgId) {
  const groups = await Group.find({ org: orgId }).sort({ name: 1 }).lean();
  return groups.map((g) => ({
    id: String(g._id),
    name: g.name,
    description: g.description || "",
    memberCount: g.members.length,
    memberIds: g.members.map(String),
  }));
}

async function filterOrgMembers(orgId, userIds = []) {
  if (!userIds.length) return [];
  const ms = await Membership.find({ org: orgId, user: { $in: userIds } }).select("user").lean();
  return ms.map((m) => m.user);
}

export async function createGroup(ctx, { name, description, members = [] }) {
  if (await Group.exists({ org: ctx.org.id, name })) throw conflict(`A ${ctx.terms.group.toLowerCase()} with that name already exists`);
  const group = await Group.create({
    org: ctx.org.id,
    name,
    description,
    members: await filterOrgMembers(ctx.org.id, members),
    createdBy: ctx.user.id,
  });
  return group;
}

export async function updateGroup(ctx, groupId, { name, description, members }) {
  if (!mongoose.isValidObjectId(groupId)) throw notFound("Group not found");
  const group = await Group.findOne({ _id: groupId, org: ctx.org.id });
  if (!group) throw notFound("Group not found");
  if (name && name !== group.name && (await Group.exists({ org: ctx.org.id, name }))) {
    throw conflict(`A ${ctx.terms.group.toLowerCase()} with that name already exists`);
  }
  if (name) group.name = name;
  if (description !== undefined) group.description = description;
  if (members) group.members = await filterOrgMembers(ctx.org.id, members);
  await group.save();
  return group;
}

export async function deleteGroup(ctx, groupId) {
  if (!mongoose.isValidObjectId(groupId)) throw notFound("Group not found");
  const res = await Group.deleteOne({ _id: groupId, org: ctx.org.id });
  if (!res.deletedCount) throw notFound("Group not found");
}
