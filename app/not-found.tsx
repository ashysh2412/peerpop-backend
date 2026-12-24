import { SearchX } from "lucide-react";
import Link from "next/link";
import { EmptyIcon } from "@/components/empty-icon";

/**
 * Shown for any missing page: a mistyped address, or a creator, collab or group that no longer exists.
 * Next's built-in 404 follows the device's dark mode, which looked broken inside our always-light app.
 */
export default function NotFound() {
  return (
    <main className="page-narrow flex items-center justify-center">
      <div className="empty w-full">
        <EmptyIcon icon={SearchX} />
        <p className="text-lg font-semibold text-ink">We couldn&apos;t find that page</p>
        <p className="max-w-sm text-sm">The link may be old, or the creator, project or group may have been removed.</p>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <Link href="/home" className="btn-primary">
            Go to Home
          </Link>
          <Link href="/creators" className="btn-secondary">
            Find creators
          </Link>
        </div>
      </div>
    </main>
  );
}
