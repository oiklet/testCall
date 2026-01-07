import { useEffect } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, UserCheck, UserX, Clock, UserPlus, RefreshCw, ArrowLeft, TrendingUp } from "lucide-react";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default function Stats() {
  const [, setLocation] = useLocation();
  const { data: admin, isLoading: adminLoading } = trpc.admin.me.useQuery();
  const { data: stats, isLoading: statsLoading } = trpc.dashboard.stats.useQuery();
  const { data: extensionHistory = [], isLoading: historyLoading } = trpc.dashboard.extensionHistory.useQuery({});
  const { data: monthlySales = [], isLoading: salesLoading } = trpc.dashboard.monthlySales.useQuery({ months: 6 });
  const { data: allChanges = [], isLoading: changesLoading } = trpc.dashboard.allChanges.useQuery({ limit: 50 });

  useEffect(() => {
    if (!adminLoading && !admin) {
      setLocation("/");
    }
  }, [admin, adminLoading, setLocation]);

  if (adminLoading || statsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg text-muted-foreground">로딩 중...</div>
      </div>
    );
  }

  if (!admin) {
    return null;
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
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <header className="border-b bg-card/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setLocation("/dashboard")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
              Pilates Studio CRM
            </h1>
          </div>
        </div>
      </header>

      <main className="container py-12">
        <div className="max-w-7xl mx-auto space-y-8">
          <div>
            <h2 className="text-3xl font-bold mb-2">통계</h2>
            <p className="text-muted-foreground">
              필라테스 스튜디오 운영 현황을 한눈에 확인하세요
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <Card key={card.title} className="hover:shadow-lg transition-all duration-300">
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

          {/* 월별 매출 차트 */}
          <Card className="col-span-full">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-green-50 dark:bg-green-950">
                  <TrendingUp className="h-5 w-5 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <CardTitle>월별 매출 추이</CardTitle>
                  <CardDescription>최근 6개월 회원권 연장 매출</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {salesLoading ? (
                <div className="h-80 flex items-center justify-center">
                  <div className="text-muted-foreground">로딩 중...</div>
                </div>
              ) : monthlySales.length === 0 ? (
                <div className="h-80 flex items-center justify-center">
                  <div className="text-muted-foreground">데이터가 없습니다</div>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={320}>
                  <BarChart data={monthlySales}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip formatter={(value: number) => `${value.toLocaleString()}원`} />
                    <Legend />
                    <Bar dataKey="totalSales" name="매출" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* 회원권 연장 이력 */}
          <Card className="col-span-full">
            <CardHeader>
              <CardTitle>회원권 연장 이력</CardTitle>
              <CardDescription>최근 회원권 연장 내역</CardDescription>
            </CardHeader>
            <CardContent>
              {historyLoading ? (
                <div className="text-center py-8 text-muted-foreground">로딩 중...</div>
              ) : extensionHistory.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">연장 이력이 없습니다</div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>회원명</TableHead>
                        <TableHead>상품명</TableHead>
                        <TableHead className="text-right">연장 일수</TableHead>
                        <TableHead className="text-right">금액</TableHead>
                        <TableHead>이전 종료일</TableHead>
                        <TableHead>새 종료일</TableHead>
                        <TableHead>연장일</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {extensionHistory.slice(0, 20).map((ext: any) => (
                        <TableRow key={ext.id}>
                          <TableCell className="font-medium">{ext.memberName}</TableCell>
                          <TableCell>{ext.productName}</TableCell>
                          <TableCell className="text-right">{ext.extensionDays}일</TableCell>
                          <TableCell className="text-right">{ext.price.toLocaleString()}원</TableCell>
                          <TableCell>{ext.previousEndDate}</TableCell>
                          <TableCell>{ext.newEndDate}</TableCell>
                          <TableCell>{new Date(ext.createdAt).toLocaleDateString('ko-KR')}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 전체 수정 이력 */}
          <Card>
            <CardHeader>
              <CardTitle>회원 수정 이력</CardTitle>
              <CardDescription>회원 기본 정보 및 회원권 변경 내역</CardDescription>
            </CardHeader>
            <CardContent>
              {changesLoading ? (
                <div className="text-center py-8 text-muted-foreground">로딩 중...</div>
              ) : allChanges.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">수정 이력이 없습니다</div>
              ) : (
                <div className="max-h-[400px] overflow-y-auto">
                  <Table>
                    <TableHeader className="sticky top-0 bg-background">
                      <TableRow>
                        <TableHead>작업 유형</TableHead>
                        <TableHead>대상 유형</TableHead>
                        <TableHead>대상명</TableHead>
                        <TableHead>상세 내용</TableHead>
                        <TableHead>이전 값</TableHead>
                        <TableHead>새 값</TableHead>
                        <TableHead>변경일시</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {allChanges.map((change: any) => (
                        <TableRow key={change.id}>
                          <TableCell className="font-medium">{change.action}</TableCell>
                          <TableCell>{change.entityType}</TableCell>
                          <TableCell>{change.entityName}</TableCell>
                          <TableCell>{change.details}</TableCell>
                          <TableCell>{change.previousValue}</TableCell>
                          <TableCell>{change.newValue}</TableCell>
                          <TableCell>{new Date(change.createdAt).toLocaleString('ko-KR')}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
