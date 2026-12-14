import type { EncryptedVaultRecord } from "./types";

export async function getVault(db: D1Database, vaultId: string): Promise<EncryptedVaultRecord | null> {
  const row = await db
    .prepare(
      `SELECT vault_id as vaultId, iv, ciphertext, version, updated_at as updatedAt
       FROM user_vaults
       WHERE vault_id = ?`
    )
    .bind(vaultId)
    .first<EncryptedVaultRecord>();
  return row ?? null;
}

export async function upsertVault(
  db: D1Database,
  record: EncryptedVaultRecord
): Promise<EncryptedVaultRecord> {
  await db
    .prepare(
      `INSERT INTO user_vaults (vault_id, iv, ciphertext, version, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(vault_id) DO UPDATE SET
         iv = excluded.iv,
         ciphertext = excluded.ciphertext,
         version = excluded.version,
         updated_at = excluded.updated_at`
    )
    .bind(record.vaultId, record.iv, record.ciphertext, record.version, record.updatedAt)
    .run();
  return record;
}

export async function deleteVault(db: D1Database, vaultId: string): Promise<boolean> {
  const res = await db.prepare(`DELETE FROM user_vaults WHERE vault_id = ?`).bind(vaultId).run();
  return (res.meta.changes ?? 0) > 0;
}
