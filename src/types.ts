export interface Bindings {
  DB: D1Database;
  ALLOWED_ORIGINS?: string;
  AUTH_SECRET?: string;
  USER1_PHONE?: string;
  USER1_PIN?: string;
  USER2_PHONE?: string;
  USER2_PIN?: string;
}

export interface EncryptedVaultRecord {
  vaultId: string;
  iv: string;
  ciphertext: string;
  version: number;
  updatedAt: string;
}
