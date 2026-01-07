import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ArrowLeft, Save } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { useFontSize } from "@/contexts/FontSizeContext";
import { Moon, Sun } from "lucide-react";

export default function Settings() {
  const [, setLocation] = useLocation();
  const [newUsername, setNewUsername] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const { theme, toggleTheme } = useTheme();
  const { fontSize, setFontSize } = useFontSize();

  const { data: admin, isLoading } = trpc.admin.me.useQuery();

  const changeUsernameMutation = trpc.admin.changeUsername.useMutation({
    onSuccess: (data) => {
      toast.success("아이디가 변경되었습니다");
      setNewUsername("");
      window.location.reload();
    },
    onError: (error) => {
      toast.error(error.message || "아이디 변경 실패");
    },
  });

  const changePasswordMutation = trpc.admin.changePassword.useMutation({
    onSuccess: () => {
      toast.success("비밀번호가 변경되었습니다");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    },
    onError: (error) => {
      toast.error(error.message || "비밀번호 변경 실패");
    },
  });

  useEffect(() => {
    if (!isLoading && !admin) {
      setLocation("/");
    }
  }, [admin, isLoading, setLocation]);

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center">로딩 중...</div>;
  }

  if (!admin) {
    return null;
  }

  const handleChangeUsername = () => {
    if (!newUsername) {
      toast.error("새 아이디를 입력하세요");
      return;
    }
    if (newUsername.length < 3) {
      toast.error("아이디는 3자 이상이어야 합니다");
      return;
    }
    changeUsernameMutation.mutate({ newUsername });
  };

  const handleChangePassword = () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error("모든 필드를 입력하세요");
      return;
    }
    if (newPassword.length < 4) {
      toast.error("새 비밀번호는 4자 이상이어야 합니다");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("새 비밀번호가 일치하지 않습니다");
      return;
    }
    changePasswordMutation.mutate({ currentPassword, newPassword });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <header className="border-b bg-card/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="container flex items-center justify-between h-16">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => setLocation("/dashboard")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-2xl font-bold">설정</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={toggleTheme}>
              {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>
          </div>
        </div>
      </header>

      <main className="container py-8">
        <div className="max-w-2xl mx-auto space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>계정 정보</CardTitle>
              <CardDescription>현재 로그인한 계정: {admin.username}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="newUsername">새 아이디</Label>
                <div className="flex gap-2">
                  <Input
                    id="newUsername"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="새 아이디 입력"
                    className="flex-1"
                  />
                  <Button
                    onClick={handleChangeUsername}
                    disabled={!newUsername || changeUsernameMutation.isPending}
                  >
                    <Save className="h-4 w-4 mr-2" />
                    변경
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground">
                  아이디는 3자 이상이어야 합니다
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>비밀번호 변경</CardTitle>
              <CardDescription>보안을 위해 정기적으로 비밀번호를 변경하세요</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="currentPassword">현재 비밀번호</Label>
                <Input
                  id="currentPassword"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="현재 비밀번호"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="newPassword">새 비밀번호</Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="새 비밀번호 (4자 이상)"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">새 비밀번호 확인</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="새 비밀번호 확인"
                />
              </div>
              <Button
                onClick={handleChangePassword}
                disabled={
                  !currentPassword ||
                  !newPassword ||
                  !confirmPassword ||
                  changePasswordMutation.isPending
                }
                className="w-full"
              >
                <Save className="h-4 w-4 mr-2" />
                비밀번호 변경
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>테마 설정</CardTitle>
              <CardDescription>화면 테마를 변경할 수 있습니다</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">현재 테마</p>
                  <p className="text-sm text-muted-foreground">
                    {theme === "dark" ? "다크 모드" : "라이트 모드"}
                  </p>
                </div>
                <Button onClick={toggleTheme} variant="outline">
                  {theme === "dark" ? (
                    <>
                      <Sun className="h-4 w-4 mr-2" />
                      라이트 모드로 전환
                    </>
                  ) : (
                    <>
                      <Moon className="h-4 w-4 mr-2" />
                      다크 모드로 전환
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>글자 크기 설정</CardTitle>
              <CardDescription>화면의 모든 글자 크기를 조절할 수 있습니다</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">현재 글자 크기</p>
                    <p className="text-sm text-muted-foreground">{fontSize}%</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {[80, 90, 100, 110, 120].map((size) => (
                    <Button
                      key={size}
                      onClick={() => setFontSize(size)}
                      variant={fontSize === size ? "default" : "outline"}
                      size="sm"
                    >
                      {size}%
                    </Button>
                  ))}
                </div>
                <p className="text-sm text-muted-foreground">
                  글자 크기를 조절하면 화면의 모든 텍스트 크기가 비율에 맞춰 변경됩니다.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
