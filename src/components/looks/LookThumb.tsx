"use client";

import Image from "next/image";
import type { Photo } from "@/data/photos";
import { useOpenPhoto } from "./LooksFrame";

interface LookThumbProps {
  photo: Photo;
  /** What the lightbox browses from here. */
  list: Photo[];
  className?: string;
  style?: React.CSSProperties;
  large?: boolean;
  /** Crops to this ratio instead of the photo's own. */
  ratio?: number;
}

/** A photo that opens in the lightbox among its look's photos. */
export function LookThumb({ photo, list, className = "", style, large = false, ratio }: LookThumbProps) {
  const openPhoto = useOpenPhoto();
  return (
    <button
      type="button"
      data-photo-thumb={photo.id}
      onClick={() => openPhoto(photo, list)}
      aria-label={`Open ${photo.title || photo.placeName}, photo ${list.indexOf(photo) + 1} of ${list.length}`}
      className={`relative block shrink-0 overflow-hidden rounded-lg bg-zinc-900 outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090b] ${className}`}
      style={{ aspectRatio: ratio ?? photo.aspectRatio, ...style }}
    >
      <Image src={large ? photo.displayUrl : photo.thumbUrl} alt={`${photo.placeName} ${photo.fileNumber}`} fill placeholder="blur" blurDataURL={photo.blurDataUrl} className="object-cover" />
    </button>
  );
}
