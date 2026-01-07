import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ArrowLeft, Plus, Trash2, Edit, DollarSign, Calendar } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { Moon, Sun } from "lucide-react";

export default function MembershipProducts() {
  const [, setLocation] = useLocation();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [newProduct, setNewProduct] = useState({
    name: "",
    durationDays: 30,
    price: 0,
    originalPrice: 0,
  });
  const [editProduct, setEditProduct] = useState<any>({
    id: 0,
    name: "",
    durationDays: 30,
    price: 0,
    originalPrice: 0,
  });
  const { theme, toggleTheme } = useTheme();

  const { data: admin, isLoading: adminLoading } = trpc.admin.me.useQuery();
  const { data: products = [], refetch } = trpc.membershipProducts.list.useQuery(undefined, {
    enabled: !!admin,
  });

  const createProductMutation = trpc.membershipProducts.create.useMutation({
    onSuccess: () => {
      toast.success("회원권 상품이 추가되었습니다");
      setIsAddDialogOpen(false);
      setNewProduct({ name: "", durationDays: 30, price: 0, originalPrice: 0 });
      refetch();
    },
  });

  const updateProductMutation = trpc.membershipProducts.update.useMutation({
    onSuccess: () => {
      toast.success("회원권 상품이 수정되었습니다");
      setIsEditDialogOpen(false);
      refetch();
    },
  });

  const deleteProductMutation = trpc.membershipProducts.delete.useMutation({
    onSuccess: () => {
      toast.success("회원권 상품이 삭제되었습니다");
      setIsDeleteDialogOpen(false);
      setSelectedProduct(null);
      refetch();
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

  const formatPrice = (price: number) => {
    return price.toLocaleString("ko-KR") + " 원";
  };

  const calculateMonths = (days: number) => {
    return Math.floor(days / 30);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <header className="border-b bg-card/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setLocation("/dashboard")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-2xl font-bold">회원권 상품 관리</h1>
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
              상품 추가
            </Button>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <Card key={product.id} className="hover:shadow-xl transition-all duration-300 bg-gradient-to-br from-card to-card/50">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <span className="inline-block px-3 py-1 bg-primary/10 text-primary rounded-full text-xs font-semibold mb-2">
                        회원권
                      </span>
                      <CardTitle className="text-xl">{product.name}</CardTitle>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setEditProduct(product);
                          setIsEditDialogOpen(true);
                        }}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setSelectedProduct(product);
                          setIsDeleteDialogOpen(true);
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-sm">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">이용기간</span>
                    </div>
                    <p className="text-2xl font-bold">{calculateMonths(product.durationDays)}개월</p>
                    <p className="text-xs text-muted-foreground">{product.durationDays}일</p>
                  </div>

                  <div className="pt-4 border-t space-y-2">
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">판매가</span>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <p className="text-2xl font-bold text-primary">{formatPrice(product.price)}</p>
                      {product.originalPrice && product.originalPrice > product.price && (
                        <p className="text-sm text-muted-foreground line-through">
                          {formatPrice(product.originalPrice)}
                        </p>
                      )}
                    </div>
                    {product.originalPrice && product.originalPrice > product.price && (
                      <p className="text-xs text-green-600 dark:text-green-400 font-semibold">
                        {Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}% 할인
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {products.length === 0 && (
            <div className="text-center py-12">
              <p className="text-muted-foreground">등록된 회원권 상품이 없습니다</p>
            </div>
          )}
        </div>
      </main>

      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>회원권 상품 추가</DialogTitle>
            <DialogDescription>새로운 회원권 상품 정보를 입력하세요</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">상품명</Label>
              <Input
                id="name"
                value={newProduct.name}
                onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                placeholder="예: 월 10회 회원권"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="durationDays">이용 기간 (일)</Label>
              <Input
                id="durationDays"
                type="number"
                value={newProduct.durationDays}
                onChange={(e) => setNewProduct({ ...newProduct, durationDays: parseInt(e.target.value) })}
                placeholder="30"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="price">판매가 (원)</Label>
              <Input
                id="price"
                type="number"
                value={newProduct.price}
                onChange={(e) => setNewProduct({ ...newProduct, price: parseInt(e.target.value) })}
                placeholder="110000"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="originalPrice">정가 (원, 선택사항)</Label>
              <Input
                id="originalPrice"
                type="number"
                value={newProduct.originalPrice}
                onChange={(e) => setNewProduct({ ...newProduct, originalPrice: parseInt(e.target.value) })}
                placeholder="150000"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
              취소
            </Button>
            <Button
              onClick={() => createProductMutation.mutate(newProduct)}
              disabled={!newProduct.name || !newProduct.durationDays || !newProduct.price}
            >
              추가
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>회원권 상품 수정</DialogTitle>
            <DialogDescription>회원권 상품 정보를 수정하세요</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">상품명</Label>
              <Input
                id="edit-name"
                value={editProduct.name}
                onChange={(e) => setEditProduct({ ...editProduct, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-durationDays">이용 기간 (일)</Label>
              <Input
                id="edit-durationDays"
                type="number"
                value={editProduct.durationDays}
                onChange={(e) => setEditProduct({ ...editProduct, durationDays: parseInt(e.target.value) })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-price">판매가 (원)</Label>
              <Input
                id="edit-price"
                type="number"
                value={editProduct.price}
                onChange={(e) => setEditProduct({ ...editProduct, price: parseInt(e.target.value) })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-originalPrice">정가 (원, 선택사항)</Label>
              <Input
                id="edit-originalPrice"
                type="number"
                value={editProduct.originalPrice || 0}
                onChange={(e) => setEditProduct({ ...editProduct, originalPrice: parseInt(e.target.value) })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              취소
            </Button>
            <Button
              onClick={() => updateProductMutation.mutate(editProduct)}
              disabled={!editProduct.name || !editProduct.durationDays || !editProduct.price}
            >
              저장
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>회원권 상품 삭제</AlertDialogTitle>
            <AlertDialogDescription>
              정말로 이 회원권 상품을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => selectedProduct && deleteProductMutation.mutate({ id: selectedProduct.id })}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
