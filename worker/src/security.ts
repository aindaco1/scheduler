import {
  randomToken,
  sha256Hex,
  timingSafeEqual,
} from "@dustwave/worker-core/crypto";
import { fetchProvider } from "./provider-fetch";
import { readBoundedText } from "@dustwave/worker-core/request-validation";
import type { RuntimeEnv } from "./env";
import { AppError } from "./model";

export { randomToken, sha256Hex, timingSafeEqual };
export function requireSecret(secret: string | undefined): string {
  if (!secret || secret.length < 32) throw new AppError("setup_required", 503);
  return secret;
}
type CipherConfig = Pick<
  RuntimeEnv,
  "ENCRYPTION_KEY" | "ENCRYPTION_WRITE_VERSION"
>;
type RecordContext =
  `connection:${string}` | `management:${string}` | `mail:${string}`;
const encoder = new TextEncoder();
async function recordKey(secret: string, usage: "encrypt" | "decrypt") {
  return crypto.subtle.importKey(
    "raw",
    await crypto.subtle.digest(
      "SHA-256",
      encoder.encode(requireSecret(secret)),
    ),
    "AES-GCM",
    false,
    [usage],
  );
}
function parameters(
  iv: Uint8Array<ArrayBuffer>,
  context: RecordContext,
  versioned: boolean,
) {
  return {
    name: "AES-GCM",
    iv,
    additionalData: versioned
      ? encoder.encode("scheduler:v1:" + context)
      : undefined,
  };
}
// Reader-first rollout. A missing flag keeps writes readable by the old Worker.
export async function seal(
  value: unknown,
  env: CipherConfig,
  context: RecordContext,
): Promise<string> {
  const version = env.ENCRYPTION_WRITE_VERSION ?? "legacy";
  if (version !== "v1" && version !== "legacy")
    throw new AppError("setup_required", 503);
  const key = await recordKey(env.ENCRYPTION_KEY, "encrypt");
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const bytes = new Uint8Array(
    await crypto.subtle.encrypt(
      parameters(iv, context, version === "v1"),
      key,
      encoder.encode(JSON.stringify(value)),
    ),
  );
  return (
    (version === "v1" ? "v1." : "") + btoa(String.fromCharCode(...iv, ...bytes))
  );
}
export async function unseal<T>(
  value: string,
  env: CipherConfig,
  context: RecordContext,
): Promise<T> {
  // A period cannot occur in legacy base64. Never retry a failed decrypt.
  const versioned = value.startsWith("v1.");
  if (!versioned && value.includes("."))
    throw new AppError("invalid_encrypted_record", 503);
  const data = Uint8Array.from(atob(versioned ? value.slice(3) : value), (c) =>
    c.charCodeAt(0),
  );
  const key = await recordKey(env.ENCRYPTION_KEY, "decrypt");
  const plain = await crypto.subtle.decrypt(
    parameters(data.slice(0, 12), context, versioned),
    key,
    data.subarray(12),
  );
  return JSON.parse(new TextDecoder().decode(plain));
}
export async function boundedJson<T>(
  response: Response,
  limit = 2_000_000,
): Promise<T> {
  const request = new Request("https://bounded.internal/", {
    method: "POST",
    body: response.body,
  });
  try {
    return JSON.parse(await readBoundedText(request, limit));
  } catch {
    // JSON parser errors may contain a fragment of the private provider body.
    throw new AppError("provider_response_invalid", 503);
  }
}
export async function checkTurnstile(
  secret: string | undefined,
  token: string,
  action: string,
  origin: string,
  ip: string,
) {
  if (!secret) throw new AppError("setup_required", 503);
  if (!token || token.length > 2048) throw new AppError("challenge_required");
  let result: { success?: boolean; hostname?: string; action?: string };
  try {
    const response = await fetchProvider(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          secret,
          response: token,
          remoteip: ip || undefined,
          idempotency_key: crypto.randomUUID(),
        }),
      },
      10_000,
    );
    if (!response.ok) throw new Error("verification");
    result = await boundedJson(response, 16_384);
  } catch {
    throw new AppError("challenge_unavailable", 503, true);
  }
  const local = ["localhost", "127.0.0.1"].includes(new URL(origin).hostname);
  const testKey = secret === "1x0000000000000000000000000000000AA";
  if (
    !(local && testKey) &&
    (result.hostname !== new URL(origin).hostname || result.action !== action)
  )
    throw new AppError("challenge_failed");
  if (!result.success || (!local && testKey))
    throw new AppError("challenge_failed");
}
