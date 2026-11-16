import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreErrors';
import {
  BLUEPRINT_LIMITS,
  type ItemFormInput,
  type ItemPhoto,
  type ItemStatus,
  type MemberProfile,
  type SpaceType,
} from '../types/heirloom';

function clampText(value: string, max: number, fallback = ''): string {
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, max);
}

function normalizePhotos(photos: string[], fallbackImageUrl: string): string[] {
  const cleaned = photos
    .map((url) => clampText(url, BLUEPRINT_LIMITS.IMAGE_URL_MAX))
    .filter(Boolean)
    .slice(0, BLUEPRINT_LIMITS.MAX_ITEM_PHOTOS);

  if (cleaned.length > 0) {
    return cleaned;
  }

  const fallback = clampText(fallbackImageUrl, BLUEPRINT_LIMITS.IMAGE_URL_MAX);
  return fallback ? [fallback] : [];
}

export function generateSafeId(prefix = 'item'): string {
  const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'item';
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  return `${safePrefix}_${rand}`.slice(0, BLUEPRINT_LIMITS.ID_MAX);
}

export async function ensureUserRecords(user: User, isOwner: boolean): Promise<MemberProfile> {
  const profilePath = `memberProfiles/${user.uid}`;
  const privatePath = `usersPrivate/${user.uid}`;
  const profileRef = doc(db, 'memberProfiles', user.uid);
  const privateRef = doc(db, 'usersPrivate', user.uid);

  const fallbackName = clampText(
    user.displayName || user.email?.split('@')[0] || 'Family Member',
    BLUEPRINT_LIMITS.OWNER_NAME_MAX,
    'Family Member'
  );

  // Ensure isolated PII record exists
  try {
    const privateSnap = await getDoc(privateRef);
    if (!privateSnap.exists()) {
      await setDoc(privateRef, {
        uid: user.uid,
        email: clampText(user.email || `${user.uid}@family.local`, 254),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }

  // Ensure non-PII MemberProfile exists
  try {
    const profileSnap = await getDoc(profileRef);
    if (profileSnap.exists()) {
      return profileSnap.data() as MemberProfile;
    }

    const firstName = fallbackName.split(' ')[0] || fallbackName;
    const newProfile = {
      uid: user.uid,
      displayName: fallbackName,
      spaceTitle: clampText(
        isOwner ? 'Main Estate & Curated Parlor' : `${firstName}'s Family Space`,
        BLUEPRINT_LIMITS.SPACE_TITLE_MAX
      ),
      spaceDescription: clampText(
        isOwner
          ? 'Primary family estate pieces photographed and cataloged for relatives to browse and claim.'
          : 'Personal antiques, furniture, and household treasures shared with the family.',
        BLUEPRINT_LIMITS.SPACE_DESC_MAX
      ),
      roleLabel: isOwner ? 'Estate Owner' : 'Family Member',
      visibility: 'family' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(profileRef, newProfile);
    const createdSnap = await getDoc(profileRef);
    return (createdSnap.data() as MemberProfile) || (newProfile as unknown as MemberProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }
}

export async function updateMemberProfile(
  userId: string,
  updates: {
    displayName: string;
    spaceTitle: string;
    spaceDescription: string;
  }
): Promise<void> {
  const path = `memberProfiles/${userId}`;
  try {
    await updateDoc(doc(db, 'memberProfiles', userId), {
      displayName: clampText(updates.displayName, BLUEPRINT_LIMITS.OWNER_NAME_MAX, 'Family Member'),
      spaceTitle: clampText(updates.spaceTitle, BLUEPRINT_LIMITS.SPACE_TITLE_MAX, 'Family Space'),
      spaceDescription: clampText(updates.spaceDescription, BLUEPRINT_LIMITS.SPACE_DESC_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function getItemPhotos(itemId: string): Promise<string[]> {
  const photosPath = `items/${itemId}/photos`;
  try {
    const snap = await getDocs(collection(db, 'items', itemId, 'photos'));
    const docs = snap.docs
      .map((d) => d.data() as ItemPhoto)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    return docs.map((d) => d.imageUrl).filter(Boolean);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, photosPath);
  }
}

export async function createItem(
  input: ItemFormInput,
  spaceType: SpaceType,
  user: User,
  ownerName: string
): Promise<string> {
  const id = generateSafeId(spaceType === 'estate' ? 'est' : 'itm');
  const path = `items/${id}`;
  const photos = normalizePhotos(input.photos, input.imageUrl);
  const coverUrl = photos[0] || '';
  const visibility = input.status === 'archived' ? 'owner_only' : 'family';

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'items', id), {
      id,
      title: clampText(input.title, BLUEPRINT_LIMITS.TITLE_MAX, 'Untitled Heirloom'),
      description: clampText(input.description, BLUEPRINT_LIMITS.DESCRIPTION_MAX),
      category: input.category,
      era: clampText(input.era, BLUEPRINT_LIMITS.ERA_MAX),
      condition: input.condition,
      dimensions: clampText(input.dimensions, BLUEPRINT_LIMITS.DIMENSIONS_MAX),
      provenance: clampText(input.provenance, BLUEPRINT_LIMITS.PROVENANCE_MAX),
      imageUrl: coverUrl,
      spaceType,
      ownerId: user.uid,
      ownerName: clampText(ownerName, BLUEPRINT_LIMITS.OWNER_NAME_MAX, 'Family Member'),
      status: input.status,
      claimedByUid: null,
      claimedByName: null,
      claimNote: '',
      claimedAt: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    photos.forEach((photoUrl, index) => {
      const photoId = generateSafeId('pho');
      batch.set(doc(db, 'items', id, 'photos', photoId), {
        id: photoId,
        itemId: id,
        ownerId: user.uid,
        imageUrl: photoUrl,
        order: index,
        visibility,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    await batch.commit();
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateItemDetails(
  itemId: string,
  currentStatus: ItemStatus,
  input: ItemFormInput,
  ownerName: string,
  ownerId: string
): Promise<void> {
  const path = `items/${itemId}`;
  const photosPath = `items/${itemId}/photos`;
  const nextStatus: ItemStatus =
    currentStatus === 'claimed' ? 'claimed' : input.status;
  const visibility = nextStatus === 'archived' ? 'owner_only' : 'family';
  const photos = normalizePhotos(input.photos, input.imageUrl);
  const coverUrl = photos[0] || '';

  let existingPhotoDocs;
  try {
    existingPhotoDocs = await getDocs(collection(db, 'items', itemId, 'photos'));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, photosPath);
  }

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'items', itemId), {
      title: clampText(input.title, BLUEPRINT_LIMITS.TITLE_MAX, 'Untitled Heirloom'),
      description: clampText(input.description, BLUEPRINT_LIMITS.DESCRIPTION_MAX),
      category: input.category,
      era: clampText(input.era, BLUEPRINT_LIMITS.ERA_MAX),
      condition: input.condition,
      dimensions: clampText(input.dimensions, BLUEPRINT_LIMITS.DIMENSIONS_MAX),
      provenance: clampText(input.provenance, BLUEPRINT_LIMITS.PROVENANCE_MAX),
      imageUrl: coverUrl,
      ownerName: clampText(ownerName, BLUEPRINT_LIMITS.OWNER_NAME_MAX, 'Family Member'),
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });

    existingPhotoDocs.docs.forEach((existingDoc) => {
      batch.delete(existingDoc.ref);
    });

    photos.forEach((photoUrl, index) => {
      const photoId = generateSafeId('pho');
      batch.set(doc(db, 'items', itemId, 'photos', photoId), {
        id: photoId,
        itemId,
        ownerId,
        imageUrl: photoUrl,
        order: index,
        visibility,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleItemVisibility(
  itemId: string,
  nextStatus: 'available' | 'archived'
): Promise<void> {
  const path = `items/${itemId}`;
  const photosPath = `items/${itemId}/photos`;
  const visibility = nextStatus === 'archived' ? 'owner_only' : 'family';

  let existingPhotoDocs;
  try {
    existingPhotoDocs = await getDocs(collection(db, 'items', itemId, 'photos'));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, photosPath);
  }

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'items', itemId), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });

    existingPhotoDocs.docs.forEach((photoDoc) => {
      batch.update(photoDoc.ref, {
        visibility,
        updatedAt: serverTimestamp(),
      });
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function claimItem(
  itemId: string,
  user: User,
  claimantName: string,
  claimNote: string
): Promise<void> {
  const path = `items/${itemId}`;
  const itemRef = doc(db, 'items', itemId);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(itemRef);
      if (!snap.exists()) {
        throw new Error('CONFLICT: This piece is no longer in the catalog.');
      }
      const data = snap.data();
      if (data.status !== 'available') {
        throw new Error('CONFLICT: This piece was just claimed by another family member.');
      }
      tx.update(itemRef, {
        status: 'claimed',
        claimedByUid: user.uid,
        claimedByName: clampText(claimantName, BLUEPRINT_LIMITS.OWNER_NAME_MAX, 'Family Member'),
        claimNote: clampText(claimNote, BLUEPRINT_LIMITS.CLAIM_NOTE_MAX),
        claimedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('CONFLICT:')) {
      throw new Error(error.message.replace('CONFLICT: ', ''));
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function releaseClaim(itemId: string): Promise<void> {
  const path = `items/${itemId}`;
  try {
    await updateDoc(doc(db, 'items', itemId), {
      status: 'available',
      claimedByUid: null,
      claimedByName: null,
      claimNote: '',
      claimedAt: null,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteItem(itemId: string): Promise<void> {
  const path = `items/${itemId}`;
  const photosPath = `items/${itemId}/photos`;

  let existingPhotoDocs;
  try {
    existingPhotoDocs = await getDocs(collection(db, 'items', itemId, 'photos'));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, photosPath);
  }

  try {
    const batch = writeBatch(db);
    existingPhotoDocs.docs.forEach((photoDoc) => {
      batch.delete(photoDoc.ref);
    });
    batch.delete(doc(db, 'items', itemId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function getItemsCollectionRef() {
  return collection(db, 'items');
}
