"use client";

import { useState } from "react";
import { looksLikeInstagram } from "@/lib/profile/basics";

/**
 * "Instagram / YouTube ID" for the joining popup and "Who viewed your profile": once an Instagram
 * is typed, a "Followers" box appears under it (needed, like in Edit profile). YouTube counts come
 * from YouTube itself, so no box for those.
 */
export function BasicsLinkField({
  id,
  label,
  errors,
}: {
  id: string;
  label: React.ReactNode;
  errors: { link?: string; followers?: string };
}) {
  const [link, setLink] = useState("");
  const askFollowers = looksLikeInstagram(link);
  return (
    <>
      <div className="flex flex-col gap-1.5">
        {label}
        <input
          id={id}
          name="link"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder="@yourname or YouTube link"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={!!errors.link}
          className="input h-12 text-base"
        />
        {errors.link && <p className="text-sm text-danger">{errors.link}</p>}
      </div>
      {askFollowers && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-followers`} className="flex flex-col">
            <span className="text-[15px] font-semibold text-ink">Instagram followers</span>
            <span className="text-sm text-muted">So creators of a similar size can find you</span>
          </label>
          <input
            id={`${id}-followers`}
            name="followers"
            inputMode="decimal"
            placeholder="e.g. 12000 or 12K"
            autoComplete="off"
            aria-invalid={!!errors.followers}
            className="input h-12 text-base"
          />
          {errors.followers && <p className="text-sm text-danger">{errors.followers}</p>}
        </div>
      )}
    </>
  );
}
