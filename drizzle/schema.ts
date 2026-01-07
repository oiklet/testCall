import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, date } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Admin credentials table for CRM access
 */
export const admins = mysqlTable("admins", {
  id: int("id").autoincrement().primaryKey(),
  username: varchar("username", { length: 64 }).notNull().unique(),
  passwordHash: varchar("passwordHash", { length: 255 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Admin = typeof admins.$inferSelect;
export type InsertAdmin = typeof admins.$inferInsert;

/**
 * Members table for pilates studio customers
 */
export const members = mysqlTable("members", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  phone: varchar("phone", { length: 20 }).notNull(),
  registeredDate: varchar("registeredDate", { length: 10 }),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Member = typeof members.$inferSelect;
export type InsertMember = typeof members.$inferInsert;

/**
 * Memberships table for member subscription periods
 */
export const memberships = mysqlTable("memberships", {
  id: int("id").autoincrement().primaryKey(),
  memberId: int("memberId").notNull(),
  productId: int("productId"),
  productName: varchar("productName", { length: 100 }).notNull(),
  startDate: date("startDate", { mode: 'string' }).notNull(),
  endDate: date("endDate", { mode: 'string' }).notNull(),
  isActive: int("isActive").default(1).notNull(),
  status: mysqlEnum("status", ["active", "on_hold"]).default("active").notNull(),
  holdDaysRemaining: int("holdDaysRemaining"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Membership = typeof memberships.$inferSelect;
export type InsertMembership = typeof memberships.$inferInsert;

/**
 * Instructors table for pilates instructors
 */
export const instructors = mysqlTable("instructors", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  phone: varchar("phone", { length: 20 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Instructor = typeof instructors.$inferSelect;
export type InsertInstructor = typeof instructors.$inferInsert;

/**
 * Instructor schedules table for monthly work schedules
 */
export const instructorSchedules = mysqlTable("instructorSchedules", {
  id: int("id").autoincrement().primaryKey(),
  instructorId: int("instructorId").notNull(),
  year: int("year").notNull(),
  month: int("month").notNull(),
  workDates: text("workDates").notNull(), // JSON array of dates
  workHours: varchar("workHours", { length: 100 }),
  classContent: text("classContent"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type InstructorSchedule = typeof instructorSchedules.$inferSelect;
export type InsertInstructorSchedule = typeof instructorSchedules.$inferInsert;

/**
 * Membership products table for predefined membership packages
 */
export const membershipProducts = mysqlTable("membershipProducts", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  durationDays: int("durationDays").notNull(),
  price: int("price").notNull(),
  originalPrice: int("originalPrice"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type MembershipProduct = typeof membershipProducts.$inferSelect;
export type InsertMembershipProduct = typeof membershipProducts.$inferInsert;

/**
 * Membership extensions table for tracking membership renewal history
 */
export const membershipExtensions = mysqlTable("membershipExtensions", {
  id: int("id").autoincrement().primaryKey(),
  memberId: int("memberId").notNull(),
  membershipId: int("membershipId").notNull(),
  productId: int("productId"),
  productName: varchar("productName", { length: 100 }).notNull(),
  extensionDays: int("extensionDays").notNull(),
  price: int("price").notNull(),
  previousEndDate: date("previousEndDate", { mode: 'string' }).notNull(),
  newEndDate: date("newEndDate", { mode: 'string' }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type MembershipExtension = typeof membershipExtensions.$inferSelect;
export type InsertMembershipExtension = typeof membershipExtensions.$inferInsert;


/**
 * Activity logs table for tracking all system changes
 */
export const activityLogs = mysqlTable("activityLogs", {
  id: int("id").autoincrement().primaryKey(),
  action: varchar("action", { length: 50 }).notNull(), // 'create', 'update', 'delete', 'extend', 'refund'
  entityType: varchar("entityType", { length: 50 }).notNull(), // 'member', 'membership', 'product', 'instructor'
  entityId: int("entityId").notNull(),
  entityName: varchar("entityName", { length: 255 }),
  changes: text("changes"), // JSON string of changes
  performedBy: varchar("performedBy", { length: 100 }), // admin username or system
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ActivityLog = typeof activityLogs.$inferSelect;
export type InsertActivityLog = typeof activityLogs.$inferInsert;

/**
 * Kakao messages table for tracking message sending history
 */
export const kakaoMessages = mysqlTable("kakaoMessages", {
  id: int("id").autoincrement().primaryKey(),
  messageType: mysqlEnum("messageType", ["manual", "auto_expiring"]).notNull(), // manual or auto
  recipientType: varchar("recipientType", { length: 50 }).notNull(), // 'selected' or 'expiring'
  recipientIds: text("recipientIds").notNull(), // JSON array of member IDs
  recipientCount: int("recipientCount").notNull(),
  messageContent: text("messageContent").notNull(),
  status: mysqlEnum("status", ["pending", "sent", "failed"]).default("pending").notNull(),
  sentAt: timestamp("sentAt"),
  sentBy: varchar("sentBy", { length: 100 }), // admin username or 'system'
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type KakaoMessage = typeof kakaoMessages.$inferSelect;
export type InsertKakaoMessage = typeof kakaoMessages.$inferInsert;

/**
 * Auto message settings table for storing auto message templates
 */
export const autoMessageSettings = mysqlTable("autoMessageSettings", {
  id: int("id").autoincrement().primaryKey(),
  messageType: varchar("messageType", { length: 50 }).notNull().unique(), // 'expiring_5days'
  messageContent: text("messageContent").notNull(),
  isEnabled: int("isEnabled").default(1).notNull(),
  lastExecutedAt: timestamp("lastExecutedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AutoMessageSetting = typeof autoMessageSettings.$inferSelect;
export type InsertAutoMessageSetting = typeof autoMessageSettings.$inferInsert;
