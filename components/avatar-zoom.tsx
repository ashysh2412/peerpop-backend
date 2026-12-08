"use client";

import { X } from "lucide-react";
import Image from "next/image";
import { useModalDialog } from "./use-modal-dialog";
import { avatarUrl } from "@/lib/profile/avatar";
import { Avatar } from "./avatar";

/** A profile photo you can tap to see large. Without a photo it's just the letter avatar. */
export function AvatarZoom({ path, name, size, className = "" }: { path: string | null; name: string; size: number; className?: string }) {
  const dialog = useModalDialog();
  const url = avatarUrl(path);
  if (!url) {
    return (
      <span className={`inline-block rounded-full ${className}`}>
        <Avatar path={null} name={name} size={size} />
      </span>
    );
  }
  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-label={`View ${name}'s photo`}
        className={`cursor-zoom-in rounded-full transition-transform hover:scale-[1.03] ${className}`}
      >
        <Avatar path={path} name={name} size={size} />
      </button>
      <dialog
        ref={dialog}
        aria-label={`${name}'s photo`}
        // A tap on the dark backdrop (the dialog itself, outside the photo) closes it.
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
        className="m-auto overflow-visible bg-transparent p-0 backdrop:bg-black/75 backdrop:backdrop-blur-sm"
      >
        <div className="relative">
          <Image
            src={url}
            alt={name}
            width={640}
            height={640}
            sizes="(min-width: 800px) 640px, 80vw"
            className="h-[min(80vmin,640px)] w-[min(80vmin,640px)] rounded-2xl object-cover shadow-2xl"
          />
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label="Close"
            className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur hover:bg-black/75"
          >
            <X size={18} />
          </button>
          <p className="mt-3 text-center text-sm font-medium text-white">{name}</p>
        </div>
      </dialog>
    </>
  );
}
