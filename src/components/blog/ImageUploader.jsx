import React, { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Upload, Image as ImageIcon, Loader2, X } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function ImageUploader({ onImageUploaded }) {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState(null);
  const [uploadProgress, setUploadProgress] = useState({ current: 0, total: 0 });
  const fileInputRef = useRef(null);

  const handleFileSelect = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const imageFiles = files.filter(file => file.type.startsWith("image/"));
    
    if (imageFiles.length === 0) {
      setError("이미지 파일만 업로드할 수 있습니다.");
      return;
    }

    if (imageFiles.length !== files.length) {
      setError("일부 파일은 이미지가 아니어서 제외되었습니다.");
    } else {
      setError(null);
    }

    setIsUploading(true);
    setUploadProgress({ current: 0, total: imageFiles.length });

    const uploadedImages = [];

    try {
      for (let i = 0; i < imageFiles.length; i++) {
        const file = imageFiles[i];
        setUploadProgress({ current: i + 1, total: imageFiles.length });

        try {
          const { file_url } = await base44.integrations.Core.UploadFile({ file });
          const altText = file.name.replace(/\.[^/.]+$/, "");
          const markdownImage = `![${altText}](${file_url})`;
          uploadedImages.push(markdownImage);
        } catch (err) {
          console.error(`Failed to upload ${file.name}:`, err);
          setError(`${file.name} 업로드에 실패했습니다. 계속 진행합니다.`);
        }
      }

      if (uploadedImages.length > 0) {
        onImageUploaded(uploadedImages.join("\n\n"));
        
        if (uploadedImages.length < imageFiles.length) {
          setError(`${uploadedImages.length}/${imageFiles.length}개 이미지가 업로드되었습니다.`);
        }
      } else {
        setError("모든 이미지 업로드에 실패했습니다. 다시 시도해주세요.");
      }
    } finally {
      setIsUploading(false);
      setUploadProgress({ current: 0, total: 0 });
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileSelect}
        className="hidden"
      />
      <Button
        type="button"
        variant="outline"
        onClick={() => fileInputRef.current?.click()}
        disabled={isUploading}
        style={{ borderColor: '#CFC7C3', color: '#7A7070' }}
      >
        {isUploading ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            업로드 중... ({uploadProgress.current}/{uploadProgress.total})
          </>
        ) : (
          <>
            <ImageIcon className="w-4 h-4 mr-2" />
            이미지 첨부 (다중 선택 가능)
          </>
        )}
      </Button>
      {error && (
        <Alert variant={error.includes("실패") ? "destructive" : "default"} className="relative mt-2">
          <AlertDescription className="pr-8">{error}</AlertDescription>
          <button
            onClick={() => setError(null)}
            className="absolute right-2 top-2 text-gray-500 hover:text-gray-700"
          >
            <X className="w-4 h-4" />
          </button>
        </Alert>
      )}
    </>
  );
}