import { useEffect } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, MessageSquare, Settings as SettingsIcon, LogOut, Moon, Sun, Ticket, BarChart3 } from "lucide-react";
import { toast } from "sonner";
import { useTheme } from "@/contexts/ThemeContext";

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const { theme, toggleTheme } = useTheme();

  const { data: admin, isLoading } = trpc.admin.me.useQuery();
  const logoutMutation = trpc.admin.logout.useMutation({
    onSuccess: () => {
      toast.success("로그아웃 되었습니다");
      setLocation("/");
    },
  });

  useEffect(() => {
    if (!isLoading && !admin) {
      setLocation("/");
    }
  }, [admin, isLoading, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg text-muted-foreground">로딩 중...</div>
      </div>
    );
  }

  if (!admin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <header className="border-b bg-card/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="container flex items-center justify-between h-20">
          <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            Pilates Studio CRM
          </h1>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="h-12 w-12" onClick={toggleTheme}>
              {theme === "dark" ? <Sun className="h-6 w-6" /> : <Moon className="h-6 w-6" />}
            </Button>
            <Button variant="ghost" size="icon" className="h-12 w-12" onClick={() => logoutMutation.mutate()}>
              <LogOut className="h-6 w-6" />
            </Button>
          </div>
        </div>
      </header>

      <main className="container py-12">
        <div className="max-w-7xl mx-auto space-y-8">
          <div>
            <h2 className="text-4xl md:text-5xl font-bold mb-2">대시보드</h2>
            <p className="text-lg md:text-xl text-muted-foreground">
              안녕하세요, <span className="font-semibold text-foreground">{admin.username}</span>님
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            <Card
              className="cursor-pointer hover:shadow-lg transition-all duration-300 hover:-translate-y-1 border-2 hover:border-primary/50"
              onClick={() => setLocation("/members")}
            >
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="p-4 rounded-xl bg-primary/10">
                    <Users className="h-8 w-8 text-primary" />
                  </div>
                  <div>
                    <CardTitle>회원 관리</CardTitle>
                    <CardDescription>회원 정보 및 회원권 관리</CardDescription>
                  </div>
                </div>
              </CardHeader>
            </Card>

            <Card
              className="cursor-pointer hover:shadow-lg transition-all duration-300 hover:-translate-y-1 border-2 hover:border-primary/50"
              onClick={() => setLocation("/kakao-messages")}
            >
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="p-4 rounded-xl bg-primary/10">
                    <MessageSquare className="h-8 w-8 text-primary" />
                  </div>
                  <div>
                    <CardTitle>카카오톡 연락</CardTitle>
                    <CardDescription>회원 메시지 발송 관리</CardDescription>
                  </div>
                </div>
              </CardHeader>
            </Card>

            <Card
              className="cursor-pointer hover:shadow-lg transition-all duration-300 hover:-translate-y-1 border-2 hover:border-primary/50"
              onClick={() => setLocation("/membership-products")}
            >
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="p-4 rounded-xl bg-primary/10">
                    <Ticket className="h-8 w-8 text-primary" />
                  </div>
                  <div>
                    <CardTitle>회원권 상품</CardTitle>
                    <CardDescription>회원권 상품 관리</CardDescription>
                  </div>
                </div>
              </CardHeader>
            </Card>

            <Card
              className="cursor-pointer hover:shadow-lg transition-all duration-300 hover:-translate-y-1 border-2 hover:border-primary/50"
              onClick={() => setLocation("/stats")}
            >
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="p-4 rounded-xl bg-primary/10">
                    <BarChart3 className="h-8 w-8 text-primary" />
                  </div>
                  <div>
                    <CardTitle>통계</CardTitle>
                    <CardDescription>회원 통계 및 현황</CardDescription>
                  </div>
                </div>
              </CardHeader>
            </Card>

            <Card
              className="cursor-pointer hover:shadow-lg transition-all duration-300 hover:-translate-y-1 border-2 hover:border-primary/50"
              onClick={() => setLocation("/settings")}
            >
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="p-4 rounded-xl bg-primary/10">
                    <SettingsIcon className="h-8 w-8 text-primary" />
                  </div>
                  <div>
                    <CardTitle>설정</CardTitle>
                    <CardDescription>계정 정보 변경</CardDescription>
                  </div>
                </div>
              </CardHeader>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
