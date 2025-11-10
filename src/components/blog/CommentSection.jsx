import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { MessageCircle, Trash2, Loader2, User, Lock, Eye, EyeOff } from "lucide-react";
import { format } from "date-fns";
import { ko } from "date-fns/locale";

export default function CommentSection({ blogPostSlug }) {
  const [newComment, setNewComment] = useState("");
  const [isSecret, setIsSecret] = useState(false);
  const [anonymousName, setAnonymousName] = useState("");
  const [currentUser, setCurrentUser] = useState(null);
  const [visibleCount, setVisibleCount] = useState(10);
  const queryClient = useQueryClient();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const user = await base44.auth.me();
        setCurrentUser(user);
      } catch (error) {
        setCurrentUser(null);
      }
    };
    fetchUser();
  }, []);

  const { data: allComments = [], isLoading } = useQuery({
    queryKey: ["comments", blogPostSlug],
    queryFn: async () => {
      if (!blogPostSlug) return [];
      const comments = await base44.entities.Comment.filter(
        { blog_post_slug: blogPostSlug },
        "-created_date"
      );
      return comments;
    },
    enabled: !!blogPostSlug,
  });

  const createCommentMutation = useMutation({
    mutationFn: async (commentData) => {
      return await base44.entities.Comment.create(commentData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["comments", blogPostSlug]);
      setNewComment("");
      setIsSecret(false);
      setAnonymousName("");
    },
  });

  const deleteCommentMutation = useMutation({
    mutationFn: async (commentId) => {
      return await base44.entities.Comment.delete(commentId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["comments", blogPostSlug]);
    },
  });

  const handleSubmitComment = async (e) => {
    e.preventDefault();
    
    if (!newComment.trim()) {
      alert("댓글 내용을 입력해주세요.");
      return;
    }

    // 비밀 댓글은 로그인 필요
    if (isSecret && !currentUser) {
      alert("비밀 댓글은 로그인이 필요합니다.");
      base44.auth.redirectToLogin();
      return;
    }

    // 익명 댓글인 경우 이름 입력 확인
    if (!currentUser && !anonymousName.trim()) {
      alert("이름을 입력해주세요.");
      return;
    }

    const authorName = currentUser 
      ? (currentUser.display_name || currentUser.full_name)
      : anonymousName.trim();

    const commentData = {
      blog_post_slug: blogPostSlug,
      content: newComment.trim(),
      is_secret: isSecret,
      author_name: authorName,
      author_email: currentUser ? currentUser.email : "",
    };

    createCommentMutation.mutate(commentData);
  };

  const handleDeleteComment = (commentId) => {
    if (confirm("댓글을 삭제하시겠습니까?")) {
      deleteCommentMutation.mutate(commentId);
    }
  };

  const canDeleteComment = (comment) => {
    if (!currentUser) return false;
    return currentUser.role === "admin" || comment.author_email === currentUser.email;
  };

  const canViewComment = (comment) => {
    if (!comment.is_secret) return true;
    if (!currentUser) return false;
    return currentUser.role === "admin" || comment.author_email === currentUser.email;
  };

  const visibleComments = allComments
    .filter(comment => canViewComment(comment))
    .slice(0, visibleCount);
  
  const totalVisibleComments = allComments.filter(comment => canViewComment(comment)).length;
  const hasMore = totalVisibleComments > visibleCount;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xl font-semibold" style={{ color: '#2B2B2B' }}>
        <MessageCircle className="w-6 h-6" style={{ color: '#6E9C83' }} />
        <h3>댓글 {totalVisibleComments}개</h3>
      </div>

      {/* Comment Form */}
      <Card className="border-2 shadow-sm" style={{ borderColor: '#CFC7C3', backgroundColor: 'white' }}>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmitComment} className="space-y-4">
            {/* 사용자 정보 표시 또는 익명 이름 입력 */}
            {currentUser ? (
              <div className="flex items-center gap-2 text-sm mb-2" style={{ color: '#7A7070' }}>
                <User className="w-4 h-4" />
                <span className="font-medium">{currentUser.display_name || currentUser.full_name}</span>
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="anonymous-name" className="text-sm font-medium" style={{ color: '#2B2B2B' }}>
                  이름 (익명)
                </Label>
                <Input
                  id="anonymous-name"
                  value={anonymousName}
                  onChange={(e) => setAnonymousName(e.target.value)}
                  placeholder="이름을 입력하세요"
                  style={{ borderColor: '#CFC7C3' }}
                />
              </div>
            )}

            <Textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="댓글을 작성해주세요..."
              className="min-h-[120px] text-base"
              style={{ borderColor: '#CFC7C3' }}
            />

            {/* 비밀 댓글 체크박스 - 가시성 개선 */}
            <div className="flex items-center space-x-3 p-3 rounded-lg border" style={{ 
              borderColor: isSecret ? '#D9A4AD' : '#CFC7C3',
              backgroundColor: isSecret ? '#fef8f9' : '#F9F7F5'
            }}>
              <Checkbox
                id="secret-comment"
                checked={isSecret}
                onCheckedChange={(checked) => {
                  if (checked && !currentUser) {
                    alert("비밀 댓글은 로그인이 필요합니다.");
                    base44.auth.redirectToLogin();
                    return;
                  }
                  setIsSecret(checked);
                }}
                className="w-5 h-5"
                style={{
                  borderColor: isSecret ? '#D9A4AD' : '#6E9C83',
                  borderWidth: '2px'
                }}
              />
              <Label
                htmlFor="secret-comment"
                className="text-sm font-medium leading-none cursor-pointer flex items-center gap-2"
                style={{ color: isSecret ? '#D9A4AD' : '#2B2B2B' }}
              >
                <Lock className="w-4 h-4" />
                <span>비밀 댓글 {!currentUser && "(로그인 필요)"}</span>
              </Label>
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={createCommentMutation.isPending}
                className="text-white"
                style={{ backgroundColor: '#6E9C83' }}
              >
                {createCommentMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    작성 중...
                  </>
                ) : (
                  "댓글 작성"
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Comments List */}
      {isLoading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="w-8 h-8 animate-spin" style={{ color: '#6E9C83' }} />
        </div>
      ) : allComments.length === 0 ? (
        <Card className="border-2" style={{ borderColor: '#CFC7C3', backgroundColor: 'white' }}>
          <CardContent className="py-12">
            <p className="text-center" style={{ color: '#7A7070' }}>아직 댓글이 없습니다. 첫 댓글을 작성해보세요!</p>
          </CardContent>
        </Card>
      ) : visibleComments.length === 0 ? (
        <Card className="border-2" style={{ borderColor: '#CFC7C3', backgroundColor: 'white' }}>
          <CardContent className="py-12">
            <div className="text-center" style={{ color: '#7A7070' }}>
              <Lock className="w-12 h-12 mx-auto mb-3" style={{ color: '#CFC7C3' }} />
              <p>비밀 댓글은 작성자와 관리자만 볼 수 있습니다.</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {visibleComments.map((comment) => (
            <Card 
              key={comment.id} 
              className="border hover:shadow-md transition-shadow duration-200"
              style={{
                borderColor: comment.is_secret ? '#D9A4AD' : '#CFC7C3',
                backgroundColor: comment.is_secret ? '#fef8f9' : 'white'
              }}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{
                      background: comment.is_secret
                        ? 'linear-gradient(135deg, #D9A4AD 0%, #f0bdc7 100%)'
                        : 'linear-gradient(135deg, #6E9C83 0%, #8ab09a 100%)'
                    }}>
                      {comment.is_secret ? (
                        <Lock className="w-4 h-4 text-white" />
                      ) : (
                        <User className="w-4 h-4 text-white" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium" style={{ color: '#2B2B2B' }}>{comment.author_name}</p>
                        {comment.is_secret && (
                          <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full" style={{
                            backgroundColor: '#fef8f9',
                            color: '#D9A4AD',
                            border: '1px solid #D9A4AD'
                          }}>
                            <Lock className="w-3 h-3" />
                            비밀
                          </span>
                        )}
                        {!comment.author_email && (
                          <span className="text-xs px-2 py-0.5 rounded-full" style={{
                            backgroundColor: '#EFEAE6',
                            color: '#7A7070',
                            border: '1px solid #CFC7C3'
                          }}>
                            익명
                          </span>
                        )}
                      </div>
                      <p className="text-xs" style={{ color: '#7A7070' }}>
                        {format(new Date(comment.created_date), "PPP p", { locale: ko })}
                      </p>
                    </div>
                  </div>
                  {canDeleteComment(comment) && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteComment(comment.id)}
                      className="text-red-500 hover:text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-base leading-relaxed" style={{ color: '#2B2B2B' }}>{comment.content}</p>
              </CardContent>
            </Card>
          ))}

          {hasMore && (
            <div className="flex justify-center pt-4">
              <Button
                variant="outline"
                onClick={() => setVisibleCount((prev) => prev + 10)}
                style={{ borderColor: '#CFC7C3', color: '#7A7070' }}
              >
                더 보기 ({totalVisibleComments - visibleCount}개 남음)
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}