import Image from "next/image";
import Link from "next/link";
import { BrandTagline } from "./brand-tagline";

/** Top of the sign-up and sign-in cards: the Peerpop logo, the tagline and the page heading. */
export function AuthHeading({ title }: { title: string }) {
  return (
    <div className="flex flex-col items-center text-center">
      <Link href="/" aria-label="Peerpop home" className="flex items-center gap-2 rounded-lg">
        <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-black">
          <Image src="/logo.png" alt="" width={40} height={40} priority />
        </span>
        <span className="text-2xl font-bold tracking-tight text-ink">Peerpop</span>
      </Link>
      <BrandTagline className="mt-2" />
      <h1 className="mt-4 text-2xl font-semibold tracking-tight sm:mt-5">{title}</h1>
    </div>
  );
}
