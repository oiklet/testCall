import { drizzle } from "drizzle-orm/mysql2";
import { admins } from "./drizzle/schema.ts";
import crypto from "crypto";
import dotenv from "dotenv";

dotenv.config();

function hashPassword(password) {
  return crypto.createHash("sha256").update(password).digest("hex");
}

async function initAdmin() {
  const db = drizzle(process.env.DATABASE_URL);
  
  const passwordHash = hashPassword("qwer1234");
  
  try {
    await db.insert(admins).values({
      username: "admin",
      passwordHash: passwordHash,
    }).onDuplicateKeyUpdate({
      set: { passwordHash: passwordHash }
    });
    
    console.log("✓ Admin account initialized: username=admin, password=qwer1234");
  } catch (error) {
    console.error("Failed to initialize admin:", error);
  }
  
  process.exit(0);
}

initAdmin();
