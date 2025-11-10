
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, Tag, Loader2, Lock, Feather, X, FolderOpen } from "lucide-react";
import { format } from "date-fns";
import { ko } from "date-fns/locale";

export default function Home() {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedTag, setSelectedTag] = useState(null);
  const [page, setPage] = useState(1);
  const [allPosts, setAllPosts] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  
  // 반응형 pageSize: 모바일 3개, PC 6개
  const [pageSize, setPageSize] = useState(6);

  useEffect(() => {
    const updatePageSize = () => {
      if (window.innerWidth < 640) { // sm breakpoint
        setPageSize(3);
      } else {
        setPageSize(6);
      }
    };
    
    updatePageSize();
    window.addEventListener('resize', updatePageSize);
    return () => window.removeEventListener('resize', updatePageSize);
  }, []);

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

  const isAdmin = currentUser?.role === "admin";

  // 카테고리 목록 가져오기
  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: () => base44.entities.Category.list("order", 100),
  });

  // 활성화된 카테고리만 필터링
  const activeCategories = categories.filter((cat) => cat.is_active);

  const { data: posts = [], isLoading } = useQuery({
    queryKey: ["blogPosts", selectedCategory, page, isAdmin],
    queryFn: async () => {
      const limit = page * pageSize;
      const orderBy = "-created_date";

      if (isAdmin) {
        if (selectedCategory === "all") {
          return await base44.entities.BlogPost.list(orderBy, limit);
        } else {
          return await base44.entities.BlogPost.filter({ category_id: selectedCategory }, orderBy, limit);
        }
      } else {
        if (selectedCategory === "all") {
          return await base44.entities.BlogPost.filter({ is_public: true }, orderBy, limit);
        } else {
          return await base44.entities.BlogPost.filter({ is_public: true, category_id: selectedCategory }, orderBy, limit);
        }
      }
    },
    enabled: typeof page === 'number' && page >= 1 && Number.isInteger(page),
  });

  useEffect(() => {
    if (posts.length > 0) {
      setAllPosts(posts);
    }
  }, [posts]);

  const handleCategoryChange = (categoryId) => {
    setSelectedCategory(categoryId);
    setSelectedTag(null);
    setPage(1);
    setAllPosts([]);
  };

  const handleTagSelect = (tag) => {
    setSelectedTag(tag);
    setPage(1);
  };

  const handleClearTag = () => {
    setSelectedTag(null);
  };

  const loadMore = () => {
    setPage((prev) => prev + 1);
  };

  const getExcerpt = (content, maxLength = 150) => {
    const textContent = content.replace(/[#*`\[\]]/g, "").trim();
    if (textContent.length <= maxLength) return textContent;
    return textContent.substring(0, maxLength) + "...";
  };

  // 모든 태그 수집
  const allTags = [...new Set(allPosts.flatMap(post => post.tags || []))].sort();

  // 태그 필터링
  let displayedPosts = allPosts.slice(0, page * pageSize);
  if (selectedTag) {
    displayedPosts = displayedPosts.filter(post => 
      post.tags && post.tags.includes(selectedTag)
    );
  }

  const hasMore = posts.length === page * pageSize && !selectedTag;

  // 카테고리 이름 찾기
  const getCategoryName = (categoryId) => {
    const category = categories.find((cat) => cat.id === categoryId);
    return category?.name || "기타";
  };

  return (
    <div className="min-h-screen py-8 sm:py-12 px-4 sm:px-6 lg:px-8 overflow-x-hidden">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8 sm:mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4 shadow-lg" style={{ background: 'linear-gradient(135deg, #6E9C83 0%, #8ab09a 100%)' }}>
            <Feather className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-3 break-words px-4" style={{ color: '#2B2B2B' }}>
            sickreader place
          </h1>
          <p className="text-base sm:text-lg px-4" style={{ color: '#7A7070' }}>마음이 병든 자만이</p>
        </div>

        {/* Category Filter */}
        {activeCategories.length > 0 && (
          <div className="mb-6 sm:mb-8">
            <div className="flex items-center justify-center gap-2 mb-3">
              <FolderOpen className="w-5 h-5" style={{ color: '#6E9C83' }} />
              <span className="text-sm font-bold" style={{ color: '#2B2B2B' }}>카테고리</span>
            </div>
            <div className="flex flex-wrap gap-2 justify-center px-2">
              <Button
                variant={selectedCategory === "all" ? "default" : "outline"}
                onClick={() => handleCategoryChange("all")}
                className={`${selectedCategory === "all" ? "text-white" : ""} flex-shrink-0`}
                style={
                  selectedCategory === "all"
                    ? {
                        backgroundColor: "#6E9C83",
                        borderColor: "#6E9C83",
                      }
                    : {
                        borderColor: "#CFC7C3",
                        color: "#7A7070",
                      }
                }
              >
                <span className="whitespace-nowrap">전체</span>
              </Button>
              {activeCategories.map((category) => {
                const isActive = selectedCategory === category.id;
                return (
                  <Button
                    key={category.id}
                    variant={isActive ? "default" : "outline"}
                    onClick={() => handleCategoryChange(category.id)}
                    className={`${isActive ? "text-white" : ""} flex-shrink-0`}
                    style={
                      isActive
                        ? {
                            backgroundColor: "#6E9C83",
                            borderColor: "#6E9C83",
                          }
                        : {
                            borderColor: "#CFC7C3",
                            color: "#7A7070",
                          }
                    }
                  >
                    <span className="truncate max-w-[120px]">{category.name}</span>
                  </Button>
                );
              })}
            </div>
          </div>
        )}

        {/* Posts count indicator */}
        {displayedPosts.length > 0 && (
          <div className="text-sm mb-4 text-center px-4" style={{ color: "#7A7070" }}>
            {displayedPosts.length}개의 게시글{" "}
            {selectedTag && ` (${selectedTag} 태그)`}
            {hasMore && ` (${posts.length}개 더 보기 가능)`}
          </div>
        )}

        {/* Posts Grid */}
        {isLoading && displayedPosts.length === 0 ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-10 h-10 animate-spin" style={{ color: "#6E9C83" }} />
          </div>
        ) : displayedPosts.length === 0 ? (
          <Card className="border-2 mx-4" style={{ borderColor: "#CFC7C3", backgroundColor: "white" }}>
            <CardContent className="py-20">
              <div className="text-center" style={{ color: "#7A7070" }}>
                <Feather className="w-16 h-16 mx-auto mb-4" style={{ color: "#CFC7C3" }} />
                <p className="text-lg">
                  {selectedTag ? `"${selectedTag}" 태그가 있는 게시글이 없습니다.` : "아직 게시글이 없습니다."}
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 px-2">
              {displayedPosts.map((post) => (
                <Link
                  key={post.id}
                  to={`${createPageUrl("BlogPostDetail")}?slug=${post.slug}`}
                  className="group"
                >
                  <Card
                    className="h-full border-2 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1 flex flex-col overflow-hidden"
                    style={{
                      borderColor: !post.is_public ? "#D9A4AD" : "#CFC7C3",
                      backgroundColor: !post.is_public ? "#fef8f9" : "white",
                    }}
                  >
                    <CardHeader className="space-y-3 flex-shrink-0 p-4 sm:p-6">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <Badge
                          className="border text-sm flex-shrink-0"
                          style={{
                            backgroundColor: "#EFEAE6",
                            color: "#6E9C83",
                            borderColor: "#CFC7C3",
                          }}
                        >
                          <span className="truncate max-w-[120px]">{getCategoryName(post.category_id)}</span>
                        </Badge>
                        <div className="flex items-center gap-2 text-sm flex-shrink-0" style={{ color: "#7A7070" }}>
                          {!post.is_public && isAdmin && (
                            <Badge
                              className="flex items-center gap-1 text-xs"
                              style={{
                                backgroundColor: "#fef8f9",
                                color: "#D9A4AD",
                                borderColor: "#D9A4AD",
                                border: "1px solid",
                              }}
                            >
                              <Lock className="w-3 h-3 flex-shrink-0" />
                              비공개
                            </Badge>
                          )}
                          <div className="flex items-center">
                            <Calendar className="w-4 h-4 mr-1 flex-shrink-0" />
                            <span className="whitespace-nowrap">
                              {format(new Date(post.created_date), "yyyy.MM.dd", { locale: ko })}
                            </span>
                          </div>
                        </div>
                      </div>
                      <h2
                        className="text-lg sm:text-xl font-bold group-hover:text-emerald-600 transition-colors duration-200 line-clamp-2 break-words"
                        style={{ color: "#2B2B2B" }}
                      >
                        {post.title}
                      </h2>
                      {/* Tags */}
                      {post.tags && post.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {post.tags.slice(0, 3).map((tag, index) => (
                            <span
                              key={index}
                              className="text-xs px-2 py-0.5 rounded-full flex items-center gap-0.5"
                              style={{
                                backgroundColor: selectedTag === tag ? '#8B7BA8' : '#f3f0f7',
                                color: selectedTag === tag ? 'white' : '#8B7BA8',
                                border: '1px solid',
                                borderColor: selectedTag === tag ? '#8B7BA8' : '#d4c9e0'
                              }}
                            >
                              <Tag className="w-2.5 h-2.5 flex-shrink-0" />
                              <span className="break-words">{tag}</span>
                            </span>
                          ))}
                          {post.tags.length > 3 && (
                            <span className="text-xs" style={{ color: '#7A7070' }}>+{post.tags.length - 3}</span>
                          )}
                        </div>
                      )}
                    </CardHeader>
                    <CardContent className="flex-grow flex flex-col p-4 sm:p-6 pt-0">
                      <p
                        className="text-base sm:text-lg leading-relaxed line-clamp-3 flex-grow break-words"
                        style={{ color: "#7A7070" }}
                      >
                        {getExcerpt(post.content, 150)}
                      </p>
                      <div className="mt-4 flex items-center text-base sm:text-lg font-medium" style={{ color: "#6E9C83" }}>
                        더 읽기 →
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>

            {/* Load More Button with scroll to top */}
            {hasMore && (
              <div className="flex flex-col items-center gap-3 mt-6 sm:mt-8 px-4">
                <Button
                  onClick={loadMore}
                  disabled={isLoading}
                  className="px-8 text-white w-full sm:w-auto"
                  style={{ backgroundColor: "#6E9C83" }}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      로딩 중...
                    </>
                  ) : (
                    `더 보기 (${Math.min(pageSize, posts.length - displayedPosts.length)}개)`
                  )}
                </Button>
                {displayedPosts.length > pageSize && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                    style={{ borderColor: "#CFC7C3", color: "#7A7070" }}
                  >
                    ↑ 맨 위로
                  </Button>
                )}
              </div>
            )}

            {/* Clear filter button when tag is selected */}
            {selectedTag && !hasMore && (
              <div className="flex justify-center mt-6 sm:mt-8 px-4">
                <Button
                  onClick={handleClearTag}
                  variant="outline"
                  style={{ borderColor: '#8B7BA8', color: '#8B7BA8' }}
                >
                  <X className="w-4 h-4 mr-2" />
                  태그 필터 해제
                </Button>
              </div>
            )}

            {/* Tag Filter - 하단으로 이동 */}
            {allTags.length > 0 && (
              <div className="mt-12 sm:mt-16 px-2">
                <div className="flex items-center justify-center gap-2 mb-3">
                  <Tag className="w-4 h-4" style={{ color: '#8B7BA8' }} />
                  <span className="text-xs font-medium" style={{ color: '#7A7070' }}>태그로 필터링</span>
                </div>
                <div className="flex flex-wrap gap-1.5 justify-center">
                  {allTags.map((tag) => (
                    <button
                      key={tag}
                      onClick={() => selectedTag === tag ? handleClearTag() : handleTagSelect(tag)}
                      className="text-xs px-2.5 py-1 rounded-full flex items-center gap-1 font-medium transition-all"
                      style={selectedTag === tag ? {
                        backgroundColor: '#8B7BA8',
                        color: 'white',
                        border: '1px solid #8B7BA8'
                      } : {
                        backgroundColor: '#f3f0f7',
                        color: '#8B7BA8',
                        border: '1px solid #d4c9e0'
                      }}
                    >
                      <Tag className="w-3 h-3 flex-shrink-0" />
                      <span className="break-words">{tag}</span>
                      {selectedTag === tag && <X className="w-3 h-3 flex-shrink-0" />}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
