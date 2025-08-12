import { createCipheriv, createDecipheriv, randomBytes, createHash } from "node:crypto"

const ALGO = "aes-256-gcm"
const KEY_LEN = 32 // 256-bit
const IV_LEN = 12 // GCM recommend 12 bytes
const TAG_LEN = 16 // Auth tag length (bytes)

function getKey(): Buffer {
  const raw = process.env.TOKEN_ENCRYPTION_KEY
  if (!raw) throw new Error("TOKEN_ENCRYPTION_KEY is required")

  // If 64-char hex, treat as raw key; else hash to 32 bytes.
  if (/^[0-9a-fA-F]{64}$/.test(raw)) return Buffer.from(raw, "hex")
  return createHash("sha256").update(raw).digest() // 32 bytes
}

export function encryptToken(plaintext: string): string {
  if (!plaintext) throw new Error("plaintext required")
  const key = getKey()
  const iv = randomBytes(IV_LEN)

  const cipher = createCipheriv(ALGO, key, iv)
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()])
  const tag = cipher.getAuthTag() // 16 bytes

  // Pack as: [iv|tag|ciphertext] -> base64
  return Buffer.concat([iv, tag, ciphertext]).toString("base64")
}

export function decryptToken(encoded: string): string {
  if (!encoded) throw new Error("encoded required")
  const key = getKey()
  const buf = Buffer.from(encoded, "base64")

  const iv = buf.subarray(0, IV_LEN)
  const tag = buf.subarray(IV_LEN, IV_LEN + TAG_LEN)
  const ciphertext = buf.subarray(IV_LEN + TAG_LEN)

  const decipher = createDecipheriv(ALGO, key, iv)
  decipher.setAuthTag(tag)

  const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8")
  return plaintext
}

export function isTokenEncrypted(token: string): boolean {
  // Obvious OAuth token prefixes -> not encrypted
  if (token.startsWith("ya29.") || token.startsWith("1//") || token === "INVALID_TOKEN_NEEDS_REAUTH") return false

  try {
    const buf = Buffer.from(token, "base64")
    return buf.length > IV_LEN + TAG_LEN // basic sanity
  } catch {
    return false
  }
}
