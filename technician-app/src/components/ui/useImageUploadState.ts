"use client";

import { useCallback, useEffect, useState } from "react";
import { compressImageForUpload, type CompressionOptions } from "@/lib/image-compression";

export type ImageCompressionOptions = CompressionOptions;

export interface UseImageUploadStateOptions {
  onCompressingChange?: (compressing: boolean) => void;
}

export function useImageUploadState(options?: UseImageUploadStateOptions) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [sizeKb, setSizeKb] = useState<number | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);

  const onCompressingChange = options?.onCompressingChange;

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleClearFile = useCallback(
    (onFileChange: (file: File | null) => void) => {
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      setSizeKb(null);
      setLocalError(null);
      onFileChange(null);
    },
    []
  );

  const handleFileSelect = useCallback(
    async (
      file: File | null,
      onFileChange: (file: File | null) => void,
      compressionOpts?: CompressionOptions
    ) => {
      if (!file) return;

      setLocalError(null);
      setIsCompressing(true);
      onCompressingChange?.(true);

      const result = await compressImageForUpload(file, compressionOpts);

      setIsCompressing(false);
      onCompressingChange?.(false);

      if (!result.ok) {
        setLocalError(result.error);
        setPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return null;
        });
        setSizeKb(null);
        onFileChange(null);
        return;
      }

      const nextPreview = URL.createObjectURL(result.file);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextPreview;
      });
      setSizeKb(Math.max(1, Math.round(result.file.size / 1024)));
      onFileChange(result.file);
    },
    [onCompressingChange]
  );

  return {
    previewUrl,
    sizeKb,
    localError,
    isCompressing,
    setLocalError,
    handleFileSelect,
    handleClearFile,
  };
}
