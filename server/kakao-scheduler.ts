/**
 * Kakao Auto Message Scheduler
 * 매일 12:30에 만료 5일 전 회원들에게 자동으로 메시지를 발송합니다.
 */

import * as db from "./db";

export async function sendAutoExpiringMessages() {
  try {
    console.log("[Kakao Scheduler] Starting auto message sending...");

    // 자동 발송 설정 확인
    const settings = await db.getAutoMessageSettings();
    if (!settings || !settings.isEnabled) {
      console.log("[Kakao Scheduler] Auto messaging is disabled");
      return;
    }

    // 임박 회원 조회 (만료 5일 전)
    const expiringMembers = await db.getExpiringMembers();
    
    if (expiringMembers.length === 0) {
      console.log("[Kakao Scheduler] No expiring members found");
      return;
    }

    console.log(`[Kakao Scheduler] Found ${expiringMembers.length} expiring members`);

    // 메시지 발송
    const recipientIds = expiringMembers.map(m => m.id);
    const result = await db.sendAutoKakaoMessage({
      recipientIds,
      messageContent: settings.messageContent,
    });

    console.log(`[Kakao Scheduler] Auto message sent successfully to ${recipientIds.length} members`);
    
    // 마지막 실행 시간 업데이트
    // (현재는 autoMessageSettings 테이블에 lastExecutedAt 필드가 있지만 업데이트 함수는 미구현)
    
    return result;
  } catch (error) {
    console.error("[Kakao Scheduler] Error sending auto messages:", error);
    throw error;
  }
}

// 스케줄러 초기화 (매일 12:30 실행)
export function initKakaoScheduler() {
  const schedule = () => {
    const now = new Date();
    const target = new Date(now);
    target.setHours(12, 30, 0, 0);

    // 이미 12:30이 지났다면 다음 날로 설정
    if (now > target) {
      target.setDate(target.getDate() + 1);
    }

    const timeUntilTarget = target.getTime() - now.getTime();

    setTimeout(() => {
      sendAutoExpiringMessages()
        .then(() => {
          console.log("[Kakao Scheduler] Auto message sent successfully");
        })
        .catch((error) => {
          console.error("[Kakao Scheduler] Failed to send auto message:", error);
        });

      // 다음 실행 예약 (24시간 후)
      schedule();
    }, timeUntilTarget);

    console.log(`[Kakao Scheduler] Next execution scheduled at ${target.toLocaleString("ko-KR")}`);
  };

  schedule();
}
