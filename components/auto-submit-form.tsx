"use client";

import type { ComponentProps } from "react";

/** A GET form that applies itself as soon as a field changes. The submit button inside still works without scripts. */
export function AutoSubmitForm(props: ComponentProps<"form">) {
  return <form {...props} onChange={(e) => e.currentTarget.requestSubmit()} />;
}
