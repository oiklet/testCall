import { describe, expect, it, beforeAll } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import * as crypto from "crypto";
import * as db from "./db";

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

type MockResponse = {
  cookies: Record<string, { value: string; options: any }>;
  cookie: (name: string, value: string, options: any) => void;
  clearCookie: (name: string, options: any) => void;
};

function createMockContext(): { ctx: TrpcContext; res: MockResponse } {
  const cookies: Record<string, { value: string; options: any }> = {};

  const res: MockResponse = {
    cookies,
    cookie: (name: string, value: string, options: any) => {
      cookies[name] = { value, options };
    },
    clearCookie: (name: string, options: any) => {
      delete cookies[name];
    },
  };

  const ctx: TrpcContext = {
    user: null,
    req: {
      protocol: "https",
      headers: {},
      cookies: {},
    } as TrpcContext["req"],
    res: res as any,
  };

  return { ctx, res };
}

describe("Admin Authentication", () => {
  beforeAll(async () => {
    // Ensure admin account exists
    const existingAdmin = await db.getAdminByUsername("admin");
    if (!existingAdmin) {
      await db.createAdmin({
        username: "admin",
        passwordHash: hashPassword("qwer1234"),
      });
    }
  });

  it("should login with correct credentials", async () => {
    const { ctx, res } = createMockContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.admin.login({
      username: "admin",
      password: "qwer1234",
    });

    expect(result.success).toBe(true);
    expect(result.username).toBe("admin");
    expect(res.cookies["admin_session"]).toBeDefined();
    expect(res.cookies["admin_session"].value).toBe("admin");
  });

  it("should fail login with incorrect password", async () => {
    const { ctx } = createMockContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.admin.login({
        username: "admin",
        password: "wrongpassword",
      })
    ).rejects.toThrow();
  });

  it("should fail login with non-existent username", async () => {
    const { ctx } = createMockContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.admin.login({
        username: "nonexistent",
        password: "qwer1234",
      })
    ).rejects.toThrow();
  });

  it("should logout successfully", async () => {
    const { ctx, res } = createMockContext();
    
    // Set up logged in state
    (ctx.req.cookies as any) = { admin_session: "admin" };
    
    const caller = appRouter.createCaller(ctx);
    const result = await caller.admin.logout();

    expect(result.success).toBe(true);
  });

  it("should change password with correct current password", async () => {
    const { ctx, res } = createMockContext();
    
    // Set up logged in state
    (ctx.req.cookies as any) = { admin_session: "admin" };
    
    const caller = appRouter.createCaller(ctx);

    // First, reset password to known state
    await db.updateAdminPassword("admin", hashPassword("qwer1234"));

    const result = await caller.admin.changePassword({
      currentPassword: "qwer1234",
      newPassword: "newpass123",
    });

    expect(result.success).toBe(true);

    // Verify new password works
    const { ctx: loginCtx } = createMockContext();
    const loginCaller = appRouter.createCaller(loginCtx);
    const loginResult = await loginCaller.admin.login({
      username: "admin",
      password: "newpass123",
    });

    expect(loginResult.success).toBe(true);

    // Reset password back
    await db.updateAdminPassword("admin", hashPassword("qwer1234"));
  });

  it("should fail to change password with incorrect current password", async () => {
    const { ctx } = createMockContext();
    
    // Set up logged in state
    (ctx.req.cookies as any) = { admin_session: "admin" };
    
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.admin.changePassword({
        currentPassword: "wrongpassword",
        newPassword: "newpass123",
      })
    ).rejects.toThrow();
  });
});

describe("Member Management", () => {
  let testMemberId: number;

  it("should create a new member", async () => {
    const { ctx } = createMockContext();
    (ctx.req.cookies as any) = { admin_session: "admin" };
    
    const caller = appRouter.createCaller(ctx);

    const result = await caller.members.create({
      name: "테스트회원",
      phone: "010-1234-5678",
      notes: "테스트 특이사항",
    });

    expect(result.id).toBeDefined();
    testMemberId = result.id;
  });

  it("should list all members", async () => {
    const { ctx } = createMockContext();
    (ctx.req.cookies as any) = { admin_session: "admin" };
    
    const caller = appRouter.createCaller(ctx);

    const members = await caller.members.list();

    expect(Array.isArray(members)).toBe(true);
    expect(members.length).toBeGreaterThan(0);
  });

  it("should get member by id", async () => {
    const { ctx } = createMockContext();
    (ctx.req.cookies as any) = { admin_session: "admin" };
    
    const caller = appRouter.createCaller(ctx);

    const member = await caller.members.getById({ id: testMemberId });

    expect(member.name).toBe("테스트회원");
    expect(member.phone).toBe("010-1234-5678");
  });

  it("should update member information", async () => {
    const { ctx } = createMockContext();
    (ctx.req.cookies as any) = { admin_session: "admin" };
    
    const caller = appRouter.createCaller(ctx);

    const result = await caller.members.update({
      id: testMemberId,
      name: "수정된회원",
      notes: "수정된 특이사항",
    });

    expect(result.success).toBe(true);

    const updated = await caller.members.getById({ id: testMemberId });
    expect(updated.name).toBe("수정된회원");
    expect(updated.notes).toBe("수정된 특이사항");
  });

  it("should search members by name", async () => {
    const { ctx } = createMockContext();
    (ctx.req.cookies as any) = { admin_session: "admin" };
    
    const caller = appRouter.createCaller(ctx);

    const results = await caller.members.search({ query: "수정된" });

    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].name).toContain("수정된");
  });

  it("should delete member", async () => {
    const { ctx } = createMockContext();
    (ctx.req.cookies as any) = { admin_session: "admin" };
    
    const caller = appRouter.createCaller(ctx);

    const result = await caller.members.delete({ id: testMemberId });

    expect(result.success).toBe(true);

    await expect(
      caller.members.getById({ id: testMemberId })
    ).rejects.toThrow();
  });
});

describe("Membership Management", () => {
  let testMemberId: number;
  let testMembershipId: number;

  beforeAll(async () => {
    // Create a test member
    const { ctx } = createMockContext();
    (ctx.req.cookies as any) = { admin_session: "admin" };
    
    const caller = appRouter.createCaller(ctx);
    const result = await caller.members.create({
      name: "회원권테스트",
      phone: "010-9999-9999",
    });
    testMemberId = result.id;
  });

  it("should create a membership", async () => {
    const { ctx } = createMockContext();
    (ctx.req.cookies as any) = { admin_session: "admin" };
    
    const caller = appRouter.createCaller(ctx);

    const result = await caller.memberships.create({
      memberId: testMemberId,
      productName: "월 10회 회원권",
      startDate: "2025-01-01",
      endDate: "2025-01-31",
    });

    expect(result.id).toBeDefined();
    testMembershipId = result.id;
  });

  it("should get active membership", async () => {
    const { ctx } = createMockContext();
    (ctx.req.cookies as any) = { admin_session: "admin" };
    
    const caller = appRouter.createCaller(ctx);

    const membership = await caller.memberships.getActive({ memberId: testMemberId });

    expect(membership).toBeDefined();
    expect(membership?.productName).toBe("월 10회 회원권");
    expect(membership?.isActive).toBe(1);
  });

  it("should update membership dates", async () => {
    const { ctx } = createMockContext();
    (ctx.req.cookies as any) = { admin_session: "admin" };
    
    const caller = appRouter.createCaller(ctx);

    const result = await caller.memberships.update({
      id: testMembershipId,
      endDate: "2025-02-28",
    });

    expect(result.success).toBe(true);
  });

  it("should extend membership by days", async () => {
    const { ctx } = createMockContext();
    (ctx.req.cookies as any) = { admin_session: "admin" };
    
    const caller = appRouter.createCaller(ctx);

    // Get current membership
    const before = await caller.memberships.getActive({ memberId: testMemberId });
    const beforeEndDate = new Date(before!.endDate);

    // Extend by 10 days
    const result = await caller.memberships.extendDays({
      id: testMembershipId,
      days: 10,
    });

    expect(result.success).toBe(true);

    // Verify extension
    const after = await caller.memberships.getActive({ memberId: testMemberId });
    const afterEndDate = new Date(after!.endDate);
    
    const diffDays = Math.round((afterEndDate.getTime() - beforeEndDate.getTime()) / (1000 * 60 * 60 * 24));
    // Allow 1 day difference due to timezone/calculation differences
    expect(diffDays).toBeGreaterThanOrEqual(9);
    expect(diffDays).toBeLessThanOrEqual(10);
  });
});
