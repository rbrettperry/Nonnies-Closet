import PocketBase, { type RecordModel } from 'pocketbase';
import type { AppUser } from '../types/heirloom';

export const POCKETBASE_URL = 'https://nonnie.rbrett.net';

export const pb = new PocketBase(POCKETBASE_URL);
pb.autoCancellation(false);

export function toAppUser(record: RecordModel | null | undefined): AppUser | null {
  if (!record || typeof record.id !== 'string') return null;
  return {
    id: record.id,
    email: typeof record.email === 'string' ? record.email : '',
    name: typeof record.name === 'string' ? record.name : '',
    verified: Boolean(record.verified),
    isAdmin: typeof record.isAdmin === 'boolean' ? record.isAdmin : undefined,
  };
}

export function getCurrentUser(): AppUser | null {
  if (!pb.authStore.isValid) return null;
  return toAppUser(pb.authStore.record);
}

let connectionTested = false;

export async function testPocketBaseConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await pb.health.check();
  } catch (error) {
    console.error(
      `Please check your PocketBase connection at ${POCKETBASE_URL}: server appears unreachable.`,
      error
    );
  }
}
