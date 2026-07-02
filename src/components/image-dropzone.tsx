"use client";

import * as React from "react";
import { useDropzone } from "react-dropzone";
import Image from "next/image";

import { cn } from "@/lib/utils";

const IMAGE_ACCEPT = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
  "image/gif": [".gif"],
};

interface ImageDropzoneProps {
  value: File | null;
  onChange: (file: File | null) => void;
  className?: string;
  disabled?: boolean;
}

export function ImageDropzone({
  value,
  onChange,
  className,
  disabled,
}: ImageDropzoneProps) {
  const [preview, setPreview] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!value) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(value);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [value]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: IMAGE_ACCEPT,
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024,
    disabled,
    onDrop: (accepted) => {
      onChange(accepted[0] ?? null);
    },
  });

  return (
    <div className={cn("space-y-2", className)}>
      <div
        {...getRootProps()}
        className={cn(
          "border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors",
          isDragActive && "border-primary bg-muted/50",
          !isDragActive && "border-muted-foreground/25 hover:border-muted-foreground/50",
          disabled && "pointer-events-none opacity-50"
        )}
      >
        <input {...getInputProps()} />
        {preview ? (
          <div className="relative aspect-video w-full max-w-xs mx-auto rounded overflow-hidden bg-muted">
            <Image
              src={preview}
              alt="Önizleme"
              fill
              className="object-contain"
              unoptimized
            />
          </div>
        ) : (
          <div>
            <p className="text-sm text-muted-foreground">
              Görseli sürükleyip bırakın veya tıklayarak seçin
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Yüklemeden önce WebP olarak sıkıştırılır (en fazla 10 MB).
            </p>
          </div>
        )}
      </div>
      {value && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="text-sm text-muted-foreground hover:text-foreground underline"
        >
          Görseli kaldır
        </button>
      )}
    </div>
  );
}
