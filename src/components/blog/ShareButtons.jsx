import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Share2, Link2, Check, Twitter } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function ShareButtons({ title, slug, isPublic = true }) {
  const [copied, setCopied] = useState(false);

  if (!isPublic) {
    return null; // 비공개 게시글은 공유 버튼 숨김
  }

  // 현재 URL 사용
  const shareUrl = window.location.href;
  
  // 표시용 URL (도메인 제거)
  const displayUrl = shareUrl.replace(/^https?:\/\//, '');
  
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(title);

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      alert("URL 복사에 실패했습니다.");
    }
  };

  const shareToTwitter = () => {
    window.open(
      `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`,
      "_blank",
      "width=550,height=420"
    );
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          style={{ borderColor: '#CFC7C3', color: '#7A7070' }}
        >
          <Share2 className="w-4 h-4 mr-2" />
          공유하기
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem onClick={copyToClipboard} className="cursor-pointer flex-col items-start">
          <div className="flex items-center w-full">
            {copied ? (
              <>
                <Check className="w-4 h-4 mr-2" style={{ color: '#6E9C83' }} />
                <span style={{ color: '#6E9C83' }}>복사 완료!</span>
              </>
            ) : (
              <>
                <Link2 className="w-4 h-4 mr-2" />
                <span>링크 복사</span>
              </>
            )}
          </div>
          <span className="text-xs mt-1 font-mono break-all" style={{ color: '#7A7070' }}>
            {displayUrl}
          </span>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={shareToTwitter} className="cursor-pointer">
          <Twitter className="w-4 h-4 mr-2" />
          <span>트위터 공유</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}