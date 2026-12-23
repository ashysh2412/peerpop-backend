import { cookies } from "next/headers";

/** MOCKUP ONLY: local pictures for the owner. The "mock=v2" cookie shows the refined Home. Never set in production. */
export async function isV2() {
  return (await cookies()).get("mock")?.value === "v2";
}
