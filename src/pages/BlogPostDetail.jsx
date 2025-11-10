
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, User, Edit, Trash2, ArrowLeft, Loader2, Tag, FolderOpen } from "lucide-react";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import CommentSection from "../components/blog/CommentSection";
import WikiMarkdown from "../components/blog/WikiLinkParser";
import BacklinksSection from "../components/blog/BacklinksSection";
import ShareButtons from "../components/blog/ShareButtons";

export default function BlogPostDetail() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [currentUser, setCurrentUser] = useState(null);
  const urlParams = new URLSearchParams(window.location.search);
  const slug = urlParams.get("slug");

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

  const { data: post, isLoading } = useQuery({
    queryKey: ["blogPost", slug],
    queryFn: async () => {
      if (!slug) return null;
      const posts = await base44.entities.BlogPost.filter({ slug });
      return posts[0];
    },
    enabled: !!slug,
  });

  // 모든 게시글 가져오기 (위키링크 파싱용) - 필요한 경우에만
  const { data: allPosts = [] } = useQuery({
    queryKey: ["allBlogPosts"],
    queryFn: () => base44.entities.BlogPost.list("-created_date", 1000),
    enabled: !!post, // post가 로드된 후에만 실행
  });

  // 카테고리 목록 가져오기
  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: () => base44.entities.Category.list("order", 100),
  });

  const deletePostMutation = useMutation({
    mutationFn: async (postId) => {
      return await base44.entities.BlogPost.delete(postId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["blogPosts"]);
      navigate(createPageUrl("Home"));
    },
  });

  const handleDelete = () => {
    if (confirm("정말 이 게시글을 삭제하시겠습니까?")) {
      deletePostMutation.mutate(post.id);
    }
  };

  const handleEdit = () => {
    navigate(`${createPageUrl("BlogPostEditor")}?slug=${slug}`);
  };

  const isAdmin = currentUser?.role === "admin";

  // 카테고리 이름 찾기
  const getCategoryName = (categoryId) => {
    const category = categories.find(cat => cat.id === categoryId);
    return category?.name || "기타";
  };

  // slug 없으면 리다이렉트 (모든 hooks 호출 후)
  useEffect(() => {
    if (!slug) {
      navigate(createPageUrl("Home"));
    }
  }, [slug, navigate]);

  if (!slug) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin" style={{ color: '#6E9C83' }} />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="min-h-screen py-12 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-2xl font-bold mb-4" style={{ color: '#2B2B2B' }}>게시글을 찾을 수 없습니다</h1>
          <Button onClick={() => navigate(createPageUrl("Home"))} className="text-white" style={{ backgroundColor: '#6E9C83' }}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            목록으로 돌아가기
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-6 sm:py-12 px-4 sm:px-6 lg:px-8 overflow-x-hidden">
      <div className="max-w-5xl mx-auto">
        {/* Back Button */}
        <Button
          variant="ghost"
          onClick={() => navigate(createPageUrl("Home"))}
          className="mb-6 sm:mb-8 -ml-2"
          style={{ color: '#7A7070' }}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          목록으로
        </Button>

        {/* Article - flat design with same background */}
        <article className="mb-12 sm:mb-16">
          <header className="mb-8 sm:mb-12">
            {/* Category - 더 크고 굵게 */}
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <Badge 
                className="text-base px-4 py-1.5 font-bold flex items-center gap-1.5"
                style={{
                  backgroundColor: '#6E9C83',
                  color: 'white',
                  border: 'none'
                }}
              >
                <FolderOpen className="w-4 h-4" />
                <span className="break-words">{getCategoryName(post.category_id)}</span>
              </Badge>
              <div className="flex items-center text-sm" style={{ color: '#7A7070' }}>
                <Calendar className="w-4 h-4 mr-1.5" />
                <span className="whitespace-nowrap">{format(new Date(post.created_date), "yyyy년 MM월 dd일", { locale: ko })}</span>
              </div>
            </div>

            {/* Title */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold leading-tight mb-6 break-words" style={{ color: '#2B2B2B' }}>
              {post.title}
            </h1>

            {/* Tags - 작고 가볍게 */}
            {post.tags && post.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-6">
                {post.tags.map((tag, index) => (
                  <span
                    key={index}
                    className="text-xs px-2.5 py-1 rounded-full flex items-center gap-1 font-medium"
                    style={{
                      backgroundColor: '#f3f0f7',
                      color: '#8B7BA8',
                      border: '1px solid #d4c9e0'
                    }}
                  >
                    <Tag className="w-3 h-3 flex-shrink-0" />
                    <span className="break-words">{tag}</span>
                  </span>
                ))}
              </div>
            )}

            {/* Author & Actions */}
            <div className="flex items-center justify-between flex-wrap gap-4 pb-6 border-b" style={{ borderColor: '#E5E5E5' }}>
              <div className="flex items-center gap-3 flex-wrap">
                <div className="flex items-center text-base" style={{ color: '#7A7070' }}>
                  <User className="w-4 h-4 mr-2 flex-shrink-0" />
                  <span className="break-words">{post.author_name}</span>
                </div>
                <ShareButtons title={post.title} slug={slug} isPublic={post.is_public} />
              </div>

              {isAdmin && (
                <div className="flex items-center gap-2">
                  <Button
                    onClick={handleEdit}
                    variant="ghost"
                    size="sm"
                    style={{ color: '#6E9C83' }}
                  >
                    <Edit className="w-4 h-4 mr-1" />
                    수정
                  </Button>
                  <Button
                    onClick={handleDelete}
                    variant="ghost"
                    size="sm"
                    disabled={deletePostMutation.isPending}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50"
                  >
                    {deletePostMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                        삭제 중
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-4 h-4 mr-1" />
                        삭제
                      </>
                    )}
                  </Button>
                </div>
              )}
            </div>
          </header>

          {/* Content */}
          <div className="break-words overflow-x-hidden">
            <WikiMarkdown content={post.content} allPosts={allPosts} />
          </div>
        </article>

        {/* Backlinks Section */}
        <div className="mb-12 sm:mb-16">
          <BacklinksSection currentSlug={slug} allPosts={allPosts} />
        </div>

        {/* Comments Section */}
        <div>
          <CommentSection blogPostSlug={slug} />
        </div>
      </div>
    </div>
  );
}
