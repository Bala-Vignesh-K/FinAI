import { createCipherGCM, createDecipherGCM, randomBytes, createHash } from "crypto"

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
  return createHash("sha256").update(key).digest()
}

export function encryptToken(plaintext: string): string {
  try {
    console.log("Starting token encryption...")

    const key = getEncryptionKey()
    console.log("Encryption key obtained, length:", key.length)

    const iv = randomBytes(IV_LENGTH)
    console.log("IV generated, length:", iv.length)

    const cipher = createCipherGCM(ALGORITHM, key, iv)
    console.log("Cipher created successfully")

    let encrypted = cipher.update(plaintext, "utf8", "hex")
    encrypted += cipher.final("hex")
    console.log("Encryption completed")

    const tag = cipher.getAuthTag()
    console.log("Auth tag obtained")

    // Combine iv + tag + encrypted data
    const combined = Buffer.concat([iv, tag, Buffer.from(encrypted, "hex")])
    const result = combined.toString("base64")
    console.log("Token encryption successful")

    return result
  } catch (error) {
    console.error("Token encryption failed at step:", error)
    console.error("Error name:", error.name)
    console.error("Error message:", error.message)
    console.error("Error stack:", error.stack)
    throw new Error(`Failed to encrypt token: ${error.message}`)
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
