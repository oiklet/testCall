import { useState, useEffect, useMemo } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ArrowLeft, Plus, Search, Calendar, Clock } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { Moon, Sun } from "lucide-react";

export default function Members() {
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newMember, setNewMember] = useState({ name: "", phone: "", notes: "" });
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "expiring" | "on_hold">("all");
  const [sortBy, setSortBy] = useState<"name" | "expiring" | "recent">("name");
  const { theme, toggleTheme } = useTheme();

  const { data: admin, isLoading: adminLoading } = trpc.admin.me.useQuery();
  const { data: membersWithMemberships = [], refetch } = trpc.members.listWithMemberships.useQuery(undefined, {
    enabled: !!admin,
  });
  const { data: searchResults = [] } = trpc.members.search.useQuery(
    { query: searchQuery },
    { enabled: searchQuery.length > 0 && !!admin }
  );

  const createMemberMutation = trpc.members.create.useMutation({
    onSuccess: () => {
      toast.success("회원이 추가되었습니다");
      setIsAddDialogOpen(false);
      setNewMember({ name: "", phone: "", notes: "" });
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || "회원 추가 실패");
    },
  });

  useEffect(() => {
    if (!adminLoading && !admin) {
      setLocation("/");
    }
  }, [admin, adminLoading, setLocation]);

  if (adminLoading) {
    return <div className="min-h-screen flex items-center justify-center">로딩 중...</div>;
  }

  if (!admin) {
    return null;
  }

  const baseMembers = searchQuery.length > 0 ? searchResults : membersWithMemberships;

  const sortedMembers = useMemo(() => {
    const sorted = [...baseMembers];
    if (sortBy === "name") {
      sorted.sort((a, b) => a.name.localeCompare(b.name, 'ko'));
    } else if (sortBy === "recent") {
      sorted.sort((a, b) => {
        const dateA = a.registeredDate ? new Date(a.registeredDate).getTime() : 0;
        const dateB = b.registeredDate ? new Date(b.registeredDate).getTime() : 0;
        return dateB - dateA;
      });
    } else if (sortBy === "expiring") {
      sorted.sort((a: any, b: any) => {
        if (!a.membership) return 1;
        if (!b.membership) return -1;
        const daysA = Math.ceil((new Date(a.membership.endDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
        const daysB = Math.ceil((new Date(b.membership.endDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
        return daysA - daysB;
      });
    }
    return sorted;
  }, [baseMembers, sortBy]);

  const calculateDaysRemaining = (endDate: string) => {
    const end = new Date(endDate);
    const today = new Date();
    const diff = Math.ceil((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return diff;
  };

  const memberCounts = useMemo(() => {
    const total = baseMembers.length;
    let active = 0;
    let expiring = 0;
    let onHold = 0;

    baseMembers.forEach((member: any) => {
      if (member.membership) {
        const daysRemaining = calculateDaysRemaining(member.membership.endDate);
        if (member.membership.status === "on_hold") {
          onHold++;
        } else if (daysRemaining > 0 && daysRemaining <= 7) {
          expiring++;
        } else if (daysRemaining > 0) {
          active++;
        }
      }
    });

    return { total, active, expiring, onHold };
  }, [baseMembers]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <header className="border-b bg-card/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="container flex items-center justify-between h-20">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="h-12 w-12" onClick={() => setLocation("/dashboard")}>
              <ArrowLeft className="h-6 w-6" />
            </Button>
            <h1 className="text-3xl md:text-4xl font-bold">회원 관리</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="h-12 w-12" onClick={toggleTheme}>
              {theme === "dark" ? <Sun className="h-6 w-6" /> : <Moon className="h-6 w-6" />}
            </Button>
          </div>
        </div>
      </header>

      <main className="container py-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex gap-2 border-b">
            <Button
              variant={filterStatus === "all" ? "default" : "ghost"}
              onClick={() => setFilterStatus("all")}
              className="rounded-b-none"
            >
              전체 ({memberCounts.total})
            </Button>
            <Button
              variant={filterStatus === "active" ? "default" : "ghost"}
              onClick={() => setFilterStatus("active")}
              className="rounded-b-none"
            >
              활성 ({memberCounts.active})
            </Button>
            <Button
              variant={filterStatus === "expiring" ? "default" : "ghost"}
              onClick={() => setFilterStatus("expiring")}
              className="rounded-b-none"
            >
              임박 ({memberCounts.expiring})
            </Button>
            <Button
              variant={filterStatus === "on_hold" ? "default" : "ghost"}
              onClick={() => setFilterStatus("on_hold")}
              className="rounded-b-none"
            >
              홀딩 ({memberCounts.onHold})
            </Button>
          </div>
        </div>
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                placeholder="이름 또는 연락처로 검색..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-14 text-base md:text-lg"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "name" | "expiring" | "recent")}
              className="h-14 px-4 rounded-md border border-input bg-background text-base md:text-lg"
            >
              <option value="name">이름순</option>
              <option value="expiring">종료일 임박순</option>
              <option value="recent">최근 등록순</option>
            </select>
            <Button onClick={() => setIsAddDialogOpen(true)} className="h-14 text-base md:text-lg">
              <Plus className="h-6 w-6 mr-2" />
              회원 추가
            </Button>
          </div>

          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {sortedMembers.map((member: any) => (
              <MemberCard 
                key={member.id} 
                member={member} 
                membership={member.membership}
                filterStatus={filterStatus}
                onClick={() => setLocation(`/members/${member.id}`)} 
              />
            ))}
          </div>

          {baseMembers.length === 0 && (
            <div className="text-center py-12">
              <p className="text-muted-foreground">
                {searchQuery ? "검색 결과가 없습니다" : "등록된 회원이 없습니다"}
              </p>
            </div>
          )}
        </div>
      </main>

      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>회원 추가</DialogTitle>
            <DialogDescription>새로운 회원 정보를 입력하세요</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">이름</Label>
              <Input
                id="name"
                value={newMember.name}
                onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                placeholder="홍길동"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">연락처</Label>
              <Input
                id="phone"
                value={newMember.phone}
                onChange={(e) => setNewMember({ ...newMember, phone: e.target.value })}
                placeholder="010-1234-5678"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">특이사항</Label>
              <Input
                id="notes"
                value={newMember.notes}
                onChange={(e) => setNewMember({ ...newMember, notes: e.target.value })}
                placeholder="특이사항 입력 (선택)"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
              취소
            </Button>
            <Button
              onClick={() => createMemberMutation.mutate(newMember)}
              disabled={!newMember.name || !newMember.phone || createMemberMutation.isPending}
            >
              추가
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function MemberCard({ member, membership, filterStatus, onClick }: { member: any; membership: any; filterStatus: "all" | "active" | "expiring" | "on_hold"; onClick: () => void }) {

  const calculateDaysRemaining = (endDate: string) => {
    const end = new Date(endDate);
    const today = new Date();
    const diff = Math.ceil((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return diff;
  };

  const daysRemaining = membership ? calculateDaysRemaining(membership.endDate) : null;

  // Filter logic
  if (filterStatus !== "all") {
    if (!membership) {
      // 회원권 미등록 인원은 전체 탭에서만 표시
      return null;
    } else {
      if (filterStatus === "on_hold" && membership.status !== "on_hold") return null;
      if (filterStatus === "expiring" && (membership.status === "on_hold" || !daysRemaining || daysRemaining > 5 || daysRemaining < 0)) return null;
      if (filterStatus === "active" && (membership.status === "on_hold" || !daysRemaining || daysRemaining < 0)) return null;
    }
  }

  return (
    <Card
      className="cursor-pointer hover:shadow-xl transition-all duration-300 hover:-translate-y-1 border-2 hover:border-primary/50"
      onClick={onClick}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <CardTitle className="text-lg">{member.name}</CardTitle>
          {membership && (
            <span
              className={`px-2 py-1 rounded-full text-xs font-semibold ${
                membership.status === "on_hold"
                  ? "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400"
                  : daysRemaining! > 7
                  ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                  : daysRemaining! > 0
                  ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"
                  : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
              }`}
            >
              {membership.status === "on_hold" ? "홀딩" : daysRemaining! > 0 ? `D-${daysRemaining}` : "만료"}
            </span>
          )}
        </div>
        <p className="text-sm text-muted-foreground">{member.phone}</p>
      </CardHeader>
      <CardContent className="space-y-2">
        {membership ? (
          <>
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">시작일:</span>
              <span className="font-medium">{membership.startDate}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">종료일:</span>
              <span className="font-medium">{membership.endDate}</span>
            </div>
            <div className="pt-2 border-t">
              <p className="text-xs text-muted-foreground">회원권</p>
              <p className="font-medium text-sm">{membership.productName}</p>
            </div>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">회원권 미등록</p>
        )}
      </CardContent>
    </Card>
  );
}
