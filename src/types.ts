export interface Bindings {
  DB: D1Database;
  ALLOWED_ORIGINS?: string;
  AUTH_SECRET?: string;
  USER1_PHONE?: string;
  USER1_PIN?: string;
  USER2_PHONE?: string;
  USER2_PIN?: string;
  /** Optional Fast2SMS API key for sending real SMS OTPs. */
  FAST2SMS_API_KEY?: string;
}

export interface EncryptedVaultRecord {
  vaultId: string;
  iv: string;
  ciphertext: string;
  version: number;
  updatedAt: string;
}

export interface HashedAccountRecord {
  phoneHash: string;
  vaultId: string;
  vaultSalt: string;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
}
