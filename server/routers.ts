import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import * as db from "./db";
import * as crypto from "crypto";

// Helper function to hash password
function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

// Admin authentication procedure
const adminProcedure = publicProcedure.use(async ({ ctx, next }) => {
  const adminUsername = ctx.req.cookies?.["admin_session"];
  if (!adminUsername) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Not authenticated" });
  }
  const admin = await db.getAdminByUsername(adminUsername);
  if (!admin) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid session" });
  }
  return next({ ctx: { ...ctx, admin } });
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  admin: router({
    login: publicProcedure
      .input(z.object({
        username: z.string(),
        password: z.string(),
      }))
      .mutation(async ({ input, ctx }) => {
        const admin = await db.getAdminByUsername(input.username);
        if (!admin) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid credentials" });
        }
        const passwordHash = hashPassword(input.password);
        if (admin.passwordHash !== passwordHash) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid credentials" });
        }
        // Set session cookie
        ctx.res.cookie("admin_session", admin.username, {
          httpOnly: true,
          secure: true,
          sameSite: "none",
          maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
          path: "/",
        });
        return { success: true, username: admin.username };
      }),

    logout: publicProcedure.mutation(({ ctx }) => {
      ctx.res.clearCookie("admin_session", {
        httpOnly: true,
        secure: true,
        sameSite: "none",
        path: "/",
        maxAge: -1,
      });
      return { success: true };
    }),

    me: publicProcedure.query(async ({ ctx }) => {
      const adminUsername = ctx.req.cookies?.["admin_session"];
      if (!adminUsername) {
        return null;
      }
      const admin = await db.getAdminByUsername(adminUsername);
      if (!admin) {
        return null;
      }
      return { username: admin.username };
    }),

    changePassword: adminProcedure
      .input(z.object({
        currentPassword: z.string(),
        newPassword: z.string().min(4),
      }))
      .mutation(async ({ input, ctx }) => {
        const currentHash = hashPassword(input.currentPassword);
        if (ctx.admin.passwordHash !== currentHash) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Current password is incorrect" });
        }
        const newHash = hashPassword(input.newPassword);
        await db.updateAdminPassword(ctx.admin.username, newHash);
        return { success: true };
      }),

    changeUsername: adminProcedure
      .input(z.object({
        newUsername: z.string().min(3),
      }))
      .mutation(async ({ input, ctx }) => {
        const existing = await db.getAdminByUsername(input.newUsername);
        if (existing) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Username already exists" });
        }
        await db.updateAdminUsername(ctx.admin.username, input.newUsername);
        // Update session cookie
        ctx.res.cookie("admin_session", input.newUsername, {
          httpOnly: true,
          secure: true,
          sameSite: "none",
          maxAge: 7 * 24 * 60 * 60 * 1000,
          path: "/",
        });
        return { success: true, username: input.newUsername };
      }),
  }),

  members: router({
    list: adminProcedure.query(async () => {
      return await db.getAllMembers();
    }),

    listWithMemberships: adminProcedure.query(async () => {
      const members = await db.getAllMembers();
      const membersWithMemberships = await Promise.all(
        members.map(async (member) => {
          const membership = await db.getActiveMembershipByMemberId(member.id);
          return { ...member, membership };
        })
      );
      return membersWithMemberships;
    }),

    search: adminProcedure
      .input(z.object({ query: z.string() }))
      .query(async ({ input }) => {
        return await db.searchMembers(input.query);
      }),

    getById: adminProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const member = await db.getMemberById(input.id);
        if (!member) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Member not found" });
        }
        return member;
      }),

    create: adminProcedure
      .input(z.object({
        name: z.string(),
        phone: z.string(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const id = await db.createMember({
          name: input.name,
          phone: input.phone,
          notes: input.notes || null,
        });
        return { id };
      }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().optional(),
        phone: z.string().optional(),
        notes: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        
        // 기존 회원 정보 조회
        const database = await db.getDb();
        if (database) {
          const { members, activityLogs } = await import('../drizzle/schema');
          const { eq } = await import('drizzle-orm');
          const result = await database.select().from(members).where(eq(members.id, id)).limit(1);
          const oldMember = result.length > 0 ? result[0] : null;
          
          if (oldMember) {
            // 변경된 필드 찾기
            const changes: string[] = [];
            if (data.name && data.name !== oldMember.name) {
              changes.push(`이름: ${oldMember.name} → ${data.name}`);
            }
            if (data.phone && data.phone !== oldMember.phone) {
              changes.push(`전화번호: ${oldMember.phone} → ${data.phone}`);
            }
            if (data.notes !== undefined && data.notes !== oldMember.notes) {
              changes.push(`메모 변경`);
            }
            
            // 변경사항이 있으면 로그 기록
            if (changes.length > 0) {
              await database.insert(activityLogs).values({
                action: 'update',
                entityType: 'member',
                entityId: id,
                entityName: data.name || oldMember.name,
                changes: changes.join(', '),
                performedBy: 'admin',
              });
            }
          }
        }
        
        await db.updateMember(id, data);
        return { success: true };
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteMember(input.id);
        return { success: true };
      }),
  }),

  memberships: router({
    getByMemberId: adminProcedure
      .input(z.object({ memberId: z.number() }))
      .query(async ({ input }) => {
        return await db.getMembershipsByMemberId(input.memberId);
      }),

    getActive: adminProcedure
      .input(z.object({ memberId: z.number() }))
      .query(async ({ input }) => {
        return await db.getActiveMembershipByMemberId(input.memberId);
      }),

    create: adminProcedure
      .input(z.object({
        memberId: z.number(),
        productName: z.string(),
        startDate: z.string(),
        endDate: z.string(),
      }))
      .mutation(async ({ input }) => {
        // Deactivate all existing memberships
        await db.deactivateAllMemberships(input.memberId);
        // Create new active membership
        const id = await db.createMembership({
          memberId: input.memberId,
          productName: input.productName,
          startDate: input.startDate,
          endDate: input.endDate,
          isActive: 1,
        });
        return { id };
      }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        productName: z.string().optional(),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        
        // 종료일이 변경된 경우 연장 이력 기록
        if (input.endDate) {
          const database = await db.getDb();
          if (database) {
            const { memberships, membershipExtensions } = await import('../drizzle/schema');
            const { eq } = await import('drizzle-orm');
            const result = await database.select().from(memberships).where(eq(memberships.id, id)).limit(1);
            const membership = result.length > 0 ? result[0] : null;
            
            if (membership && membership.endDate !== input.endDate) {
              // 연장 일수 계산
              const oldEndDate = new Date(membership.endDate);
              const newEndDate = new Date(input.endDate);
              const daysDiff = Math.ceil((newEndDate.getTime() - oldEndDate.getTime()) / (1000 * 60 * 60 * 24));
              
              // 연장 이력 기록 (연장 또는 단축일 경우에만)
              if (daysDiff !== 0) {
                await database.insert(membershipExtensions).values({
                  memberId: membership.memberId,
                  membershipId: membership.id,
                  productId: membership.productId,
                  productName: membership.productName,
                  extensionDays: daysDiff, // 음수도 그대로 저장
                  price: 0,
                  previousEndDate: membership.endDate,
                  newEndDate: input.endDate,
                });
              }
            }
          }
        }
        
        await db.updateMembership(id, data);
        return { success: true };
      }),

    extendDays: adminProcedure
      .input(z.object({
        id: z.number(),
        days: z.number(),
      }))
      .mutation(async ({ input }) => {
        console.log('[extendDays] Input:', input);
        const database = await db.getDb();
        if (!database) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });
        const { memberships } = await import('../drizzle/schema');
        const { eq } = await import('drizzle-orm');
        const result = await database.select().from(memberships).where(eq(memberships.id, input.id)).limit(1);
        const membership = result.length > 0 ? result[0] : null;
        console.log('[extendDays] Found membership:', membership);
        if (!membership) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Membership not found" });
        }
        console.log('[extendDays] Current endDate:', membership.endDate, 'Type:', typeof membership.endDate);
        
        // 만료된 회원의 경우 오늘 날짜 기준으로 연장
        const today = new Date();
        const currentEndDate = new Date(membership.endDate);
        const isExpired = currentEndDate < today;
        
        console.log('[extendDays] Today:', today, 'Current endDate:', currentEndDate, 'IsExpired:', isExpired);
        
        let baseDate;
        if (isExpired) {
          // 만료된 경우 오늘 날짜를 기준으로
          baseDate = new Date(today);
          console.log('[extendDays] Using today as base date (expired membership)');
        } else {
          // 만료되지 않은 경우 기존 종료일을 기준으로
          baseDate = new Date(currentEndDate);
          console.log('[extendDays] Using current endDate as base date (active membership)');
        }
        
        baseDate.setDate(baseDate.getDate() + input.days);
        console.log('[extendDays] After adding days:', baseDate);
        
        const year = baseDate.getFullYear();
        const month = String(baseDate.getMonth() + 1).padStart(2, '0');
        const day = String(baseDate.getDate()).padStart(2, '0');
        const newEndDate = `${year}-${month}-${day}`;
        console.log('[extendDays] New endDate to save:', newEndDate);
        
        // 회원권 연장 이력 기록
        const { membershipExtensions } = await import('../drizzle/schema');
        await database.insert(membershipExtensions).values({
          memberId: membership.memberId,
          membershipId: membership.id,
          productId: membership.productId,
          productName: membership.productName,
          extensionDays: input.days,
          price: 0, // 가격 정보가 없으므로 0으로 설정
          previousEndDate: membership.endDate,
          newEndDate: newEndDate,
        });
        
        await db.updateMembership(input.id, {
          endDate: newEndDate,
        });
        return { success: true };
      }),

    toggleStatus: adminProcedure
      .input(z.object({
        id: z.number(),
        status: z.enum(["active", "on_hold"]),
      }))
      .mutation(async ({ input }) => {
        const database = await db.getDb();
        if (!database) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });
        const { memberships } = await import('../drizzle/schema');
        const { eq } = await import('drizzle-orm');
        const result = await database.select().from(memberships).where(eq(memberships.id, input.id)).limit(1);
        const membership = result.length > 0 ? result[0] : null;
        if (!membership) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Membership not found" });
        }

        if (input.status === "on_hold") {
          // Calculate remaining days and store them
          const today = new Date();
          const endDate = new Date(membership.endDate);
          const daysRemaining = Math.ceil((endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
          await db.toggleMembershipStatus(input.id, "on_hold", daysRemaining > 0 ? daysRemaining : 0);
        } else {
          // Reactivate: set new end date = today + holdDaysRemaining
          if (membership.holdDaysRemaining && membership.holdDaysRemaining > 0) {
            const today = new Date();
            today.setDate(today.getDate() + membership.holdDaysRemaining);
            await db.updateMembership(input.id, {
              endDate: today.toISOString().split('T')[0],
              status: "active",
              holdDaysRemaining: null,
            });
          } else {
            await db.toggleMembershipStatus(input.id, "active", undefined);
          }
        }
        return { success: true };
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteMembership(input.id);
        return { success: true };
      }),
  }),

  instructors: router({
    list: adminProcedure.query(async () => {
      return await db.getAllInstructors();
    }),

    getById: adminProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const instructor = await db.getInstructorById(input.id);
        if (!instructor) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Instructor not found" });
        }
        return instructor;
      }),

    create: adminProcedure
      .input(z.object({
        name: z.string(),
        phone: z.string(),
      }))
      .mutation(async ({ input }) => {
        const id = await db.createInstructor(input);
        return { id };
      }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().optional(),
        phone: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await db.updateInstructor(id, data);
        return { success: true };
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteInstructor(input.id);
        return { success: true };
      }),
  }),

  membershipProducts: router({ 
    list: adminProcedure.query(async () => {
      return await db.getAllMembershipProducts();
    }),

    getById: adminProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const product = await db.getMembershipProductById(input.id);
        if (!product) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Product not found" });
        }
        return product;
      }),

    create: adminProcedure
      .input(z.object({
        name: z.string(),
        durationDays: z.number(),
        price: z.number(),
        originalPrice: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        const id = await db.createMembershipProduct(input);
        return { id };
      }),

    update: adminProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().optional(),
        durationDays: z.number().optional(),
        price: z.number().optional(),
        originalPrice: z.number().optional(),
      }))
      .mutation(async ({ input }) => {
        const { id, ...data } = input;
        await db.updateMembershipProduct(id, data);
        return { success: true };
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteMembershipProduct(input.id);
        return { success: true };
      }),
  }),

  instructorSchedules: router({
    getByInstructorId: adminProcedure
      .input(z.object({ instructorId: z.number() }))
      .query(async ({ input }) => {
        return await db.getInstructorSchedulesByInstructorId(input.instructorId);
      }),

    get: adminProcedure
      .input(z.object({
        instructorId: z.number(),
        year: z.number(),
        month: z.number(),
      }))
      .query(async ({ input }) => {
        return await db.getInstructorSchedule(input.instructorId, input.year, input.month);
      }),

    createOrUpdate: adminProcedure
      .input(z.object({
        instructorId: z.number(),
        year: z.number(),
        month: z.number(),
        workDates: z.array(z.number()),
        workHours: z.string().optional(),
        classContent: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const existing = await db.getInstructorSchedule(input.instructorId, input.year, input.month);
        const workDatesJson = JSON.stringify(input.workDates);
        
        if (existing) {
          await db.updateInstructorSchedule(existing.id, {
            workDates: workDatesJson,
            workHours: input.workHours,
            classContent: input.classContent,
          });
          return { id: existing.id };
        } else {
          const id = await db.createInstructorSchedule({
            instructorId: input.instructorId,
            year: input.year,
            month: input.month,
            workDates: workDatesJson,
            workHours: input.workHours,
            classContent: input.classContent,
          });
          return { id };
        }
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        await db.deleteInstructorSchedule(input.id);
        return { success: true };
      }),
  }),

  dashboard: router({
    stats: adminProcedure.query(async () => {
      const database = await db.getDb();
      if (!database) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });
      
      const { members, memberships } = await import('../drizzle/schema');
      const { eq, and, gte, lte, sql } = await import('drizzle-orm');
      
      const today = new Date();
      const sevenDaysFromNow = new Date(today);
      sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);
      
      const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
      const sevenDaysStr = `${sevenDaysFromNow.getFullYear()}-${String(sevenDaysFromNow.getMonth() + 1).padStart(2, '0')}-${String(sevenDaysFromNow.getDate()).padStart(2, '0')}`;
      
      // 전체 회원 수
      const totalMembersResult = await database.select({ count: sql<number>`count(*)` }).from(members);
      const totalMembers = totalMembersResult[0]?.count || 0;
      
      // 활성 회원 수 (종료일 >= 오늘 && status = 'active')
      const activeMembersResult = await database
        .select({ count: sql<number>`count(*)` })
        .from(memberships)
        .where(and(
          eq(memberships.isActive, 1),
          eq(memberships.status, 'active'),
          gte(memberships.endDate, todayStr)
        ));
      const activeMembers = activeMembersResult[0]?.count || 0;
      
      // 만료 회원 수 (종료일 < 오늘)
      const expiredMembersResult = await database
        .select({ count: sql<number>`count(*)` })
        .from(memberships)
        .where(and(
          eq(memberships.isActive, 1),
          sql`${memberships.endDate} < ${todayStr}`
        ));
      const expiredMembers = expiredMembersResult[0]?.count || 0;
      
      // 임박 회원 수 (오늘 <= 종료일 <= 7일 후 && status = 'active')
      const expiringMembersResult = await database
        .select({ count: sql<number>`count(*)` })
        .from(memberships)
        .where(and(
          eq(memberships.isActive, 1),
          eq(memberships.status, 'active'),
          gte(memberships.endDate, todayStr),
          lte(memberships.endDate, sevenDaysStr)
        ));
      const expiringMembers = expiringMembersResult[0]?.count || 0;
      
      // 홀딩 회원 수 (status = 'on_hold')
      const onHoldMembersResult = await database
        .select({ count: sql<number>`count(*)` })
        .from(memberships)
        .where(and(
          eq(memberships.isActive, 1),
          eq(memberships.status, 'on_hold')
        ));
      const onHoldMembers = onHoldMembersResult[0]?.count || 0;
      
      // 이번 달 신규 등록 수 (registeredDate가 이번 달)
      const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      const lastDayOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      const firstDayStr = `${firstDayOfMonth.getFullYear()}-${String(firstDayOfMonth.getMonth() + 1).padStart(2, '0')}-${String(firstDayOfMonth.getDate()).padStart(2, '0')}`;
      const lastDayStr = `${lastDayOfMonth.getFullYear()}-${String(lastDayOfMonth.getMonth() + 1).padStart(2, '0')}-${String(lastDayOfMonth.getDate()).padStart(2, '0')}`;
      
      const newMembersThisMonthResult = await database
        .select({ count: sql<number>`count(*)` })
        .from(members)
        .where(and(
          gte(members.registeredDate, firstDayStr),
          lte(members.registeredDate, lastDayStr)
        ));
      const newMembersThisMonth = newMembersThisMonthResult[0]?.count || 0;
      
      // 이번 달 연장 건수 (      // 이번 달 연장 건수 (동일 회원이 여러 번 수정해도 1건으로 카운트)
      const { membershipExtensions } = await import('../drizzle/schema');
      const firstDayTimestamp = firstDayOfMonth.getTime();
      const lastDayTimestamp = lastDayOfMonth.getTime();
      const extensionsThisMonthResult = await database
        .select({ count: sql<number>`COUNT(DISTINCT ${membershipExtensions.memberId})` })
        .from(membershipExtensions)
        .where(and(
          sql`UNIX_TIMESTAMP(${membershipExtensions.createdAt}) >= ${firstDayTimestamp / 1000}`,
          sql`UNIX_TIMESTAMP(${membershipExtensions.createdAt}) <= ${lastDayTimestamp / 1000}`
        ));
      const extensionsThisMonth = extensionsThisMonthResult[0]?.count || 0;      
      return {
        totalMembers,
        activeMembers,
        expiredMembers,
        expiringMembers,
        onHoldMembers,
        newMembersThisMonth,
        extensionsThisMonth,
      };
    }),

    extensionHistory: adminProcedure
      .input(z.object({ memberId: z.number().optional() }))
      .query(async ({ input }) => {
        const database = await db.getDb();
        if (!database) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });
        
        const { membershipExtensions, members } = await import('../drizzle/schema');
        const { eq, desc, sql } = await import('drizzle-orm');
        
        // 회원별 최신 연장 이력만 조회
        const subquery = database
          .select({
            memberId: membershipExtensions.memberId,
            maxCreatedAt: sql<string>`MAX(${membershipExtensions.createdAt})`.as('maxCreatedAt'),
          })
          .from(membershipExtensions)
          .groupBy(membershipExtensions.memberId)
          .as('latest');
        
        let query = database
          .select({
            id: membershipExtensions.id,
            memberId: membershipExtensions.memberId,
            memberName: members.name,
            productName: membershipExtensions.productName,
            extensionDays: membershipExtensions.extensionDays,
            price: membershipExtensions.price,
            previousEndDate: membershipExtensions.previousEndDate,
            newEndDate: membershipExtensions.newEndDate,
            createdAt: membershipExtensions.createdAt,
          })
          .from(membershipExtensions)
          .leftJoin(members, eq(membershipExtensions.memberId, members.id))
          .innerJoin(subquery, sql`${membershipExtensions.memberId} = ${subquery.memberId} AND ${membershipExtensions.createdAt} = ${subquery.maxCreatedAt}`)
          .orderBy(desc(membershipExtensions.createdAt));
        
        if (input.memberId) {
          query = query.where(eq(membershipExtensions.memberId, input.memberId)) as any;
        }
        
        const extensions = await query;
        return extensions;
      }),

    monthlySales: adminProcedure
      .input(z.object({ months: z.number().default(6) }))
      .query(async ({ input }) => {
        const database = await db.getDb();
        if (!database) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });
        
        const { membershipExtensions, membershipProducts } = await import('../drizzle/schema');
        const { sql, eq } = await import('drizzle-orm');
        
        // 최근 N개월 데이터 조회
        const today = new Date();
        const startDate = new Date(today);
        startDate.setMonth(startDate.getMonth() - input.months);
        const startDateStr = startDate.toISOString();
        
        // 회원권 상품 금액 기준으로 매출 계산
        const result = await database
          .select({
            month: sql<string>`DATE_FORMAT(${membershipExtensions.createdAt}, '%Y-%m')`,
            totalSales: sql<number>`SUM(COALESCE(${membershipProducts.price}, 0))`,
            count: sql<number>`COUNT(DISTINCT ${membershipExtensions.memberId})`,
          })
          .from(membershipExtensions)
          .leftJoin(membershipProducts, eq(membershipExtensions.productId, membershipProducts.id))
          .where(sql`${membershipExtensions.createdAt} >= ${startDateStr}`)
          .groupBy(sql`DATE_FORMAT(${membershipExtensions.createdAt}, '%Y-%m')`)
          .orderBy(sql`DATE_FORMAT(${membershipExtensions.createdAt}, '%Y-%m')`);
        
        return result;
      }),

    allChanges: adminProcedure
      .input(z.object({ limit: z.number().default(50) }))
      .query(async ({ input }) => {
        const database = await db.getDb();
        if (!database) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database not available" });
        
        const { membershipExtensions, activityLogs, members } = await import('../drizzle/schema');
        const { eq, desc, sql } = await import('drizzle-orm');
        
        // 1. 회원권 연장 이력
        const extensions = await database
          .select({
            id: sql<number>`CONCAT('ext_', ${membershipExtensions.id})`,
            action: sql<string>`'회원권 연장'`,
            entityType: sql<string>`'회원'`,
            entityName: members.name,
            details: sql<string>`CONCAT(${membershipExtensions.productName}, ' (', IF(${membershipExtensions.extensionDays} < 0, CONCAT('단축: ', ABS(${membershipExtensions.extensionDays}), '일'), CONCAT('연장: ', ${membershipExtensions.extensionDays}, '일')), ')')`,
            previousValue: membershipExtensions.previousEndDate,
            newValue: membershipExtensions.newEndDate,
            createdAt: membershipExtensions.createdAt,
          })
          .from(membershipExtensions)
          .leftJoin(members, eq(membershipExtensions.memberId, members.id));
        
        // 2. 기본 정보 변경 이력
        const activities = await database
          .select({
            id: sql<number>`CONCAT('act_', ${activityLogs.id})`,
            action: sql<string>`'기본 정보 변경'`,
            entityType: sql<string>`'회원'`,
            entityName: activityLogs.entityName,
            details: activityLogs.changes,
            previousValue: sql<string>`NULL`,
            newValue: sql<string>`NULL`,
            createdAt: activityLogs.createdAt,
          })
          .from(activityLogs)
          .where(eq(activityLogs.entityType, 'member'));
        
        // 3. 통합 및 정렬
        const allChanges = [...extensions, ...activities]
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          .slice(0, input.limit);
        
        return allChanges.map(change => ({
          id: change.id,
          action: change.action,
          entityType: change.entityType,
          entityName: change.entityName || '알 수 없음',
          details: change.details || '',
          previousValue: change.previousValue || '',
          newValue: change.newValue || '',
          createdAt: change.createdAt,
        }));
      }),
  }),

  kakao: router({
    // 수동 메시지 발송
    sendManualMessage: adminProcedure
      .input(z.object({
        recipientIds: z.array(z.number()),
        messageContent: z.string(),
      }))
      .mutation(async ({ input, ctx }) => {
        const result = await db.sendManualKakaoMessage({
          recipientIds: input.recipientIds,
          messageContent: input.messageContent,
          sentBy: ctx.admin.username,
        });
        return result;
      }),

    // 자동 발송 설정 조회
    getAutoSettings: adminProcedure
      .query(async () => {
        return await db.getAutoMessageSettings();
      }),

    // 자동 발송 설정 업데이트
    updateAutoSettings: adminProcedure
      .input(z.object({
        messageContent: z.string(),
        isEnabled: z.boolean(),
      }))
      .mutation(async ({ input }) => {
        return await db.updateAutoMessageSettings(input);
      }),

    // 발송 기록 조회
    getHistory: adminProcedure
      .query(async () => {
        return await db.getKakaoMessageHistory();
      }),
  }),
});

export type AppRouter = typeof appRouter;
