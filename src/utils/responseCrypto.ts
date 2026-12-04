/**
 * Decrypts encrypted API responses (`sign_in`, `get_user_role`, ...).
 *
 * Format: `encrypted_data` = base64( IV (12 bytes) ‖ ciphertext ‖ GCM tag (16 bytes) ),
 * AES-256-GCM, with the key in `VITE_RESPONSE_ENC_KEY` as a base64 string of 32 bytes.
 *
 * This is obfuscation, not confidentiality: the key is part of the browser bundle, so anyone
 * who can load the app can read it. TLS protects the data in transit and the server enforces
 * access. Never log the key or a decrypted payload.
 */
const IV_BYTES = 12;
const KEY_BYTES = 32;

const base64ToBytes = (value: string): Uint8Array =>
  Uint8Array.from(atob(value), (char) => char.charCodeAt(0));

let cachedKey: Promise<CryptoKey> | null = null;

function getKey(): Promise<CryptoKey> {
  if (!cachedKey) {
    const encoded = import.meta.env.VITE_RESPONSE_ENC_KEY;
    cachedKey = (async () => {
      if (!encoded) throw new Error('VITE_RESPONSE_ENC_KEY is not set');
      // The key is the 32 decoded bytes, not the base64 text.
      const raw = base64ToBytes(encoded.trim());
      if (raw.length !== KEY_BYTES) throw new Error('VITE_RESPONSE_ENC_KEY is not a 32-byte key');
      return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
    })();
    // Retry on the next call after a failure (for example a key added without a reload).
    cachedKey.catch(() => {
      cachedKey = null;
    });
  }
  return cachedKey;
}

export async function decryptPayload<T = unknown>(dataBase64: string): Promise<T> {
  const bytes = base64ToBytes(dataBase64);
  if (bytes.length <= IV_BYTES + 16) throw new Error('Encrypted payload is too short');
  const iv = bytes.slice(0, IV_BYTES);
  const ciphertextWithTag = bytes.slice(IV_BYTES); // Web Crypto expects the tag appended
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await getKey(), ciphertextWithTag);
  return JSON.parse(new TextDecoder().decode(plain)) as T;
}

/**
 * Returns the real payload of a response body in every rollout phase:
 * - no `encrypted_data`: the body as it is;
 * - `encrypted_data` present: the decrypted payload;
 * - while the server still sends plaintext fields as well, a payload that can't be decrypted
 *   falls back to those fields. Once only `encrypted_data` is sent, it throws instead.
 */
export async function unwrap<T = any>(body: T): Promise<T> {
  const encrypted = (body as { encrypted_data?: unknown } | null)?.encrypted_data;
  if (typeof encrypted !== 'string') return body;

  try {
    return await decryptPayload<T>(encrypted);
  } catch (error) {
    const { encrypted_data: _ignored, ...plaintext } = body as Record<string, unknown>;
    if (Object.keys(plaintext).length > 0) {
      console.warn('[response-crypto] Could not decrypt the response; using its plaintext fields.', (error as Error).message);
      return plaintext as T;
    }
    console.error('[response-crypto] Could not decrypt the response.', (error as Error).message);
    throw new Error('Could not read the server response. Please try again or contact support.');
  }
}
