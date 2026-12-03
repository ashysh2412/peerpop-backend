"use client";

import type { ComponentProps } from "react";

/** A form that asks "are you sure?" before running a destructive server action. */
export function ConfirmForm({ message, ...props }: { message: string } & ComponentProps<"form">) {
  return (
    <form
      {...props}
      onSubmit={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
    />
  );
}
