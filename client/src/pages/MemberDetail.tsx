import { useState, useEffect } from "react";
import { useLocation, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ArrowLeft, Save, Trash2, Plus, Calendar as CalendarIcon } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";

export default function MemberDetail() {
  const [, params] = useRoute("/members/:id");
  const [, setLocation] = useLocation();
  const memberId = params?.id ? parseInt(params.id) : 0;

  const [memberData, setMemberData] = useState({ name: "", phone: "", notes: "", registeredDate: "" });
  const [hasChanges, setHasChanges] = useState(false);
  const [hasMembershipChanges, setHasMembershipChanges] = useState(false);
  const [isBackConfirmOpen, setIsBackConfirmOpen] = useState(false);
  const [originalMemberData, setOriginalMemberData] = useState({ name: "", phone: "", notes: "", registeredDate: "" });
  const [originalMembershipData, setOriginalMembershipData] = useState<{ startDate: string; endDate: string } | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isSaveConfirmOpen, setIsSaveConfirmOpen] = useState(false);
  const [isMembershipDialogOpen, setIsMembershipDialogOpen] = useState(false);
  const [isExtendDialogOpen, setIsExtendDialogOpen] = useState(false);
  const [selectedExtendProductId, setSelectedExtendProductId] = useState<number | null>(null);
  const [isStatusDialogOpen, setIsStatusDialogOpen] = useState(false);
  const [targetStatus, setTargetStatus] = useState<"active" | "on_hold">("active");
  const [isRefundDialogOpen, setIsRefundDialogOpen] = useState(false);
  const [tempStartDate, setTempStartDate] = useState<Date | undefined>(undefined);
  const [tempEndDate, setTempEndDate] = useState<Date | undefined>(undefined);
  const [isStartDateOpen, setIsStartDateOpen] = useState(false);
  const [isEndDateOpen, setIsEndDateOpen] = useState(false);
  
  const [newMembership, setNewMembership] = useState({
    productId: 0,
    productName: "",
    startDate: new Date(),
    endDate: new Date(),
  });
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);

  const { data: admin } = trpc.admin.me.useQuery();
  const { data: member, refetch: refetchMember } = trpc.members.getById.useQuery({ id: memberId });
  const { data: membership, refetch: refetchMembership } = trpc.memberships.getActive.useQuery(
    { memberId },
    { enabled: !!memberId && memberId > 0 }
  );
  const { data: products = [] } = trpc.membershipProducts.list.useQuery(undefined, {
    enabled: !!admin,
  });

  const updateMemberMutation = trpc.members.update.useMutation({
    onSuccess: () => {
      toast.success("회원 정보가 저장되었습니다");
      setHasChanges(false);
      refetchMember();
    },
  });

  const deleteMemberMutation = trpc.members.delete.useMutation({
    onSuccess: () => {
      toast.success("회원이 삭제되었습니다");
      setLocation("/members");
    },
  });

  const createMembershipMutation = trpc.memberships.create.useMutation({
    onSuccess: () => {
      toast.success("회원권이 등록되었습니다");
      setIsMembershipDialogOpen(false);
      refetchMembership();
    },
  });

  const updateMembershipMutation = trpc.memberships.update.useMutation({
    onSuccess: () => {
      toast.success("회원권이 수정되었습니다");
      setHasMembershipChanges(false);
      refetchMembership();
    },
  });

  const extendMembershipMutation = trpc.memberships.extendDays.useMutation({
    onSuccess: () => {
      toast.success("회원권 기간이 연장되었습니다");
      setIsExtendDialogOpen(false);
      setSelectedExtendProductId(null);
      refetchMembership();
    },
  });

  const toggleStatusMutation = trpc.memberships.toggleStatus.useMutation({
    onSuccess: () => {
      toast.success(targetStatus === "on_hold" ? "회원권이 홀딩되었습니다" : "회원권이 활성화되었습니다");
      setIsStatusDialogOpen(false);
      refetchMembership();
    },
  });

  const deleteMembershipMutation = trpc.memberships.delete.useMutation({
    onSuccess: () => {
      toast.success("회원권이 삭제되었습니다");
      setIsRefundDialogOpen(false);
      refetchMembership();
    },
  });

  useEffect(() => {
    if (!admin) {
      setLocation("/");
    }
  }, [admin, setLocation]);

  useEffect(() => {
    if (member) {
      const data = {
        name: member.name,
        phone: member.phone,
        notes: member.notes || "",
        registeredDate: member.registeredDate || "",
      };
      setMemberData(data);
      setOriginalMemberData(data);
    }
  }, [member]);

  useEffect(() => {
    if (membership) {
      const data = {
        startDate: membership.startDate,
        endDate: membership.endDate,
      };
      setOriginalMembershipData(data);
    }
  }, [membership]);

  if (!member) {
    return <div className="min-h-screen flex items-center justify-center">로딩 중...</div>;
  }

  const handleFieldChange = (field: string, value: string) => {
    const newData = { ...memberData, [field]: value };
    setMemberData(newData);
    const changed = JSON.stringify(newData) !== JSON.stringify(originalMemberData);
    setHasChanges(changed);
  };

  const handleBack = () => {
    if (hasChanges || hasMembershipChanges) {
      setIsBackConfirmOpen(true);
    } else {
      setLocation("/members");
    }
  };

  const confirmBackWithSave = () => {
    if (hasChanges) {
      updateMemberMutation.mutate({ id: memberId, ...memberData });
    }
    setIsBackConfirmOpen(false);
    setLocation("/members");
  };

  const confirmBackWithoutSave = () => {
    setIsBackConfirmOpen(false);
    setLocation("/members");
  };

  const handleSave = () => {
    if (hasChanges) {
      setIsSaveConfirmOpen(true);
    }
  };

  const confirmSave = () => {
    updateMemberMutation.mutate({ id: memberId, ...memberData });
    setIsSaveConfirmOpen(false);
  };

  const calculateDaysRemaining = (endDate: string) => {
    const end = new Date(endDate);
    const today = new Date();
    const diff = Math.ceil((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return diff;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <header className="border-b bg-card/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={handleBack}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-2xl font-bold">회원 상세</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={handleSave} disabled={!hasChanges}>
              <Save className="h-4 w-4 mr-2" />
              저장
            </Button>
            <Button variant="destructive" onClick={() => setIsDeleteDialogOpen(true)}>
              <Trash2 className="h-4 w-4 mr-2" />
              삭제
            </Button>
          </div>
        </div>
      </header>

      <main className="container py-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>기본 정보</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="name">이름</Label>
                  <Input
                    id="name"
                    value={memberData.name}
                    onChange={(e) => handleFieldChange("name", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">연락처</Label>
                  <Input
                    id="phone"
                    value={memberData.phone}
                    onChange={(e) => handleFieldChange("phone", e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="registeredDate">최초 회원 등록일</Label>
                <Input
                  id="registeredDate"
                  type="date"
                  value={memberData.registeredDate || ""}
                  onChange={(e) => handleFieldChange("registeredDate", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes">특이사항</Label>
                <Textarea
                  id="notes"
                  value={memberData.notes}
                  onChange={(e) => handleFieldChange("notes", e.target.value)}
                  rows={4}
                  placeholder="특이사항을 입력하세요"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>회원권 정보</CardTitle>
              <div className="flex gap-2">
                {membership && (
                  <>
                    {membership.status === "active" ? (
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => {
                          setTargetStatus("on_hold");
                          setIsStatusDialogOpen(true);
                        }}
                      >
                        홀딩
                      </Button>
                    ) : (
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => {
                          setTargetStatus("active");
                          setIsStatusDialogOpen(true);
                        }}
                      >
                        활성화
                      </Button>
                    )}
                    <Button size="sm" onClick={() => setIsExtendDialogOpen(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      기간 연장
                    </Button>
                    <Button 
                      size="sm" 
                      variant="destructive"
                      onClick={() => setIsRefundDialogOpen(true)}
                    >
                      환불
                    </Button>
                  </>
                )}
                {!membership && (
                  <Button size="sm" onClick={() => setIsMembershipDialogOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    회원권 등록
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {membership ? (
                <div className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-3">
                    <div>
                      <Label className="text-sm text-muted-foreground">상품명</Label>
                      <p className="text-lg font-semibold">{membership.productName}</p>
                    </div>
                    <div>
                      <Label className="text-sm text-muted-foreground">상태</Label>
                      <p className="text-lg font-semibold">
                        {membership.status === "on_hold" ? (
                          <span className="text-gray-600 dark:text-gray-400">홀딩</span>
                        ) : calculateDaysRemaining(membership.endDate) <= 0 ? (
                          <span className="text-red-600 dark:text-red-400">만료</span>
                        ) : (
                          <span className="text-green-600 dark:text-green-400">활성</span>
                        )}
                      </p>
                    </div>
                    <div>
                      <Label className="text-sm text-muted-foreground">남은 기간</Label>
                      <p className="text-lg font-semibold">
                        {membership.status === "on_hold" && membership.holdDaysRemaining ? (
                          <span>{membership.holdDaysRemaining}일 (정지됨)</span>
                        ) : (
                          <span>{Math.max(0, calculateDaysRemaining(membership.endDate))}일</span>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <Label className="text-sm text-muted-foreground">시작일</Label>
                      <Popover open={isStartDateOpen} onOpenChange={setIsStartDateOpen}>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className="w-full justify-start text-left font-normal pointer-events-auto"
                            onClick={() => {
                              setTempStartDate(new Date(membership.startDate));
                              setIsStartDateOpen(true);
                            }}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            <span className="select-none">{membership.startDate}</span>
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={tempStartDate}
                            onSelect={setTempStartDate}
                            initialFocus
                          />
                          <div className="p-3 border-t flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex-1"
                              onClick={() => {
                                setIsStartDateOpen(false);
                                setTempStartDate(undefined);
                              }}
                            >
                              취소
                            </Button>
                            <Button
                              size="sm"
                              className="flex-1"
                              onClick={() => {
                                if (tempStartDate && originalMembershipData) {
                                  const newStartDate = format(tempStartDate, "yyyy-MM-dd");
                                  if (newStartDate !== originalMembershipData.startDate) {
                                    setHasMembershipChanges(true);
                                  }
                                  updateMembershipMutation.mutate({
                                    id: membership.id,
                                    startDate: newStartDate,
                                  });
                                  setIsStartDateOpen(false);
                                  setTempStartDate(undefined);
                                }
                              }}
                              disabled={!tempStartDate}
                            >
                              확인
                            </Button>
                          </div>
                        </PopoverContent>
                      </Popover>
                    </div>
                    <div>
                      <Label className="text-sm text-muted-foreground">종료일</Label>
                      <Popover open={isEndDateOpen} onOpenChange={setIsEndDateOpen}>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className="w-full justify-start text-left font-normal pointer-events-auto"
                            onClick={() => {
                              setTempEndDate(new Date(membership.endDate));
                              setIsEndDateOpen(true);
                            }}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            <span className="select-none">{membership.endDate}</span>
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={tempEndDate}
                            onSelect={setTempEndDate}
                            initialFocus
                          />
                          <div className="p-3 border-t flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex-1"
                              onClick={() => {
                                setIsEndDateOpen(false);
                                setTempEndDate(undefined);
                              }}
                            >
                              취소
                            </Button>
                            <Button
                              size="sm"
                              className="flex-1"
                              onClick={() => {
                                if (tempEndDate && originalMembershipData) {
                                  const newEndDate = format(tempEndDate, "yyyy-MM-dd");
                                  if (newEndDate !== originalMembershipData.endDate) {
                                    setHasMembershipChanges(true);
                                  }
                                  updateMembershipMutation.mutate({
                                    id: membership.id,
                                    endDate: newEndDate,
                                  });
                                  setIsEndDateOpen(false);
                                  setTempEndDate(undefined);
                                }
                              }}
                              disabled={!tempEndDate}
                            >
                              확인
                            </Button>
                          </div>
                        </PopoverContent>
                      </Popover>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground">등록된 회원권이 없습니다</p>
              )}
            </CardContent>
          </Card>
        </div>
      </main>

      <AlertDialog open={isSaveConfirmOpen} onOpenChange={setIsSaveConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>변경사항 저장</AlertDialogTitle>
            <AlertDialogDescription>
              회원 정보를 저장하시겠습니까?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>아니오</AlertDialogCancel>
            <AlertDialogAction onClick={confirmSave}>예</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>회원 삭제</AlertDialogTitle>
            <AlertDialogDescription>
              정말로 이 회원을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteMemberMutation.mutate({ id: memberId })}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={isMembershipDialogOpen} onOpenChange={setIsMembershipDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>회원권 등록</DialogTitle>
            <DialogDescription>새로운 회원권 정보를 입력하세요</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {products.length > 0 && (
              <div className="space-y-2">
                <Label>회원권 상품 선택</Label>
                <div className="grid gap-2 max-h-60 overflow-y-auto">
                  {products.map((product) => (
                    <div
                      key={product.id}
                      className={`p-3 border rounded-lg cursor-pointer transition-all ${
                        selectedProductId === product.id
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50"
                      }`}
                      onClick={() => {
                        setSelectedProductId(product.id);
                        const today = new Date();
                        const endDate = new Date(today);
                        endDate.setDate(endDate.getDate() + product.durationDays);
                        setNewMembership({
                          productId: product.id,
                          productName: product.name,
                          startDate: today,
                          endDate: endDate,
                        });
                      }}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-semibold">{product.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {Math.floor(product.durationDays / 30)}개월 ({product.durationDays}일)
                          </p>
                        </div>
                        <p className="font-bold text-primary">
                          {product.price.toLocaleString()}원
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="productName">상품명 (직접 입력)</Label>
              <Input
                id="productName"
                value={newMembership.productName}
                onChange={(e) => {
                  setSelectedProductId(null);
                  setNewMembership({ ...newMembership, productName: e.target.value });
                }}
                placeholder="예: 월 10회 회원권"
              />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>시작일</Label>
                <Input
                  type="date"
                  value={format(newMembership.startDate, "yyyy-MM-dd")}
                  onChange={(e) => setNewMembership({ ...newMembership, startDate: new Date(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label>종료일</Label>
                <Input
                  type="date"
                  value={format(newMembership.endDate, "yyyy-MM-dd")}
                  onChange={(e) => setNewMembership({ ...newMembership, endDate: new Date(e.target.value) })}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsMembershipDialogOpen(false)}>
              취소
            </Button>
            <Button
              onClick={() => {
                createMembershipMutation.mutate({
                  memberId,
                  productName: newMembership.productName,
                  startDate: format(newMembership.startDate, "yyyy-MM-dd"),
                  endDate: format(newMembership.endDate, "yyyy-MM-dd"),
                });
              }}
              disabled={!newMembership.productName}
            >
              등록
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isExtendDialogOpen} onOpenChange={(open) => {
        setIsExtendDialogOpen(open);
        if (!open) {
          setSelectedExtendProductId(null);
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>회원권 기간 연장</DialogTitle>
            <DialogDescription>
              연장할 회원권 상품을 선택하세요
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>회원권 상품 선택</Label>
              <div className="grid gap-2 max-h-[300px] overflow-y-auto">
                {products.map((product) => (
                  <div
                    key={product.id}
                    className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                      selectedExtendProductId === product.id
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/50"
                    }`}
                    onClick={() => setSelectedExtendProductId(product.id)}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-semibold">{product.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {Math.floor(product.durationDays / 30)}개월 ({product.durationDays}일)
                        </p>
                      </div>
                      <p className="font-bold text-primary">
                        {product.price.toLocaleString()}원
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {membership && selectedExtendProductId && (() => {
              const today = new Date();
              const currentEndDate = new Date(membership.endDate);
              const isExpired = currentEndDate < today;
              const baseDate = isExpired ? today : currentEndDate;
              const durationDays = products.find((p) => p.id === selectedExtendProductId)?.durationDays || 0;
              const newEndDate = new Date(baseDate.getTime() + durationDays * 24 * 60 * 60 * 1000);
              
              return (
                <div className="p-4 bg-muted rounded-lg space-y-1">
                  <p className="text-sm text-muted-foreground">현재 종료일: {membership.endDate}</p>
                  {isExpired && (
                    <p className="text-sm text-amber-600 dark:text-amber-400">
                      * 만료된 회원권입니다. 오늘 날짜를 기준으로 연장됩니다.
                    </p>
                  )}
                  <p className="text-sm font-semibold">
                    연장 후 종료일: {format(newEndDate, "yyyy-MM-dd")}
                  </p>
                </div>
              );
            })()}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsExtendDialogOpen(false)}>
              취소
            </Button>
            <Button
              onClick={() => {
                if (membership && selectedExtendProductId) {
                  const selectedProduct = products.find((p) => p.id === selectedExtendProductId);
                  if (selectedProduct) {
                    extendMembershipMutation.mutate({
                      id: membership.id,
                      days: selectedProduct.durationDays,
                    });
                  }
                }
              }}
              disabled={!selectedExtendProductId}
            >
              연장
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isStatusDialogOpen} onOpenChange={setIsStatusDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {targetStatus === "on_hold" ? "회원권 홀딩" : "회원권 활성화"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {targetStatus === "on_hold" ? (
                <>
                  회원권을 홀딩하시겠습니까? 현재 남은 일수가 저장되고 종료일이 정지됩니다.
                  {membership && (
                    <div className="mt-2 p-3 bg-muted rounded-lg">
                      <p className="text-sm font-semibold">
                        현재 남은 기간: {calculateDaysRemaining(membership.endDate)}일
                      </p>
                    </div>
                  )}
                </>
              ) : (
                <>
                  회원권을 활성화하시겠습니까? 오늘 날짜를 기준으로 저장된 남은 일수가 추가됩니다.
                  {membership && membership.holdDaysRemaining && (
                    <div className="mt-2 p-3 bg-muted rounded-lg">
                      <p className="text-sm font-semibold">
                        저장된 남은 일수: {membership.holdDaysRemaining}일
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        새 종료일: {format(
                          new Date(new Date().getTime() + membership.holdDaysRemaining * 24 * 60 * 60 * 1000),
                          "yyyy년 MM월 dd일"
                        )}
                      </p>
                    </div>
                  )}
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>아니오</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (membership) {
                  toggleStatusMutation.mutate({
                    id: membership.id,
                    status: targetStatus,
                  });
                }
              }}
            >
              예
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 환불 확인 Dialog */}
      <AlertDialog open={isRefundDialogOpen} onOpenChange={setIsRefundDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>회원권 환불</AlertDialogTitle>
            <AlertDialogDescription>
              회원권 정보를 삭제하시겠습니까?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>아니오</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (membership) {
                  deleteMembershipMutation.mutate({ id: membership.id });
                }
              }}
            >
              예
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={isBackConfirmOpen} onOpenChange={setIsBackConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>변경사항 저장</AlertDialogTitle>
            <AlertDialogDescription>
              변경된 내용이 있습니다. 저장하시겠습니까?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={confirmBackWithoutSave}>아니오</AlertDialogCancel>
            <AlertDialogAction onClick={confirmBackWithSave}>예</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
