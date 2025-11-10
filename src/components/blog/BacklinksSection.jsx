import React from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, ExternalLink } from "lucide-react";

export default function BacklinksSection({ currentSlug, allPosts }) {
  // 현재 게시글을 참조하는 다른 게시글들 찾기
  const backlinks = allPosts.filter(post => 
    post.linked_post_slugs && 
    post.linked_post_slugs.includes(currentSlug) &&
    post.slug !== currentSlug
  );

  if (backlinks.length === 0) {
    return null;
  }

  return (
    <Card className="border-2" style={{ borderColor: '#BFB0BD', backgroundColor: '#faf8fa' }}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg" style={{ color: '#BFB0BD' }}>
          <ArrowLeft className="w-5 h-5" />
          이 글을 참조한 글 ({backlinks.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {backlinks.map(post => (
            <Link
              key={post.id}
              to={`${createPageUrl("BlogPostDetail")}?slug=${post.slug}`}
              className="flex items-center justify-between p-3 rounded-lg transition-colors hover:bg-white group"
              style={{ border: '1px solid #CFC7C3' }}
            >
              <div className="flex-1">
                <p className="font-medium group-hover:text-purple-600 transition-colors" style={{ color: '#2B2B2B' }}>
                  {post.title}
                </p>
                <p className="text-sm mt-1" style={{ color: '#7A7070' }}>
                  {new Date(post.created_date).toLocaleDateString('ko-KR')}
                </p>
              </div>
              <ExternalLink className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: '#BFB0BD' }} />
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}