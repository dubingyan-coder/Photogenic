import { ImageOff } from "lucide-react";
import Image from "next/image";

export function ResponsiveImage({ src, alt }: { src?: string; alt: string }) {
  if (!src) {
    return (
      <div className="flex aspect-[4/3] w-full items-center justify-center rounded-md border border-dashed border-[#d4d4d4] bg-[#f5f5f5] text-[#737373]">
        <ImageOff size={20} aria-hidden="true" />
        <span className="sr-only">{alt}</span>
      </div>
    );
  }

  if (src.startsWith("data:")) {
    return (
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-md bg-[#f5f5f5]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} className="h-full w-full object-cover" />
      </div>
    );
  }

  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-md">
      <Image
        src={src}
        alt={alt}
        fill
        className="object-cover"
        sizes="(max-width: 768px) 100vw, 33vw"
      />
    </div>
  );
}
