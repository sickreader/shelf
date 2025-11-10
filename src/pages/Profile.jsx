import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ArrowLeft, Save, Loader2, User } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function Profile() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [currentUser, setCurrentUser] = useState(null);
  const [displayName, setDisplayName] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const user = await base44.auth.me();
        setCurrentUser(user);
        setDisplayName(user.display_name || "");
      } catch (error) {
        base44.auth.redirectToLogin(window.location.pathname);
      } finally {
        setIsLoading(false);
      }
    };
    fetchUser();
  }, []);

  const updateProfileMutation = useMutation({
    mutationFn: async (data) => {
      return await base44.auth.updateMe(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries();
      alert("프로필이 저장되었습니다!");
      navigate(createPageUrl("Home"));
    },
  });

  const handleSave = () => {
    if (!displayName.trim()) {
      alert("닉네임을 입력해주세요.");
      return;
    }

    updateProfileMutation.mutate({
      display_name: displayName.trim(),
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        <Button
          variant="ghost"
          onClick={() => navigate(createPageUrl("Home"))}
          className="mb-6"
          style={{ color: '#7A7070' }}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          돌아가기
        </Button>

        <Card className="border shadow-sm" style={{ borderColor: '#CFC7C3', backgroundColor: 'white' }}>
          <CardHeader className="border-b" style={{ borderColor: '#CFC7C3', backgroundColor: '#EFEAE6' }}>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #6E9C83 0%, #8ab09a 100%)' }}>
                <User className="w-6 h-6 text-white" />
              </div>
              <div>
                <CardTitle className="text-2xl font-bold" style={{ color: '#2B2B2B' }}>
                  프로필 설정
                </CardTitle>
                <CardDescription style={{ color: '#7A7070' }}>블로그에서 사용할 닉네임을 설정하세요</CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-8 space-y-6">
            <Alert style={{ backgroundColor: '#f0f7ff', borderColor: '#BACDD1' }}>
              <AlertDescription className="text-sm" style={{ color: '#2B2B2B' }}>
                여기서 설정한 닉네임은 게시글, 댓글, 방명록 등 모든 활동에서 표시됩니다.
                구글 계정 정보는 공개되지 않습니다.
              </AlertDescription>
            </Alert>

            {/* 현재 계정 정보 */}
            <div className="p-4 rounded-lg" style={{ backgroundColor: '#EFEAE6', border: '1px solid #CFC7C3' }}>
              <h3 className="text-sm font-semibold mb-2" style={{ color: '#2B2B2B' }}>연결된 계정</h3>
              <p className="text-sm" style={{ color: '#7A7070' }}>{currentUser?.email}</p>
              {currentUser?.role === "admin" && (
                <span className="inline-block mt-2 text-xs px-2 py-1 rounded-full font-medium" style={{
                  backgroundColor: '#EFEAE6',
                  color: '#6E9C83',
                  border: '1px solid #6E9C83'
                }}>
                  관리자
                </span>
              )}
            </div>

            {/* 닉네임 입력 */}
            <div className="space-y-2">
              <Label htmlFor="display-name" className="text-lg font-semibold" style={{ color: '#2B2B2B' }}>
                닉네임 *
              </Label>
              <Input
                id="display-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="블로그에서 사용할 닉네임"
                className="text-lg"
                style={{ borderColor: '#CFC7C3' }}
              />
              <p className="text-sm" style={{ color: '#7A7070' }}>
                2~20자 이내로 입력해주세요. 언제든지 변경할 수 있습니다.
              </p>
            </div>

            {/* 미리보기 */}
            {displayName && (
              <div className="p-4 rounded-lg border" style={{ backgroundColor: '#f0f9f4', borderColor: '#6E9C83' }}>
                <p className="text-sm mb-2" style={{ color: '#7A7070' }}>미리보기:</p>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #6E9C83 0%, #8ab09a 100%)' }}>
                    <User className="w-4 h-4 text-white" />
                  </div>
                  <span className="font-semibold" style={{ color: '#2B2B2B' }}>{displayName}</span>
                </div>
              </div>
            )}

            {/* 저장 버튼 */}
            <div className="flex justify-end pt-4">
              <Button
                onClick={handleSave}
                disabled={updateProfileMutation.isPending}
                className="px-8 py-6 text-lg text-white"
                style={{ backgroundColor: '#6E9C83' }}
              >
                {updateProfileMutation.isPending ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    저장 중...
                  </>
                ) : (
                  <>
                    <Save className="w-5 h-5 mr-2" />
                    저장하기
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}