import type { User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { db } from './firebase';

export function isOwnerAdminUser(_user: User | null | undefined): boolean {
  return false;
}

export async function checkIsAdminUser(user: User | null | undefined): Promise<{
  isOwner: boolean;
  isAdmin: boolean;
}> {
  if (!user || !user.emailVerified) {
    return { isOwner: false, isAdmin: false };
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return { isOwner: false, isAdmin: snap.exists() };
  } catch {
    return { isOwner: false, isAdmin: false };
  }
}
