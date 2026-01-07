import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ArrowLeft, Send, Clock, MessageSquare } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { Moon, Sun } from "lucide-react";

export default function KakaoMessages() {
  const [, setLocation] = useLocation();
  const { theme, toggleTheme } = useTheme();

  // 수동 발송 상태
  const [manualMessage, setManualMessage] = useState("");
  const [selectedMembers, setSelectedMembers] = useState<number[]>([]);
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);

  // 자동 발송 상태
  const [autoMessage, setAutoMessage] = useState("");
  const [isAutoEnabled, setIsAutoEnabled] = useState(true);

  const { data: admin, isLoading: adminLoading } = trpc.admin.me.useQuery();
  const { data: members = [] } = trpc.members.list.useQuery(undefined, {
    enabled: !!admin,
  });
  const { data: messageHistory = [], refetch: refetchHistory } = trpc.kakao.getHistory.useQuery(undefined, {
    enabled: !!admin,
  });
  const { data: autoSettings } = trpc.kakao.getAutoSettings.useQuery(undefined, {
    enabled: !!admin,
  });

  const sendManualMessageMutation = trpc.kakao.sendManualMessage.useMutation({
    onSuccess: () => {
      toast.success("메시지가 발송되었습니다");
      setManualMessage("");
      setSelectedMembers([]);
      setIsConfirmDialogOpen(false);
      refetchHistory();
    },
    onError: (error) => {
      toast.error(error.message || "메시지 발송 실패");
    },
  });

  const updateAutoSettingsMutation = trpc.kakao.updateAutoSettings.useMutation({
    onSuccess: () => {
      toast.success("자동 발송 설정이 저장되었습니다");
    },
    onError: (error) => {
      toast.error(error.message || "설정 저장 실패");
    },
  });

  useEffect(() => {
    if (!adminLoading && !admin) {
      setLocation("/");
    }
  }, [admin, adminLoading, setLocation]);

  useEffect(() => {
    if (autoSettings) {
      setAutoMessage(autoSettings.messageContent);
      setIsAutoEnabled(!!autoSettings.isEnabled);
    }
  }, [autoSettings]);

  if (adminLoading) {
    return <div className="min-h-screen flex items-center justify-center">로딩 중...</div>;
  }

  if (!admin) {
    return null;
  }

  const handleSendManualMessage = () => {
    if (!manualMessage.trim()) {
      toast.error("메시지 내용을 입력해주세요");
      return;
    }
    if (selectedMembers.length === 0) {
      toast.error("메시지를 받을 회원을 선택해주세요");
      return;
    }
    setIsConfirmDialogOpen(true);
  };

  const confirmSendManualMessage = () => {
    sendManualMessageMutation.mutate({
      recipientIds: selectedMembers,
      messageContent: manualMessage,
    });
  };

  const handleSaveAutoSettings = () => {
    if (!autoMessage.trim()) {
      toast.error("메시지 내용을 입력해주세요");
      return;
    }
    updateAutoSettingsMutation.mutate({
      messageContent: autoMessage,
      isEnabled: isAutoEnabled,
    });
  };

  const toggleMemberSelection = (memberId: number) => {
    setSelectedMembers(prev =>
      prev.includes(memberId)
        ? prev.filter(id => id !== memberId)
        : [...prev, memberId]
    );
  };

  const selectAllMembers = () => {
    if (selectedMembers.length === members.length) {
      setSelectedMembers([]);
    } else {
      setSelectedMembers(members.map(m => m.id));
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <header className="border-b bg-card/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="container flex items-center justify-between h-20">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="h-12 w-12" onClick={() => setLocation("/dashboard")}>
              <ArrowLeft className="h-6 w-6" />
            </Button>
            <h1 className="text-3xl md:text-4xl font-bold">카카오톡 연락</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="h-12 w-12" onClick={toggleTheme}>
              {theme === "dark" ? <Sun className="h-6 w-6" /> : <Moon className="h-6 w-6" />}
            </Button>
          </div>
        </div>
      </header>

      <main className="container py-12">
        <div className="max-w-7xl mx-auto space-y-8">
          {/* 수동 메시지 발송 */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-xl bg-primary/10">
                  <MessageSquare className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-2xl">수동 메시지 발송</CardTitle>
                  <CardDescription className="text-base">선택한 회원들에게 메시지를 보냅니다</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-3">
                <Label className="text-base font-semibold">메시지 내용</Label>
                <Textarea
                  placeholder="회원들에게 보낼 메시지를 입력하세요..."
                  value={manualMessage}
                  onChange={(e) => setManualMessage(e.target.value)}
                  className="min-h-[150px] text-base resize-none"
                />
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-base font-semibold">받는 사람 선택</Label>
                  <Button variant="outline" size="sm" onClick={selectAllMembers}>
                    {selectedMembers.length === members.length ? "전체 해제" : "전체 선택"}
                  </Button>
                </div>
                <div className="border rounded-lg p-4 max-h-[300px] overflow-y-auto">
                  <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                    {members.map((member) => (
                      <div key={member.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={`member-${member.id}`}
                          checked={selectedMembers.includes(member.id)}
                          onCheckedChange={() => toggleMemberSelection(member.id)}
                        />
                        <label
                          htmlFor={`member-${member.id}`}
                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                        >
                          {member.name} ({member.phone})
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">
                  선택된 회원: {selectedMembers.length}명
                </p>
              </div>

              <Button
                onClick={handleSendManualMessage}
                className="w-full h-14 text-lg"
                disabled={sendManualMessageMutation.isPending}
              >
                <Send className="h-5 w-5 mr-2" />
                {sendManualMessageMutation.isPending ? "발송 중..." : "메시지 보내기"}
              </Button>
            </CardContent>
          </Card>

          {/* 자동 메시지 발송 */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-xl bg-primary/10">
                  <Clock className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-2xl">임박 회원 자동 발송</CardTitle>
                  <CardDescription className="text-base">
                    만료 5일 전 회원에게 매일 12:30에 자동 발송됩니다
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-3">
                <Label className="text-base font-semibold">자동 발송 메시지</Label>
                <Textarea
                  placeholder="임박 회원에게 자동으로 보낼 메시지를 입력하세요..."
                  value={autoMessage}
                  onChange={(e) => setAutoMessage(e.target.value)}
                  className="min-h-[150px] text-base resize-none"
                />
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="auto-enabled"
                  checked={isAutoEnabled}
                  onCheckedChange={(checked) => setIsAutoEnabled(!!checked)}
                />
                <label
                  htmlFor="auto-enabled"
                  className="text-base font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                >
                  자동 발송 활성화
                </label>
              </div>

              <Button
                onClick={handleSaveAutoSettings}
                className="w-full h-14 text-lg"
                disabled={updateAutoSettingsMutation.isPending}
              >
                {updateAutoSettingsMutation.isPending ? "저장 중..." : "설정 저장"}
              </Button>

              {/* 발송 기록 */}
              <div className="space-y-3 pt-6 border-t">
                <Label className="text-base font-semibold">최근 발송 기록</Label>
                <div className="space-y-2 max-h-[300px] overflow-y-auto">
                  {messageHistory.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      발송 기록이 없습니다
                    </p>
                  ) : (
                    messageHistory.slice(0, 10).map((msg: any) => (
                      <div key={msg.id} className="border rounded-lg p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold">
                            {msg.messageType === "manual" ? "수동 발송" : "자동 발송"}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {new Date(msg.createdAt).toLocaleString("ko-KR")}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          받는 사람: {msg.recipientCount}명
                        </p>
                        <p className="text-sm line-clamp-2">{msg.messageContent}</p>
                        <div className="flex items-center gap-2">
                          <span className={`text-xs px-2 py-1 rounded ${
                            msg.status === "sent" ? "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300" :
                            msg.status === "failed" ? "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300" :
                            "bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300"
                          }`}>
                            {msg.status === "sent" ? "발송 완료" : msg.status === "failed" ? "발송 실패" : "대기 중"}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* 확인 다이얼로그 */}
      <Dialog open={isConfirmDialogOpen} onOpenChange={setIsConfirmDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>메시지 발송 확인</DialogTitle>
            <DialogDescription>
              선택한 {selectedMembers.length}명의 회원에게 메시지를 발송하시겠습니까?
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm font-semibold mb-2">메시지 내용:</p>
            <div className="border rounded-lg p-3 bg-muted/50 max-h-[200px] overflow-y-auto">
              <p className="text-sm whitespace-pre-wrap">{manualMessage}</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsConfirmDialogOpen(false)}>
              취소
            </Button>
            <Button onClick={confirmSendManualMessage} disabled={sendManualMessageMutation.isPending}>
              {sendManualMessageMutation.isPending ? "발송 중..." : "발송하기"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
