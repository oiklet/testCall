import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, UserCheck, UserX, Clock, UserPlus, RefreshCw } from "lucide-react";

export default function Home() {
  const { data: stats, isLoading } = trpc.dashboard.stats.useQuery();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-muted-foreground">통계 로딩 중...</div>
      </div>
    );
  }

  const statCards = [
    {
      title: "전체 회원",
      value: stats?.totalMembers || 0,
      icon: Users,
      description: "등록된 전체 회원 수",
      color: "text-blue-600 dark:text-blue-400",
      bgColor: "bg-blue-50 dark:bg-blue-950",
    },
    {
      title: "활성 회원",
      value: stats?.activeMembers || 0,
      icon: UserCheck,
      description: "현재 이용 중인 회원",
      color: "text-green-600 dark:text-green-400",
      bgColor: "bg-green-50 dark:bg-green-950",
    },
    {
      title: "만료 회원",
      value: stats?.expiredMembers || 0,
      icon: UserX,
      description: "회원권이 만료된 회원",
      color: "text-red-600 dark:text-red-400",
      bgColor: "bg-red-50 dark:bg-red-950",
    },
    {
      title: "임박 회원",
      value: stats?.expiringMembers || 0,
      icon: Clock,
      description: "7일 이내 만료 예정",
      color: "text-amber-600 dark:text-amber-400",
      bgColor: "bg-amber-50 dark:bg-amber-950",
    },
    {
      title: "홀딩 회원",
      value: stats?.onHoldMembers || 0,
      icon: Users,
      description: "일시 정지 중인 회원",
      color: "text-purple-600 dark:text-purple-400",
      bgColor: "bg-purple-50 dark:bg-purple-950",
    },
    {
      title: "이번 달 신규 등록",
      value: stats?.newMembersThisMonth || 0,
      icon: UserPlus,
      description: "신규 가입 회원 수",
      color: "text-cyan-600 dark:text-cyan-400",
      bgColor: "bg-cyan-50 dark:bg-cyan-950",
    },
    {
      title: "이번 달 연장",
      value: stats?.extensionsThisMonth || 0,
      icon: RefreshCw,
      description: "회원권 연장 건수",
      color: "text-indigo-600 dark:text-indigo-400",
      bgColor: "bg-indigo-50 dark:bg-indigo-950",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">대시보드</h1>
        <p className="text-muted-foreground mt-2">
          필라테스 스튜디오 운영 현황을 한눈에 확인하세요
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.title}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
                <div className={`p-2 rounded-lg ${card.bgColor}`}>
                  <Icon className={`h-4 w-4 ${card.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{card.value}</div>
                <p className="text-xs text-muted-foreground mt-1">{card.description}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
