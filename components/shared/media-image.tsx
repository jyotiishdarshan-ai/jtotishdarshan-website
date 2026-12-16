"use client";

import Image from "next/image";
import { CldImage } from "next-cloudinary";
import type { Media } from "@/lib/validations/common";

type Props = {
  media: Media;
  alt?: string;
  sizes: string;
  className?: string;
  /** Fill the (relative) parent instead of using the file's own size. */
  fill?: boolean;
  /** Set on the main image above the fold. */
  eager?: boolean;
};

/** Cloudinary files get automatic format, quality and resizing. Files in /public use the Next.js optimizer. */
export function MediaImage({ media, alt, sizes, className, fill = false, eager = false }: Props) {
  const text = alt ?? media.alt ?? "";
  const shared = {
    sizes,
    className,
    ...(fill ? { fill } : { width: media.width ?? 1200, height: media.height ?? 800 }),
    ...(eager ? { loading: "eager" as const, fetchPriority: "high" as const } : {}),
  };
  if (media.publicId && process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME)
    return <CldImage src={media.publicId} format="auto" quality="auto" alt={text} {...shared} />;
  return <Image src={media.url} alt={text} {...shared} />;
}
