import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  LayoutDashboard,
  FileText,
  MessageCircle,
  Heart,
  Tag,
  Eye,
  EyeOff,
  TrendingUp,
  Users,
  Loader2,
  Download,
  Feather
} from "lucide-react";

export default function Admin() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);
  const [isBackingUp, setIsBackingUp] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const user = await base44.auth.me();
        if (user.role !== "admin") {
          navigate(createPageUrl("Home"));
          return;
        }
        setCurrentUser(user);
      } catch (error) {
        base44.auth.redirectToLogin(window.location.pathname);
      }
    };
    checkAuth();
  }, [navigate]);

  const { data: posts = [] } = useQuery({
    queryKey: ["admin-posts"],
    queryFn: () => base44.entities.BlogPost.list("-created_date", 1000),
    enabled: !!currentUser,
  });

  const { data: comments = [] } = useQuery({
    queryKey: ["admin-comments"],
    queryFn: () => base44.entities.Comment.list("-created_date", 1000),
    enabled: !!currentUser,
  });

  const { data: guestbookEntries = [] } = useQuery({
    queryKey: ["admin-guestbook"],
    queryFn: () => base44.entities.GuestbookEntry.list("-created_date", 1000),
    enabled: !!currentUser,
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: () => base44.entities.Category.list("order", 100),
    enabled: !!currentUser,
  });

  const handleBackup = async () => {
    setIsBackingUp(true);
    try {
      const backupData = {
        backup_date: new Date().toISOString(),
        blog_info: {
          total_posts: posts.length,
          total_comments: comments.length,
          total_guestbook_entries: guestbookEntries.length,
          total_categories: categories.length,
        },
        categories: categories,
        posts: posts,
        comments: comments,
        guestbook_entries: guestbookEntries,
      };

      const dataStr = JSON.stringify(backupData, null, 2);
      const dataBlob = new Blob([dataStr], { type: "application/json" });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `blog-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      alert("백업 중 오류가 발생했습니다.");
      console.error("Backup error:", error);
    } finally {
      setIsBackingUp(false);
    }
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-emerald-600" />
      </div>
    );
  }

  const publicPosts = posts.filter(p => p.is_public);
  const privatePosts = posts.filter(p => !p.is_public);
  const secretComments = comments.filter(c => c.is_secret);
  const uniqueAuthors = new Set(posts.map(p => p.author_email).filter(Boolean));
  const uniqueCommenters = new Set(comments.map(c => c.author_email).filter(Boolean));

  // 카테고리별 게시글 수
  const postsByCategory = categories.map(cat => ({
    name: cat.name,
    count: posts.filter(p => p.category_id === cat.id).length
  }));

  // 최근 7일간 활동
  const last7Days = Array.from({length: 7}, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - i);
    return date.toISOString().split('T')[0];
  }).reverse();

  const postsByDay = last7Days.map(day => ({
    date: day,
    count: posts.filter(p => p.created_date.startsWith(day)).length
  }));

  const commentsByDay = last7Days.map(day => ({
    date: day,
    count: comments.filter(c => c.created_date.startsWith(day)).length
  }));

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8" style={{ backgroundColor: '#F9F7F5' }}>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full flex items-center justify-center shadow-lg" style={{ background: 'linear-gradient(135deg, #6E9C83 0%, #8ab09a 100%)' }}>
                <Feather className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold" style={{ color: '#2B2B2B' }}>관리자 대시보드</h1>
                <p style={{ color: '#7A7070' }}>블로그 통계 및 관리</p>
              </div>
            </div>
            <Button
              onClick={handleBackup}
              disabled={isBackingUp}
              className="text-white shadow-sm"
              style={{ background: 'linear-gradient(to right, #6E9C83, #8ab09a)' }}
            >
              {isBackingUp ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  백업 중...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 mr-2" />
                  전체 백업
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          <Link to={createPageUrl("AdminCategories")}>
            <Card className="border cursor-pointer" style={{ borderColor: '#6E9C83', backgroundColor: 'white' }}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm mb-1" style={{ color: '#7A7070' }}>카테고리 관리</p>
                    <p className="text-2xl font-bold" style={{ color: '#6E9C83' }}>{categories.length}개</p>
                  </div>
                  <Tag className="w-10 h-10" style={{ color: '#6E9C83' }} />
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link to={createPageUrl("AdminContent")}>
            <Card className="border cursor-pointer" style={{ borderColor: '#BACDD1', backgroundColor: 'white' }}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm mb-1" style={{ color: '#7A7070' }}>콘텐츠 관리</p>
                    <p className="text-2xl font-bold" style={{ color: '#BACDD1' }}>{posts.length + comments.length + guestbookEntries.length}</p>
                  </div>
                  <FileText className="w-10 h-10" style={{ color: '#BACDD1' }} />
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link to={createPageUrl("BlogPostEditor")}>
            <Card className="border cursor-pointer" style={{ borderColor: '#D9A4AD', backgroundColor: 'white' }}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm mb-1" style={{ color: '#7A7070' }}>새 글 작성</p>
                    <p className="text-lg font-semibold" style={{ color: '#D9A4AD' }}>글쓰기</p>
                  </div>
                  <FileText className="w-10 h-10" style={{ color: '#D9A4AD' }} />
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>

        {/* Backup Info Card */}
        <Card className="border mb-8" style={{ borderColor: '#CFC7C3', backgroundColor: '#EFEAE6' }}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2" style={{ color: '#6E9C83' }}>
              <Download className="w-5 h-5" />
              백업 정보
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="mb-1" style={{ color: '#7A7070' }}>게시글</p>
                <p className="text-2xl font-bold" style={{ color: '#6E9C83' }}>{posts.length}</p>
              </div>
              <div>
                <p className="mb-1" style={{ color: '#7A7070' }}>댓글</p>
                <p className="text-2xl font-bold" style={{ color: '#6E9C83' }}>{comments.length}</p>
              </div>
              <div>
                <p className="mb-1" style={{ color: '#7A7070' }}>방명록</p>
                <p className="text-2xl font-bold" style={{ color: '#6E9C83' }}>{guestbookEntries.length}</p>
              </div>
              <div>
                <p className="mb-1" style={{ color: '#7A7070' }}>카테고리</p>
                <p className="text-2xl font-bold" style={{ color: '#6E9C83' }}>{categories.length}</p>
              </div>
            </div>
            <p className="text-xs mt-4" style={{ color: '#7A7070' }}>
              백업 파일은 JSON 형식으로 다운로드되며, 모든 게시글, 댓글, 방명록, 카테고리 정보가 포함됩니다.
            </p>
          </CardContent>
        </Card>

        {/* Statistics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="border" style={{ borderColor: '#CFC7C3', backgroundColor: 'white' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2" style={{ color: '#7A7070' }}>
                <FileText className="w-4 h-4" />
                게시글
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold mb-2" style={{ color: '#6E9C83' }}>{posts.length}</div>
              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-1" style={{ color: '#6E9C83' }}>
                  <Eye className="w-4 h-4" />
                  <span>{publicPosts.length} 공개</span>
                </div>
                <div className="flex items-center gap-1" style={{ color: '#D9A4AD' }}>
                  <EyeOff className="w-4 h-4" />
                  <span>{privatePosts.length} 비공개</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border" style={{ borderColor: '#CFC7C3', backgroundColor: 'white' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2" style={{ color: '#7A7070' }}>
                <MessageCircle className="w-4 h-4" />
                댓글
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold mb-2" style={{ color: '#BACDD1' }}>{comments.length}</div>
              <div className="text-sm" style={{ color: '#7A7070' }}>
                비밀 댓글 {secretComments.length}개
              </div>
            </CardContent>
          </Card>

          <Card className="border" style={{ borderColor: '#CFC7C3', backgroundColor: 'white' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2" style={{ color: '#7A7070' }}>
                <Heart className="w-4 h-4" />
                방명록
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold mb-2" style={{ color: '#D9A4AD' }}>{guestbookEntries.length}</div>
              <div className="text-sm" style={{ color: '#7A7070' }}>
                총 응원 메시지
              </div>
            </CardContent>
          </Card>

          <Card className="border" style={{ borderColor: '#CFC7C3', backgroundColor: 'white' }}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2" style={{ color: '#7A7070' }}>
                <Users className="w-4 h-4" />
                활동 사용자
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold mb-2" style={{ color: '#BFB0BD' }}>
                {uniqueAuthors.size + uniqueCommenters.size}
              </div>
              <div className="text-sm" style={{ color: '#7A7070' }}>
                작성자 및 댓글 작성자
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Category Distribution */}
          <Card className="border" style={{ borderColor: '#CFC7C3', backgroundColor: 'white' }}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2" style={{ color: '#6E9C83' }}>
                <Tag className="w-5 h-5" />
                카테고리별 게시글 분포
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {postsByCategory.length > 0 ? (
                  postsByCategory.map((cat, idx) => (
                    <div key={idx} className="flex items-center gap-3">
                      <div className="w-24 text-sm font-medium" style={{ color: '#2B2B2B' }}>{cat.name}</div>
                      <div className="flex-1 rounded-full h-8 overflow-hidden" style={{ backgroundColor: '#EFEAE6' }}>
                        <div
                          className="h-full flex items-center justify-end pr-3 text-white text-sm font-semibold transition-all duration-500"
                          style={{
                            background: 'linear-gradient(to right, #6E9C83, #8ab09a)',
                            width: `${posts.length > 0 ? (cat.count / posts.length) * 100 : 0}%`,
                            minWidth: cat.count > 0 ? '40px' : '0'
                          }}
                        >
                          {cat.count > 0 && cat.count}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-center py-8" style={{ color: '#7A7070' }}>카테고리가 없습니다</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card className="border" style={{ borderColor: '#CFC7C3', backgroundColor: 'white' }}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2" style={{ color: '#6E9C83' }}>
                <TrendingUp className="w-5 h-5" />
                최근 7일 활동
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-medium mb-2" style={{ color: '#2B2B2B' }}>게시글</p>
                  <div className="flex items-end gap-1 h-24">
                    {postsByDay.map((day, idx) => {
                      const maxCount = Math.max(...postsByDay.map(d => d.count), 1);
                      const height = (day.count / maxCount) * 100;
                      return (
                        <div key={idx} className="flex-1 flex flex-col items-center gap-1">
                          <div className="w-full rounded-t flex items-end justify-center relative group" style={{ backgroundColor: '#EFEAE6' }}>
                            <div
                              className="w-full rounded-t transition-all duration-500 flex items-start justify-center pt-1"
                              style={{
                                background: 'linear-gradient(to top, #6E9C83, #8ab09a)',
                                height: `${height}%`,
                                minHeight: day.count > 0 ? '20px' : '0'
                              }}
                            >
                              {day.count > 0 && (
                                <span className="text-xs text-white font-semibold">{day.count}</span>
                              )}
                            </div>
                          </div>
                          <span className="text-xs" style={{ color: '#7A7070' }}>{day.date.split('-')[2]}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium mb-2" style={{ color: '#2B2B2B' }}>댓글</p>
                  <div className="flex items-end gap-1 h-24">
                    {commentsByDay.map((day, idx) => {
                      const maxCount = Math.max(...commentsByDay.map(d => d.count), 1);
                      const height = (day.count / maxCount) * 100;
                      return (
                        <div key={idx} className="flex-1 flex flex-col items-center gap-1">
                          <div className="w-full rounded-t flex items-end justify-center" style={{ backgroundColor: '#EFEAE6' }}>
                            <div
                              className="w-full rounded-t transition-all duration-500 flex items-start justify-center pt-1"
                              style={{
                                background: 'linear-gradient(to top, #BACDD1, #d1e4e8)',
                                height: `${height}%`,
                                minHeight: day.count > 0 ? '20px' : '0'
                              }}
                            >
                              {day.count > 0 && (
                                <span className="text-xs text-white font-semibold">{day.count}</span>
                              )}
                            </div>
                          </div>
                          <span className="text-xs" style={{ color: '#7A7070' }}>{day.date.split('-')[2]}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Posts */}
        <Card className="border" style={{ borderColor: '#CFC7C3', backgroundColor: 'white' }}>
          <CardHeader>
            <CardTitle style={{ color: '#2B2B2B' }}>최근 게시글</CardTitle>
            <CardDescription style={{ color: '#7A7070' }}>최근 작성된 5개의 게시글</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {posts.slice(0, 5).map((post) => {
                const category = categories.find(c => c.id === post.category_id);
                return (
                  <Link
                    key={post.id}
                    to={`${createPageUrl("BlogPostDetail")}?slug=${post.slug}`}
                    className="flex items-center justify-between p-3 rounded-lg transition-colors border"
                    style={{ borderColor: '#CFC7C3', backgroundColor: 'white' }}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-semibold" style={{ color: '#2B2B2B' }}>{post.title}</h4>
                        {!post.is_public && (
                          <span className="text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: '#fef8f9', color: '#D9A4AD' }}>비공개</span>
                        )}
                      </div>
                      <p className="text-sm" style={{ color: '#7A7070' }}>
                        {category?.name || '카테고리 없음'} • {new Date(post.created_date).toLocaleDateString('ko-KR')}
                      </p>
                    </div>
                  </Link>
                );
              })}
              {posts.length === 0 && (
                <p className="text-center py-8" style={{ color: '#7A7070' }}>게시글이 없습니다</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}