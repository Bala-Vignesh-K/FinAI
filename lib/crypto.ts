import { createCipherGCM, createDecipherGCM, randomBytes } from "crypto"

const ALGORITHM = "aes-256-gcm"
const KEY_LENGTH = 32 // 256 bits
const IV_LENGTH = 16 // 128 bits
const TAG_LENGTH = 16 // 128 bits

// Get encryption key from environment variable
function getEncryptionKey(): Buffer {
  const key = process.env.TOKEN_ENCRYPTION_KEY
  if (!key) {
    throw new Error("TOKEN_ENCRYPTION_KEY environment variable is required")
  }

  // If key is hex string, convert to buffer
  if (key.length === 64) {
    return Buffer.from(key, "hex")
  }

  // Otherwise, hash the key to get consistent 32-byte key
  const crypto = require("crypto")
  return crypto.createHash("sha256").update(key).digest()
}

export function encryptToken(plaintext: string): string {
  try {
    const key = getEncryptionKey()
    const iv = randomBytes(IV_LENGTH)
    const cipher = createCipherGCM(ALGORITHM, key, iv)

    let encrypted = cipher.update(plaintext, "utf8", "hex")
    encrypted += cipher.final("hex")

    const tag = cipher.getAuthTag()

    // Combine iv + tag + encrypted data
    const combined = Buffer.concat([iv, tag, Buffer.from(encrypted, "hex")])
    return combined.toString("base64")
  } catch (error) {
    console.error("Token encryption failed:", error)
    throw new Error("Failed to encrypt token")
  }
}

export function decryptToken(encryptedData: string): string {
  try {
    const key = getEncryptionKey()
    const combined = Buffer.from(encryptedData, "base64")

    // Extract iv, tag, and encrypted data
    const iv = combined.subarray(0, IV_LENGTH)
    const tag = combined.subarray(IV_LENGTH, IV_LENGTH + TAG_LENGTH)
    const encrypted = combined.subarray(IV_LENGTH + TAG_LENGTH)

    const decipher = createDecipherGCM(ALGORITHM, key, iv)
    decipher.setAuthTag(tag)

    let decrypted = decipher.update(encrypted, undefined, "utf8")
    decrypted += decipher.final("utf8")

    return decrypted
  } catch (error) {
    console.error("Token decryption failed:", error)
    throw new Error("Failed to decrypt token")
  }
}

// Utility to check if a token is encrypted (base64 format vs plaintext OAuth token)
export function isTokenEncrypted(token: string): boolean {
  // OAuth tokens typically start with specific patterns
  if (token.startsWith("ya29.") || token.startsWith("1//") || token === "INVALID_TOKEN_NEEDS_REAUTH") {
    return false
  }

  // Check if it's valid base64
  try {
    const decoded = Buffer.from(token, "base64")
    return decoded.length > IV_LENGTH + TAG_LENGTH
  } catch {
    return false
  }
}
