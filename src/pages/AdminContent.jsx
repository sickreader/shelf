import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate, Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  Trash2,
  Loader2,
  FileText,
  MessageCircle,
  Heart,
  Search,
  Eye,
  EyeOff,
  Lock,
  Edit,
  Feather
} from "lucide-react";
import { format } from "date-fns";
import { ko } from "date-fns/locale";

export default function AdminContent() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [currentUser, setCurrentUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("posts");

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
    queryKey: ["categories"],
    queryFn: () => base44.entities.Category.list("order", 100),
    enabled: !!currentUser,
  });

  const deletePostMutation = useMutation({
    mutationFn: (id) => base44.entities.BlogPost.delete(id),
    onSuccess: () => queryClient.invalidateQueries(["admin-posts"]),
  });

  const deleteCommentMutation = useMutation({
    mutationFn: (id) => base44.entities.Comment.delete(id),
    onSuccess: () => queryClient.invalidateQueries(["admin-comments"]),
  });

  const deleteGuestbookMutation = useMutation({
    mutationFn: (id) => base44.entities.GuestbookEntry.delete(id),
    onSuccess: () => queryClient.invalidateQueries(["admin-guestbook"]),
  });

  const togglePostPublicMutation = useMutation({
    mutationFn: ({ id, is_public }) => base44.entities.BlogPost.update(id, { is_public }),
    onSuccess: () => queryClient.invalidateQueries(["admin-posts"]),
  });

  const handleDeletePost = (id) => {
    if (confirm("이 게시글을 삭제하시겠습니까?")) {
      deletePostMutation.mutate(id);
    }
  };

  const handleDeleteComment = (id) => {
    if (confirm("이 댓글을 삭제하시겠습니까?")) {
      deleteCommentMutation.mutate(id);
    }
  };

  const handleDeleteGuestbook = (id) => {
    if (confirm("이 방명록을 삭제하시겠습니까?")) {
      deleteGuestbookMutation.mutate(id);
    }
  };

  const handleTogglePublic = (post) => {
    togglePostPublicMutation.mutate({
      id: post.id,
      is_public: !post.is_public,
    });
  };

  const filteredPosts = posts.filter((post) =>
    post.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredComments = comments.filter((comment) =>
    comment.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredGuestbook = guestbookEntries.filter((entry) =>
    entry.message.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8" style={{ backgroundColor: '#F9F7F5' }}>
      <div className="max-w-6xl mx-auto">
        <Button
          variant="ghost"
          onClick={() => navigate(createPageUrl("Admin"))}
          className="mb-6"
          style={{ color: '#7A7070' }}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          대시보드로
        </Button>

        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-full flex items-center justify-center shadow-lg" style={{ background: 'linear-gradient(135deg, #BACDD1 0%, #d1e4e8 100%)' }}>
              <Feather className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold" style={{ color: '#2B2B2B' }}>콘텐츠 관리</h1>
              <p style={{ color: '#7A7070' }}>게시글, 댓글, 방명록 관리</p>
            </div>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5" style={{ color: '#7A7070' }} />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="검색..."
              className="pl-10 border"
              style={{ borderColor: '#CFC7C3' }}
            />
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3 mb-6" style={{ backgroundColor: '#EFEAE6' }}>
            <TabsTrigger value="posts" className="flex items-center gap-2">
              <FileText className="w-4 h-4" />
              게시글 ({filteredPosts.length})
            </TabsTrigger>
            <TabsTrigger value="comments" className="flex items-center gap-2">
              <MessageCircle className="w-4 h-4" />
              댓글 ({filteredComments.length})
            </TabsTrigger>
            <TabsTrigger value="guestbook" className="flex items-center gap-2">
              <Heart className="w-4 h-4" />
              방명록 ({filteredGuestbook.length})
            </TabsTrigger>
          </TabsList>

          {/* Posts Tab */}
          <TabsContent value="posts">
            <Card className="border" style={{ borderColor: '#CFC7C3', backgroundColor: 'white' }}>
              <CardContent className="pt-6">
                {filteredPosts.length === 0 ? (
                  <p className="text-center py-8" style={{ color: '#7A7070' }}>게시글이 없습니다</p>
                ) : (
                  <div className="space-y-3">
                    {filteredPosts.map((post) => {
                      const category = categories.find(c => c.id === post.category_id);
                      return (
                        <div
                          key={post.id}
                          className="border rounded-lg p-4 transition-all"
                          style={{ borderColor: '#CFC7C3', backgroundColor: 'white' }}
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2 flex-wrap">
                                <Link
                                  to={`${createPageUrl("BlogPostDetail")}?slug=${post.slug}`}
                                  className="font-semibold text-lg hover:opacity-70"
                                  style={{ color: '#6E9C83' }}
                                >
                                  {post.title}
                                </Link>
                                {category && (
                                  <span className={`${category.color_class} border text-sm px-2 py-1 rounded-md`}>
                                    {category.name}
                                  </span>
                                )}
                                {!post.is_public && (
                                  <span className="flex items-center gap-1 text-sm px-2 py-1 rounded-md" style={{ backgroundColor: '#fef8f9', color: '#D9A4AD', border: '1px solid #D9A4AD' }}>
                                    <EyeOff className="w-3 h-3" />
                                    비공개
                                  </span>
                                )}
                              </div>
                              <p className="text-sm" style={{ color: '#7A7070' }}>
                                {post.author_name} • {format(new Date(post.created_date), "PPP p", { locale: ko })}
                              </p>
                            </div>
                            <div className="flex gap-2 flex-shrink-0">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleTogglePublic(post)}
                                disabled={togglePostPublicMutation.isPending}
                                style={{ borderColor: '#6E9C83', color: '#6E9C83' }}
                              >
                                {post.is_public ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => navigate(`${createPageUrl("BlogPostEditor")}?slug=${post.slug}`)}
                                style={{ borderColor: '#BACDD1', color: '#BACDD1' }}
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleDeletePost(post.id)}
                                disabled={deletePostMutation.isPending}
                                className="border-red-300 text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Comments Tab */}
          <TabsContent value="comments">
            <Card className="border" style={{ borderColor: '#CFC7C3', backgroundColor: 'white' }}>
              <CardContent className="pt-6">
                {filteredComments.length === 0 ? (
                  <p className="text-center py-8" style={{ color: '#7A7070' }}>댓글이 없습니다</p>
                ) : (
                  <div className="space-y-3">
                    {filteredComments.map((comment) => (
                      <div
                        key={comment.id}
                        className="border rounded-lg p-4 transition-all"
                        style={{
                          borderColor: comment.is_secret ? '#D9A4AD' : '#CFC7C3',
                          backgroundColor: comment.is_secret ? '#fef8f9' : 'white'
                        }}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <span className="font-semibold" style={{ color: '#2B2B2B' }}>{comment.author_name}</span>
                              {comment.is_secret && (
                                <span className="flex items-center gap-1 text-sm px-2 py-1 rounded-md" style={{ backgroundColor: '#fef8f9', color: '#D9A4AD', border: '1px solid #D9A4AD' }}>
                                  <Lock className="w-3 h-3" />
                                  비밀
                                </span>
                              )}
                            </div>
                            <p className="mb-2" style={{ color: '#2B2B2B' }}>{comment.content}</p>
                            <p className="text-sm" style={{ color: '#7A7070' }}>
                              게시글: {comment.blog_post_slug} • {format(new Date(comment.created_date), "PPP p", { locale: ko })}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDeleteComment(comment.id)}
                            disabled={deleteCommentMutation.isPending}
                            className="border-red-300 text-red-600 hover:bg-red-50 flex-shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Guestbook Tab */}
          <TabsContent value="guestbook">
            <Card className="border" style={{ borderColor: '#CFC7C3', backgroundColor: 'white' }}>
              <CardContent className="pt-6">
                {filteredGuestbook.length === 0 ? (
                  <p className="text-center py-8" style={{ color: '#7A7070' }}>방명록이 없습니다</p>
                ) : (
                  <div className="space-y-3">
                    {filteredGuestbook.map((entry) => (
                      <div
                        key={entry.id}
                        className="border rounded-lg p-4 transition-all"
                        style={{ borderColor: '#CFC7C3', backgroundColor: 'white' }}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <span className="font-semibold" style={{ color: '#2B2B2B' }}>{entry.author_name}</span>
                            </div>
                            <p className="mb-2" style={{ color: '#2B2B2B' }}>{entry.message}</p>
                            <p className="text-sm" style={{ color: '#7A7070' }}>
                              {format(new Date(entry.created_date), "PPP p", { locale: ko })}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDeleteGuestbook(entry.id)}
                            disabled={deleteGuestbookMutation.isPending}
                            className="border-red-300 text-red-600 hover:bg-red-50 flex-shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}