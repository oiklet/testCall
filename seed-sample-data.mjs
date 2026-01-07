import { drizzle } from "drizzle-orm/mysql2";
import { members, memberships, membershipProducts } from "./drizzle/schema.ts";
import * as dotenv from "dotenv";

dotenv.config();

const db = drizzle(process.env.DATABASE_URL);

async function seedSampleData() {
  console.log("🌱 Seeding sample data...");

  try {
    // 1. Create membership products
    console.log("Creating membership products...");
    
    const products = [
      {
        name: "월 10회",
        durationDays: 30,
        price: 150000,
        originalPrice: 180000,
      },
      {
        name: "주 3회(6개월)",
        durationDays: 180,
        price: 600000,
        originalPrice: 720000,
      },
      {
        name: "주 5회(6개월)",
        durationDays: 180,
        price: 900000,
        originalPrice: 1080000,
      },
      {
        name: "월 무제한",
        durationDays: 30,
        price: 250000,
        originalPrice: 300000,
      },
      {
        name: "주 2회(1개월)",
        durationDays: 30,
        price: 110000,
        originalPrice: 130000,
      },
    ];

    for (const product of products) {
      await db.insert(membershipProducts).values(product);
    }
    console.log("✅ Membership products created");

    // 2. Create members with different statuses
    console.log("Creating sample members...");

    // Active members (종료일이 7일 이상 남음)
    const today = new Date();
    
    const activeMember1Result = await db.insert(members).values({
      name: "김지수",
      phone: "010-1111-2222",
      notes: "활성 회원 - 정기 출석",
    });
    const activeMember1Id = Number(activeMember1Result[0].insertId);
    const activeEndDate = new Date(today);
    activeEndDate.setDate(activeEndDate.getDate() + 45); // 45일 후
    await db.insert(memberships).values({
      memberId: activeMember1Id,
      productName: "주 3회(6개월)",
      startDate: today.toISOString().split("T")[0],
      endDate: activeEndDate.toISOString().split("T")[0],
      status: "active",
      holdDaysRemaining: null,
    });

    const activeMember2Result = await db.insert(members).values({
      name: "이민호",
      phone: "010-2222-3333",
      notes: "활성 회원 - 신규 등록",
    });
    const activeMember2Id = Number(activeMember2Result[0].insertId);
    const activeEndDate2 = new Date(today);
    activeEndDate2.setDate(activeEndDate2.getDate() + 20); // 20일 후
    await db.insert(memberships).values({
      memberId: activeMember2Id,
      productName: "월 10회",
      startDate: today.toISOString().split("T")[0],
      endDate: activeEndDate2.toISOString().split("T")[0],
      status: "active",
      holdDaysRemaining: null,
    });

    // Expiring members (종료일이 5일 이하 남음)
    const expiringMember1Result = await db.insert(members).values({
      name: "박서연",
      phone: "010-3333-4444",
      notes: "임박 회원 - 갱신 필요",
    });
    const expiringMember1Id = Number(expiringMember1Result[0].insertId);
    const expiringEndDate1 = new Date(today);
    expiringEndDate1.setDate(expiringEndDate1.getDate() + 3); // 3일 후
    await db.insert(memberships).values({
      memberId: expiringMember1Id,
      productName: "월 무제한",
      startDate: new Date(today.getTime() - 27 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      endDate: expiringEndDate1.toISOString().split("T")[0],
      status: "active",
      holdDaysRemaining: null,
    });

    const expiringMember2Result = await db.insert(members).values({
      name: "최유진",
      phone: "010-4444-5555",
      notes: "임박 회원 - 연락 필요",
    });
    const expiringMember2Id = Number(expiringMember2Result[0].insertId);
    const expiringEndDate2 = new Date(today);
    expiringEndDate2.setDate(expiringEndDate2.getDate() + 5); // 5일 후
    await db.insert(memberships).values({
      memberId: expiringMember2Id,
      productName: "주 2회(1개월)",
      startDate: new Date(today.getTime() - 25 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      endDate: expiringEndDate2.toISOString().split("T")[0],
      status: "active",
      holdDaysRemaining: null,
    });

    // On-hold members (홀딩 상태)
    const holdMember1Result = await db.insert(members).values({
      name: "정하늘",
      phone: "010-5555-6666",
      notes: "홀딩 회원 - 개인 사정으로 휴회",
    });
    const holdMember1Id = Number(holdMember1Result[0].insertId);
    const holdStartDate1 = new Date(today);
    holdStartDate1.setDate(holdStartDate1.getDate() - 15); // 15일 전 시작
    await db.insert(memberships).values({
      memberId: holdMember1Id,
      productName: "주 5회(6개월)",
      startDate: holdStartDate1.toISOString().split("T")[0],
      endDate: holdStartDate1.toISOString().split("T")[0], // 홀딩 시 종료일은 의미 없음
      status: "on_hold",
      holdDaysRemaining: 165, // 남은 일수 저장
    });

    const holdMember2Result = await db.insert(members).values({
      name: "강민수",
      phone: "010-6666-7777",
      notes: "홀딩 회원 - 출장으로 인한 휴회",
    });
    const holdMember2Id = Number(holdMember2Result[0].insertId);
    const holdStartDate2 = new Date(today);
    holdStartDate2.setDate(holdStartDate2.getDate() - 10); // 10일 전 시작
    await db.insert(memberships).values({
      memberId: holdMember2Id,
      productName: "월 무제한",
      startDate: holdStartDate2.toISOString().split("T")[0],
      endDate: holdStartDate2.toISOString().split("T")[0],
      status: "on_hold",
      holdDaysRemaining: 20, // 남은 일수 저장
    });

    // Member without membership (회원권 없는 회원)
    await db.insert(members).values({
      name: "윤서아",
      phone: "010-7777-8888",
      notes: "회원권 미등록 - 상담 대기",
    });

    console.log("✅ Sample members created");
    console.log("\n📊 Sample data summary:");
    console.log("- Membership products: 5");
    console.log("- Active members: 2");
    console.log("- Expiring members: 2");
    console.log("- On-hold members: 2");
    console.log("- Members without membership: 1");
    console.log("\n✅ Seeding completed!");
  } catch (error) {
    console.error("❌ Error seeding data:", error);
    process.exit(1);
  }
}

seedSampleData();
