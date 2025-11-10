
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Save, Loader2, ChevronDown, ChevronUp, Link2, Tag as TagIcon } from "lucide-react";
import MarkdownEditor from "../components/blog/MarkdownEditor";
import ImageUploader from "../components/blog/ImageUploader";
import { extractLinkedSlugs } from "../components/blog/WikiLinkParser";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

export default function BlogPostEditor() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const urlParams = new URLSearchParams(window.location.search);
  const editSlug = urlParams.get("slug");
  const isEditMode = !!editSlug;

  const [currentUser, setCurrentUser] = useState(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [content, setContent] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(true);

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
        base44.auth.redirectToLogin(window.location.pathname + window.location.search);
      }
    };
    checkAuth();
  }, [navigate]);

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: () => base44.entities.Category.list("order", 100),
  });

  const activeCategories = categories.filter(cat => cat.is_active);

  const { data: allPosts = [] } = useQuery({
    queryKey: ["allBlogPosts"],
    queryFn: () => base44.entities.BlogPost.list("-created_date", 1000),
  });

  const { data: existingPost, isLoading: isLoadingPost } = useQuery({
    queryKey: ["blogPost", editSlug],
    queryFn: async () => {
      if (!editSlug) return null;
      const posts = await base44.entities.BlogPost.filter({ slug: editSlug });
      return posts[0];
    },
    enabled: isEditMode && !!editSlug,
  });

  const generateSlug = () => {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < 12; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  useEffect(() => {
    if (existingPost && isInitialLoad) {
      setTitle(existingPost.title);
      setSlug(existingPost.slug);
      setContent(existingPost.content);
      setCategoryId(existingPost.category_id);
      setTagsInput((existingPost.tags || []).join(", "));
      setIsPublic(existingPost.is_public !== undefined ? existingPost.is_public : true);
      setIsInitialLoad(false);
    } else if (!isEditMode && isInitialLoad) {
      if (!slug) {
        setSlug(generateSlug());
      }
      if (!categoryId && activeCategories.length > 0) {
        setCategoryId(activeCategories[0].id);
      }
      setIsInitialLoad(false);
    }
  }, [existingPost, isEditMode, activeCategories, isInitialLoad]);

  const handleTitleChange = (newTitle) => {
    setTitle(newTitle);
    if (!isEditMode && !slug) {
      setSlug(generateSlug());
    }
  };

  const savePostMutation = useMutation({
    mutationFn: async (postData) => {
      console.log("Saving post with data:", postData);
      if (isEditMode) {
        return await base44.entities.BlogPost.update(existingPost.id, postData);
      } else {
        return await base44.entities.BlogPost.create(postData);
      }
    },
    onSuccess: (data) => {
      console.log("Post saved successfully:", data);
      queryClient.invalidateQueries(["blogPosts"]);
      queryClient.invalidateQueries(["allBlogPosts"]);
      queryClient.invalidateQueries(["blogPost", slug]);
      navigate(`${createPageUrl("BlogPostDetail")}?slug=${slug}`);
    },
  });

  const handleSave = () => {
    if (!title.trim() || !slug.trim() || !content.trim() || !currentUser) {
      alert("제목과 본문을 모두 입력해주세요.");
      return;
    }

    if (!categoryId) {
      alert("카테고리를 선택해주세요.");
      return;
    }

    const authorName = currentUser.display_name || currentUser.full_name;
    const linkedSlugs = extractLinkedSlugs(content, allPosts);
    const tags = tagsInput
      .split(",")
      .map(tag => tag.trim())
      .filter(tag => tag.length > 0);

    const postData = {
      title: title.trim(),
      slug: slug.trim(),
      content: content.trim(),
      category_id: categoryId,
      tags: tags,
      is_public: isPublic,
      author_name: authorName,
      author_email: currentUser.email,
      linked_post_slugs: linkedSlugs,
    };

    console.log("handleSave - isPublic:", isPublic, "postData:", postData);
    savePostMutation.mutate(postData);
  };

  const handleImageUploaded = (markdownImage) => {
    setContent((prev) => prev + "\n\n" + markdownImage);
  };

  const insertWikiLink = () => {
    const textarea = document.querySelector('textarea');
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const before = content.substring(0, start);
    const after = content.substring(end);
    
    const wikiLinkTemplate = "[[제목을 입력하세요]]";
    const newContent = before + wikiLinkTemplate + after;
    setContent(newContent);

    setTimeout(() => {
      textarea.focus();
      const newCursorPos = start + 2;
      textarea.setSelectionRange(newCursorPos, newCursorPos + 10);
    }, 0);
  };

  if (!currentUser || (isEditMode && isLoadingPost)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen py-6 sm:py-12 px-2 sm:px-4 lg:px-8" style={{ backgroundColor: '#F9F7F5' }}>
      <div className="max-w-5xl mx-auto">
        <Button
          variant="ghost"
          onClick={() => navigate(createPageUrl("Home"))}
          className="mb-4 sm:mb-6"
          style={{ color: '#7A7070' }}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          돌아가기
        </Button>

        <Card className="border shadow-sm" style={{ borderColor: '#CFC7C3', backgroundColor: 'white' }}>
          <CardHeader className="border-b px-3 sm:px-6 py-4 sm:py-6" style={{ borderColor: '#CFC7C3', backgroundColor: '#EFEAE6' }}>
            <CardTitle className="text-xl sm:text-2xl font-bold" style={{ color: '#2B2B2B' }}>
              {isEditMode ? "게시글 수정" : "새 게시글 작성"}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 sm:p-6 md:p-8 space-y-6">
            <div className="space-y-2">
              <Label htmlFor="title" className="text-lg font-semibold" style={{ color: '#2B2B2B' }}>
                제목 *
              </Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="게시글 제목을 입력하세요"
                className="text-lg"
                style={{ borderColor: '#CFC7C3' }}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="category" className="text-lg font-semibold" style={{ color: '#2B2B2B' }}>
                카테고리 *
              </Label>
              {activeCategories.length > 0 ? (
                <Select value={categoryId} onValueChange={setCategoryId}>
                  <SelectTrigger style={{ borderColor: '#CFC7C3' }}>
                    <SelectValue placeholder="카테고리를 선택하세요" />
                  </SelectTrigger>
                  <SelectContent>
                    {activeCategories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <p className="text-sm text-red-600">활성화된 카테고리가 없습니다. 관리자 페이지에서 카테고리를 추가해주세요.</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="tags" className="text-lg font-semibold flex items-center gap-2" style={{ color: '#2B2B2B' }}>
                <TagIcon className="w-5 h-5" />
                태그
              </Label>
              <Input
                id="tags"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="태그를 쉼표로 구분하여 입력하세요 (예: 개발, React, 블로그)"
                className="text-base"
                style={{ borderColor: '#CFC7C3' }}
              />
              <p className="text-xs" style={{ color: '#7A7070' }}>
                쉼표로 구분하여 여러 태그를 입력할 수 있습니다.
              </p>
            </div>

            <div className="p-4 rounded-lg border" style={{ 
              backgroundColor: isPublic ? '#f0f9f4' : '#fef8f9',
              borderColor: isPublic ? '#6E9C83' : '#D9A4AD'
            }}>
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <Label htmlFor="is-public" className="text-base font-semibold cursor-pointer" style={{ color: '#2B2B2B' }}>
                    공개 범위
                  </Label>
                  <p className="text-sm font-medium" style={{ color: isPublic ? '#6E9C83' : '#D9A4AD' }}>
                    {isPublic ? "✅ 공개 - 모든 사용자에게 표시됩니다" : "🔒 비공개 - 관리자만 볼 수 있습니다"}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium" style={{ color: isPublic ? '#7A7070' : '#2B2B2B' }}>
                    비공개
                  </span>
                  <Switch
                    id="is-public"
                    checked={isPublic}
                    onCheckedChange={(checked) => {
                      console.log("Switch toggled to:", checked);
                      setIsPublic(checked);
                    }}
                    style={{
                      backgroundColor: isPublic ? '#6E9C83' : '#D9A4AD'
                    }}
                  />
                  <span className="text-sm font-medium" style={{ color: isPublic ? '#2B2B2B' : '#7A7070' }}>
                    공개
                  </span>
                </div>
              </div>
            </div>

            <Collapsible open={isAdvancedOpen} onOpenChange={setIsAdvancedOpen}>
              <CollapsibleTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full justify-between"
                  style={{ borderColor: '#CFC7C3', color: '#7A7070' }}
                >
                  <span className="text-sm font-medium">고급 옵션</span>
                  {isAdvancedOpen ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="mt-4 space-y-4 p-4 rounded-lg" style={{ backgroundColor: '#EFEAE6', border: '1px solid #CFC7C3' }}>
                <div className="space-y-2">
                  <Label htmlFor="slug" className="text-sm font-semibold" style={{ color: '#2B2B2B' }}>
                    슬러그 (URL)
                  </Label>
                  <Input
                    id="slug"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="url-friendly-slug"
                    className="font-mono text-sm"
                    style={{ borderColor: '#CFC7C3' }}
                  />
                  <p className="text-xs" style={{ color: '#7A7070' }}>
                    게시글 URL: /blog/{slug || "..."}
                    <br />
                    자동 생성됩니다. 필요시에만 수정하세요.
                  </p>
                </div>
              </CollapsibleContent>
            </Collapsible>

            <div className="space-y-2">
              <Label className="text-lg font-semibold" style={{ color: '#2B2B2B' }}>첨부</Label>
              <div className="grid grid-cols-2 gap-2">
                <ImageUploader onImageUploaded={handleImageUploaded} />
                <Button
                  type="button"
                  variant="outline"
                  onClick={insertWikiLink}
                  style={{ borderColor: '#BFB0BD', color: '#7A7070' }}
                >
                  <Link2 className="w-4 h-4 mr-2" />
                  위키링크 삽입
                </Button>
              </div>
              <p className="text-xs" style={{ color: '#7A7070' }}>
                위키링크: <code className="px-1 rounded" style={{ backgroundColor: '#EFEAE6' }}>[[다른 게시글 제목]]</code> 형식으로 다른 글과 연결할 수 있습니다.
              </p>
            </div>

            <div className="space-y-2">
              <Label className="text-lg font-semibold" style={{ color: '#2B2B2B' }}>본문 *</Label>
              <MarkdownEditor value={content} onChange={setContent} allPosts={allPosts} />
            </div>

            <div className="flex justify-end pt-4">
              <Button
                onClick={handleSave}
                disabled={savePostMutation.isPending}
                className="px-8 py-6 text-lg text-white"
                style={{ backgroundColor: '#6E9C83' }}
              >
                {savePostMutation.isPending ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    저장 중...
                  </>
                ) : (
                  <>
                    <Save className="w-5 h-5 mr-2" />
                    {isEditMode ? "수정 완료" : "게시하기"}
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
