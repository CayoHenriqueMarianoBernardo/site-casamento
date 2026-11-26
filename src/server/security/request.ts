import "server-only";
import { headers } from "next/headers";
import { sha256 } from "./tokens";

/** Identificador anônimo do cliente (hash do IP) para rate limit — o IP não é armazenado. */
export async function clientFingerprint() {
  const h = await headers();
  const ip =
    h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  return sha256(`${ip}|${process.env.SESSION_SECRET ?? ""}`).slice(0, 32);
}
