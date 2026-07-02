"use client";

import Image, { type ImageProps } from "next/image";
import { useEffect, useState } from "react";
import {
  getOptimizedImageSources,
  PLACEHOLDER_IMAGE,
  type MediaImagePreset,
} from "@/lib/media-image";

type OptimizedImageProps = Omit<ImageProps, "src" | "onError"> & {
  imageUrl: string | null | undefined;
  preset: MediaImagePreset;
};

/**
 * Tries wsrv.nl optimized URL first; on failure falls back to the original
 * Supabase URL before showing the placeholder.
 */
export function OptimizedImage({
  imageUrl,
  preset,
  alt,
  unoptimized,
  ...props
}: OptimizedImageProps) {
  const { primary, fallback } = getOptimizedImageSources(imageUrl, preset);
  const [src, setSrc] = useState(primary);
  const [stage, setStage] = useState<"optimized" | "original" | "placeholder">(
    "optimized"
  );

  useEffect(() => {
    setSrc(primary);
    setStage("optimized");
  }, [primary, imageUrl]);

  const isRemote = src.startsWith("http");

  return (
    <Image
      {...props}
      src={src}
      alt={alt}
      unoptimized={unoptimized ?? isRemote}
      onError={() => {
        if (stage === "optimized" && fallback && fallback !== primary) {
          setSrc(fallback);
          setStage("original");
          return;
        }
        if (stage !== "placeholder") {
          setSrc(PLACEHOLDER_IMAGE);
          setStage("placeholder");
        }
      }}
    />
  );
}
