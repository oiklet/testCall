import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ArrowLeft, Plus, Trash2, Edit, Calendar as CalendarIcon } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { Moon, Sun } from "lucide-react";

export default function Instructors() {
  const [, setLocation] = useLocation();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isScheduleDialogOpen, setIsScheduleDialogOpen] = useState(false);
  const [selectedInstructor, setSelectedInstructor] = useState<any>(null);
  const [newInstructor, setNewInstructor] = useState({ name: "", phone: "" });
  const [editInstructor, setEditInstructor] = useState({ id: 0, name: "", phone: "" });
  const [scheduleData, setScheduleData] = useState({
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
    workDates: [] as number[],
    workHours: "",
    classContent: "",
  });
  const { theme, toggleTheme } = useTheme();

  const { data: admin, isLoading: adminLoading } = trpc.admin.me.useQuery();
  const { data: instructors = [], refetch } = trpc.instructors.list.useQuery(undefined, {
    enabled: !!admin,
  });

  const createInstructorMutation = trpc.instructors.create.useMutation({
    onSuccess: () => {
      toast.success("강사가 추가되었습니다");
      setIsAddDialogOpen(false);
      setNewInstructor({ name: "", phone: "" });
      refetch();
    },
  });

  const updateInstructorMutation = trpc.instructors.update.useMutation({
    onSuccess: () => {
      toast.success("강사 정보가 수정되었습니다");
      setIsEditDialogOpen(false);
      refetch();
    },
  });

  const deleteInstructorMutation = trpc.instructors.delete.useMutation({
    onSuccess: () => {
      toast.success("강사가 삭제되었습니다");
      setIsDeleteDialogOpen(false);
      setSelectedInstructor(null);
      refetch();
    },
  });

  const createOrUpdateScheduleMutation = trpc.instructorSchedules.createOrUpdate.useMutation({
    onSuccess: () => {
      toast.success("스케줄이 저장되었습니다");
      setIsScheduleDialogOpen(false);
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

  const openScheduleDialog = async (instructor: any) => {
    setSelectedInstructor(instructor);
    const year = new Date().getFullYear();
    const month = new Date().getMonth() + 1;
    
    // Try to fetch existing schedule
    const { data: schedule } = await trpc.instructorSchedules.get.useQuery({
      instructorId: instructor.id,
      year,
      month,
    });

    if (schedule) {
      setScheduleData({
        year,
        month,
        workDates: JSON.parse(schedule.workDates),
        workHours: schedule.workHours || "",
        classContent: schedule.classContent || "",
      });
    } else {
      setScheduleData({
        year,
        month,
        workDates: [],
        workHours: "",
        classContent: "",
      });
    }
    
    setIsScheduleDialogOpen(true);
  };

  const toggleWorkDate = (date: number) => {
    setScheduleData((prev) => ({
      ...prev,
      workDates: prev.workDates.includes(date)
        ? prev.workDates.filter((d) => d !== date)
        : [...prev.workDates, date].sort((a, b) => a - b),
    }));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <header className="border-b bg-card/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setLocation("/dashboard")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-2xl font-bold">강사 관리</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={toggleTheme}>
              {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>
          </div>
        </div>
      </header>

      <main className="container py-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex justify-end">
            <Button onClick={() => setIsAddDialogOpen(true)}>
              <Plus className="h-5 w-5 mr-2" />
              강사 추가
            </Button>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {instructors.map((instructor) => (
              <Card key={instructor.id} className="hover:shadow-lg transition-all duration-300">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>{instructor.name}</span>
                    <div className="flex gap-2">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setEditInstructor(instructor);
                          setIsEditDialogOpen(true);
                        }}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setSelectedInstructor(instructor);
                          setIsDeleteDialogOpen(true);
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="text-sm text-muted-foreground">연락처</p>
                    <p className="font-medium">{instructor.phone}</p>
                  </div>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => openScheduleDialog(instructor)}
                  >
                    <CalendarIcon className="h-4 w-4 mr-2" />
                    스케줄 관리
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          {instructors.length === 0 && (
            <div className="text-center py-12">
              <p className="text-muted-foreground">등록된 강사가 없습니다</p>
            </div>
          )}
        </div>
      </main>

      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>강사 추가</DialogTitle>
            <DialogDescription>새로운 강사 정보를 입력하세요</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">이름</Label>
              <Input
                id="name"
                value={newInstructor.name}
                onChange={(e) => setNewInstructor({ ...newInstructor, name: e.target.value })}
                placeholder="홍길동"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">연락처</Label>
              <Input
                id="phone"
                value={newInstructor.phone}
                onChange={(e) => setNewInstructor({ ...newInstructor, phone: e.target.value })}
                placeholder="010-1234-5678"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
              취소
            </Button>
            <Button
              onClick={() => createInstructorMutation.mutate(newInstructor)}
              disabled={!newInstructor.name || !newInstructor.phone}
            >
              추가
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>강사 정보 수정</DialogTitle>
            <DialogDescription>강사 정보를 수정하세요</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">이름</Label>
              <Input
                id="edit-name"
                value={editInstructor.name}
                onChange={(e) => setEditInstructor({ ...editInstructor, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-phone">연락처</Label>
              <Input
                id="edit-phone"
                value={editInstructor.phone}
                onChange={(e) => setEditInstructor({ ...editInstructor, phone: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              취소
            </Button>
            <Button
              onClick={() => updateInstructorMutation.mutate(editInstructor)}
              disabled={!editInstructor.name || !editInstructor.phone}
            >
              저장
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>강사 삭제</AlertDialogTitle>
            <AlertDialogDescription>
              정말로 이 강사를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => selectedInstructor && deleteInstructorMutation.mutate({ id: selectedInstructor.id })}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={isScheduleDialogOpen} onOpenChange={setIsScheduleDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {selectedInstructor?.name} 강사 - {scheduleData.year}년 {scheduleData.month}월 스케줄
            </DialogTitle>
            <DialogDescription>근무 일자와 시간, 강의 내용을 입력하세요</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>근무 일자 선택</Label>
              <div className="grid grid-cols-7 gap-2">
                {Array.from({ length: 31 }, (_, i) => i + 1).map((date) => (
                  <Button
                    key={date}
                    variant={scheduleData.workDates.includes(date) ? "default" : "outline"}
                    size="sm"
                    onClick={() => toggleWorkDate(date)}
                    className="h-10"
                  >
                    {date}
                  </Button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="workHours">근무 시간</Label>
              <Input
                id="workHours"
                value={scheduleData.workHours}
                onChange={(e) => setScheduleData({ ...scheduleData, workHours: e.target.value })}
                placeholder="예: 09:00 - 18:00"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="classContent">강의 내용</Label>
              <Textarea
                id="classContent"
                value={scheduleData.classContent}
                onChange={(e) => setScheduleData({ ...scheduleData, classContent: e.target.value })}
                placeholder="강의 내용을 입력하세요"
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsScheduleDialogOpen(false)}>
              취소
            </Button>
            <Button
              onClick={() => {
                if (selectedInstructor) {
                  createOrUpdateScheduleMutation.mutate({
                    instructorId: selectedInstructor.id,
                    ...scheduleData,
                  });
                }
              }}
            >
              저장
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
