export interface Bindings {
  DB: D1Database;
  ALLOWED_ORIGINS?: string;
  AUTH_SECRET?: string;
}

export interface EncryptedVaultRecord {
  vaultId: string;
  iv: string;
  ciphertext: string;
  version: number;
  updatedAt: string;
}

export interface HashedAccountRecord {
  vaultId: string;
  phoneHash: string;
  vaultSalt: string;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
}
