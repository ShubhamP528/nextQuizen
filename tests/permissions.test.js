import { describe, expect, it } from "vitest";
import { assignableRoles, atLeast, can } from "@/lib/permissions";
import { roleLabel, termsFor } from "@/lib/terminology";

describe("permissions", () => {
  it("orders roles", () => {
    expect(atLeast("owner", "admin")).toBe(true);
    expect(atLeast("instructor", "admin")).toBe(false);
    expect(atLeast(undefined, "member")).toBe(false);
  });

  it("only lets staff create assessments", () => {
    expect(can("member", "assessment:create")).toBe(false);
    expect(can("instructor", "assessment:create")).toBe(true);
  });

  it("keeps member management to admins", () => {
    expect(can("instructor", "members:manage")).toBe(false);
    expect(can("admin", "members:manage")).toBe(true);
  });

  it("throws on unknown permissions so typos fail loudly", () => {
    expect(() => can("owner", "nope")).toThrow();
  });

  it("stops admins from creating other admins", () => {
    expect(assignableRoles("admin")).not.toContain("admin");
    expect(assignableRoles("owner")).toContain("admin");
    expect(assignableRoles("member")).toEqual([]);
  });
});

describe("terminology", () => {
  it("speaks each organization's language", () => {
    expect(termsFor("school").group).toBe("Class");
    expect(termsFor("company").member).toBe("Employee");
    expect(roleLabel("instructor", "school")).toBe("Teacher");
    expect(termsFor("unknown").assessment).toBe("Quiz");
  });
});
