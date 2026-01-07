import { eq, and, desc, or, like, sql, gte, lte } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, admins, members, memberships, instructors, instructorSchedules, membershipProducts, InsertAdmin, InsertMember, InsertMembership, InsertInstructor, InsertInstructorSchedule, InsertMembershipProduct } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Admin queries
export async function getAdminByUsername(username: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(admins).where(eq(admins.username, username)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createAdmin(admin: InsertAdmin) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(admins).values(admin);
}

export async function updateAdminPassword(username: string, passwordHash: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(admins).set({ passwordHash }).where(eq(admins.username, username));
}

export async function updateAdminUsername(oldUsername: string, newUsername: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(admins).set({ username: newUsername }).where(eq(admins.username, oldUsername));
}

// Member queries
export async function getAllMembers() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(members).orderBy(desc(members.createdAt));
}

export async function getMemberById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(members).where(eq(members.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function searchMembers(query: string) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(members).where(
    or(
      like(members.name, `%${query}%`),
      like(members.phone, `%${query}%`)
    )
  );
}

export async function createMember(member: InsertMember) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(members).values(member);
  return result[0].insertId;
}

export async function updateMember(id: number, data: Partial<InsertMember>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(members).set(data).where(eq(members.id, id));
}

export async function deleteMember(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(members).where(eq(members.id, id));
}

// Membership queries
export async function getMembershipsByMemberId(memberId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(memberships).where(eq(memberships.memberId, memberId)).orderBy(desc(memberships.createdAt));
}

export async function getActiveMembershipByMemberId(memberId: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(memberships).where(
    and(
      eq(memberships.memberId, memberId),
      eq(memberships.isActive, 1)
    )
  ).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function createMembership(membership: InsertMembership) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(memberships).values(membership);
  return result[0].insertId;
}

export async function updateMembership(id: number, data: Partial<InsertMembership>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(memberships).set(data).where(eq(memberships.id, id));
}

export async function deactivateAllMemberships(memberId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(memberships).set({ isActive: 0 }).where(eq(memberships.memberId, memberId));
}

export async function deleteMembership(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(memberships).where(eq(memberships.id, id));
}

// Instructor queries
export async function getAllInstructors() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(instructors).orderBy(desc(instructors.createdAt));
}

export async function getInstructorById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(instructors).where(eq(instructors.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createInstructor(instructor: InsertInstructor) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(instructors).values(instructor);
  return result[0].insertId;
}

export async function updateInstructor(id: number, data: Partial<InsertInstructor>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(instructors).set(data).where(eq(instructors.id, id));
}

export async function deleteInstructor(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(instructors).where(eq(instructors.id, id));
}

// Instructor schedule queries
export async function getInstructorSchedulesByInstructorId(instructorId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(instructorSchedules).where(eq(instructorSchedules.instructorId, instructorId)).orderBy(desc(instructorSchedules.year), desc(instructorSchedules.month));
}

export async function getInstructorSchedule(instructorId: number, year: number, month: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(instructorSchedules).where(
    and(
      eq(instructorSchedules.instructorId, instructorId),
      eq(instructorSchedules.year, year),
      eq(instructorSchedules.month, month)
    )
  ).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createInstructorSchedule(schedule: InsertInstructorSchedule) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(instructorSchedules).values(schedule);
  return result[0].insertId;
}

export async function updateInstructorSchedule(id: number, data: Partial<InsertInstructorSchedule>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(instructorSchedules).set(data).where(eq(instructorSchedules.id, id));
}

export async function deleteInstructorSchedule(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(instructorSchedules).where(eq(instructorSchedules.id, id));
}

// Membership Product queries
export async function getAllMembershipProducts() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(membershipProducts).orderBy(desc(membershipProducts.createdAt));
}

export async function getMembershipProductById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(membershipProducts).where(eq(membershipProducts.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createMembershipProduct(product: InsertMembershipProduct) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(membershipProducts).values(product);
  return result[0].insertId;
}

export async function updateMembershipProduct(id: number, data: Partial<InsertMembershipProduct>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(membershipProducts).set(data).where(eq(membershipProducts.id, id));
}

export async function deleteMembershipProduct(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(membershipProducts).where(eq(membershipProducts.id, id));
}

// Membership status management
export async function toggleMembershipStatus(id: number, status: "active" | "on_hold", holdDaysRemaining?: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(memberships).set({ 
    status,
    holdDaysRemaining: holdDaysRemaining ?? null,
  }).where(eq(memberships.id, id));
}

// Kakao message queries
import { kakaoMessages, autoMessageSettings } from "../drizzle/schema";
import type { InsertKakaoMessage, InsertAutoMessageSetting } from "../drizzle/schema";

export async function sendManualKakaoMessage(data: {
  recipientIds: number[];
  messageContent: string;
  sentBy: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const messageData: InsertKakaoMessage = {
    messageType: "manual",
    recipientType: "selected",
    recipientIds: JSON.stringify(data.recipientIds),
    recipientCount: data.recipientIds.length,
    messageContent: data.messageContent,
    status: "sent", // 실제 API 연동 전까지는 바로 sent로 처리
    sentAt: new Date(),
    sentBy: data.sentBy,
  };

  const result = await db.insert(kakaoMessages).values(messageData);
  return { success: true, messageId: result[0].insertId };
}

export async function sendAutoKakaoMessage(data: {
  recipientIds: number[];
  messageContent: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const messageData: InsertKakaoMessage = {
    messageType: "auto_expiring",
    recipientType: "expiring",
    recipientIds: JSON.stringify(data.recipientIds),
    recipientCount: data.recipientIds.length,
    messageContent: data.messageContent,
    status: "sent",
    sentAt: new Date(),
    sentBy: "system",
  };

  const result = await db.insert(kakaoMessages).values(messageData);
  return { success: true, messageId: result[0].insertId };
}

export async function getAutoMessageSettings() {
  const db = await getDb();
  if (!db) return null;

  const result = await db.select().from(autoMessageSettings)
    .where(eq(autoMessageSettings.messageType, "expiring_5days"))
    .limit(1);

  if (result.length === 0) {
    // 기본 설정 생성
    const defaultMessage = "안녕하세요! 회원권 만료가 5일 남았습니다. 연장을 원하시면 연락 주세요.";
    await db.insert(autoMessageSettings).values({
      messageType: "expiring_5days",
      messageContent: defaultMessage,
      isEnabled: 1,
    });
    return {
      messageType: "expiring_5days",
      messageContent: defaultMessage,
      isEnabled: 1,
    };
  }

  return result[0];
}

export async function updateAutoMessageSettings(data: {
  messageContent: string;
  isEnabled: boolean;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(autoMessageSettings)
    .set({
      messageContent: data.messageContent,
      isEnabled: data.isEnabled ? 1 : 0,
    })
    .where(eq(autoMessageSettings.messageType, "expiring_5days"));

  return { success: true };
}

export async function getKakaoMessageHistory() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(kakaoMessages)
    .orderBy(desc(kakaoMessages.createdAt))
    .limit(50);
}

// 임박 회원 조회 (만료 5일 전)
export async function getExpiringMembers() {
  const db = await getDb();
  if (!db) return [];

  const today = new Date();
  const fiveDaysLater = new Date(today);
  fiveDaysLater.setDate(today.getDate() + 5);

  const todayStr = today.toISOString().split('T')[0];
  const fiveDaysLaterStr = fiveDaysLater.toISOString().split('T')[0];

  const result = await db
    .select({
      id: members.id,
      name: members.name,
      phone: members.phone,
      endDate: memberships.endDate,
    })
    .from(members)
    .innerJoin(memberships, eq(members.id, memberships.memberId))
    .where(
      and(
        eq(memberships.isActive, 1),
        eq(memberships.status, "active"),
        gte(memberships.endDate, todayStr),
        lte(memberships.endDate, fiveDaysLaterStr)
      )
    );

  return result;
}
