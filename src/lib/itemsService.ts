import { ClientResponseError, type RecordModel } from 'pocketbase';
import { pb } from './pocketbase';
import { handlePocketBaseError, OperationType } from './pocketbaseErrors';
import {
  BLUEPRINT_LIMITS,
  type AppUser,
  type HeirloomItem,
  type ItemCategory,
  type ItemCondition,
  type ItemFormInput,
  type ItemPhoto,
  type ItemStatus,
  type MemberProfile,
  type SpaceType,
} from '../types/heirloom';

export const COLLECTIONS = {
  USERS: 'users',
  ITEMS: 'items',
  ITEM_PHOTOS: 'itemPhotos',
  MEMBER_PROFILES: 'memberProfiles',
  ADMINS: 'admins',
} as const;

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

export function mapItemRecord(record: RecordModel): HeirloomItem {
  return {
    id: record.id,
    title: typeof record.title === 'string' ? record.title : '',
    description: typeof record.description === 'string' ? record.description : '',
    category: record.category as ItemCategory,
    era: typeof record.era === 'string' ? record.era : '',
    condition: record.condition as ItemCondition,
    dimensions: typeof record.dimensions === 'string' ? record.dimensions : '',
    provenance: typeof record.provenance === 'string' ? record.provenance : '',
    imageUrl: typeof record.imageUrl === 'string' ? record.imageUrl : '',
    spaceType: (record.spaceType === 'estate' ? 'estate' : 'personal') as SpaceType,
    ownerId: typeof record.ownerId === 'string' ? record.ownerId : '',
    ownerName: typeof record.ownerName === 'string' ? record.ownerName : 'Family Member',
    status: (record.status || 'available') as ItemStatus,
    claimedByUid:
      typeof record.claimedByUid === 'string' && record.claimedByUid ? record.claimedByUid : null,
    claimedByName:
      typeof record.claimedByName === 'string' && record.claimedByName
        ? record.claimedByName
        : null,
    claimNote: typeof record.claimNote === 'string' ? record.claimNote : '',
    claimedAt: typeof record.claimedAt === 'string' && record.claimedAt ? record.claimedAt : null,
    createdAt:
      (typeof record.createdAt === 'string' && record.createdAt) ||
      (typeof record.created === 'string' ? record.created : ''),
    updatedAt:
      (typeof record.updatedAt === 'string' && record.updatedAt) ||
      (typeof record.updated === 'string' ? record.updated : ''),
  };
}

export function mapItemPhotoRecord(record: RecordModel): ItemPhoto {
  return {
    id: record.id,
    itemId: typeof record.itemId === 'string' ? record.itemId : '',
    ownerId: typeof record.ownerId === 'string' ? record.ownerId : '',
    imageUrl: typeof record.imageUrl === 'string' ? record.imageUrl : '',
    order: typeof record.order === 'number' ? record.order : 0,
    visibility: record.visibility === 'owner_only' ? 'owner_only' : 'family',
    createdAt:
      (typeof record.createdAt === 'string' && record.createdAt) ||
      (typeof record.created === 'string' ? record.created : ''),
    updatedAt:
      (typeof record.updatedAt === 'string' && record.updatedAt) ||
      (typeof record.updated === 'string' ? record.updated : ''),
  };
}

export function mapProfileRecord(record: RecordModel): MemberProfile {
  return {
    id: record.id,
    uid: typeof record.uid === 'string' && record.uid ? record.uid : record.id,
    displayName: typeof record.displayName === 'string' ? record.displayName : 'Family Member',
    spaceTitle: typeof record.spaceTitle === 'string' ? record.spaceTitle : 'Family Space',
    spaceDescription: typeof record.spaceDescription === 'string' ? record.spaceDescription : '',
    roleLabel: record.roleLabel === 'Estate Owner' ? 'Estate Owner' : 'Family Member',
    visibility: 'family',
    createdAt:
      (typeof record.createdAt === 'string' && record.createdAt) ||
      (typeof record.created === 'string' ? record.created : ''),
    updatedAt:
      (typeof record.updatedAt === 'string' && record.updatedAt) ||
      (typeof record.updated === 'string' ? record.updated : ''),
  };
}

export async function ensureUserRecords(user: AppUser, isOwner: boolean): Promise<MemberProfile> {
  const profilePath = `${COLLECTIONS.MEMBER_PROFILES}/${user.id}`;
  const fallbackName = clampText(
    user.name || user.email?.split('@')[0] || 'Family Member',
    BLUEPRINT_LIMITS.OWNER_NAME_MAX,
    'Family Member'
  );

  try {
    try {
      const existing = await pb
        .collection(COLLECTIONS.MEMBER_PROFILES)
        .getFirstListItem(pb.filter('uid = {:uid}', { uid: user.id }));
      return mapProfileRecord(existing);
    } catch (error) {
      if (!(error instanceof ClientResponseError && error.status === 404)) {
        throw error;
      }
    }

    const firstName = fallbackName.split(' ')[0] || fallbackName;
    const created = await pb.collection(COLLECTIONS.MEMBER_PROFILES).create({
      uid: user.id,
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
      visibility: 'family',
    });

    return mapProfileRecord(created);
  } catch (error) {
    handlePocketBaseError(error, OperationType.WRITE, profilePath);
  }
}

export async function updateMemberProfile(
  userId: string,
  updates: {
    displayName: string;
    spaceTitle: string;
    spaceDescription: string;
  },
  profileRecordId?: string
): Promise<MemberProfile> {
  const path = `${COLLECTIONS.MEMBER_PROFILES}/${profileRecordId || userId}`;
  const clampedName = clampText(
    updates.displayName,
    BLUEPRINT_LIMITS.OWNER_NAME_MAX,
    'Family Member'
  );

  try {
    let recordId = profileRecordId;
    if (!recordId) {
      const existing = await pb
        .collection(COLLECTIONS.MEMBER_PROFILES)
        .getFirstListItem(pb.filter('uid = {:uid}', { uid: userId }));
      recordId = existing.id;
    }

    const updated = await pb.collection(COLLECTIONS.MEMBER_PROFILES).update(recordId, {
      displayName: clampedName,
      spaceTitle: clampText(updates.spaceTitle, BLUEPRINT_LIMITS.SPACE_TITLE_MAX, 'Family Space'),
      spaceDescription: clampText(updates.spaceDescription, BLUEPRINT_LIMITS.SPACE_DESC_MAX),
    });

    // Best-effort sync of display name on the PocketBase auth user record
    try {
      await pb.collection(COLLECTIONS.USERS).update(userId, { name: clampedName });
    } catch {
      // Non-fatal if users update rule restricts this field
    }

    return mapProfileRecord(updated);
  } catch (error) {
    handlePocketBaseError(error, OperationType.UPDATE, path);
  }
}

export async function getItemPhotos(itemId: string): Promise<string[]> {
  const photosPath = `${COLLECTIONS.ITEM_PHOTOS}?itemId=${itemId}`;
  try {
    const records = await pb.collection(COLLECTIONS.ITEM_PHOTOS).getFullList({
      filter: pb.filter('itemId = {:itemId}', { itemId }),
    });
    const docs = records
      .map(mapItemPhotoRecord)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    return docs.map((d) => d.imageUrl).filter(Boolean);
  } catch (error) {
    handlePocketBaseError(error, OperationType.LIST, photosPath);
  }
}

export async function createItem(
  input: ItemFormInput,
  spaceType: SpaceType,
  user: AppUser,
  ownerName: string
): Promise<string> {
  const path = COLLECTIONS.ITEMS;
  const photos = normalizePhotos(input.photos, input.imageUrl);
  const coverUrl = photos[0] || '';
  const visibility = input.status === 'archived' ? 'owner_only' : 'family';

  try {
    const createdItem = await pb.collection(COLLECTIONS.ITEMS).create({
      title: clampText(input.title, BLUEPRINT_LIMITS.TITLE_MAX, 'Untitled Heirloom'),
      description: clampText(input.description, BLUEPRINT_LIMITS.DESCRIPTION_MAX),
      category: input.category,
      era: clampText(input.era, BLUEPRINT_LIMITS.ERA_MAX),
      condition: input.condition,
      dimensions: clampText(input.dimensions, BLUEPRINT_LIMITS.DIMENSIONS_MAX),
      provenance: clampText(input.provenance, BLUEPRINT_LIMITS.PROVENANCE_MAX),
      imageUrl: coverUrl,
      spaceType,
      ownerId: user.id,
      ownerName: clampText(ownerName, BLUEPRINT_LIMITS.OWNER_NAME_MAX, 'Family Member'),
      status: input.status,
      claimedByUid: '',
      claimedByName: '',
      claimNote: '',
      claimedAt: '',
    });

    await Promise.all(
      photos.map((photoUrl, index) =>
        pb.collection(COLLECTIONS.ITEM_PHOTOS).create({
          itemId: createdItem.id,
          ownerId: user.id,
          imageUrl: photoUrl,
          order: index,
          visibility,
        })
      )
    );

    return createdItem.id;
  } catch (error) {
    handlePocketBaseError(error, OperationType.CREATE, path);
  }
}

export async function updateItemDetails(
  itemId: string,
  currentStatus: ItemStatus,
  input: ItemFormInput,
  ownerName: string,
  ownerId: string
): Promise<void> {
  const path = `${COLLECTIONS.ITEMS}/${itemId}`;
  const photosPath = `${COLLECTIONS.ITEM_PHOTOS}?itemId=${itemId}`;
  const nextStatus: ItemStatus = currentStatus === 'claimed' ? 'claimed' : input.status;
  const visibility = nextStatus === 'archived' ? 'owner_only' : 'family';
  const photos = normalizePhotos(input.photos, input.imageUrl);
  const coverUrl = photos[0] || '';

  let existingPhotos: RecordModel[];
  try {
    existingPhotos = await pb.collection(COLLECTIONS.ITEM_PHOTOS).getFullList({
      filter: pb.filter('itemId = {:itemId}', { itemId }),
    });
  } catch (error) {
    handlePocketBaseError(error, OperationType.LIST, photosPath);
  }

  try {
    await pb.collection(COLLECTIONS.ITEMS).update(itemId, {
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
    });

    await Promise.all(
      existingPhotos.map((photoRec) => pb.collection(COLLECTIONS.ITEM_PHOTOS).delete(photoRec.id))
    );

    await Promise.all(
      photos.map((photoUrl, index) =>
        pb.collection(COLLECTIONS.ITEM_PHOTOS).create({
          itemId,
          ownerId,
          imageUrl: photoUrl,
          order: index,
          visibility,
        })
      )
    );
  } catch (error) {
    handlePocketBaseError(error, OperationType.UPDATE, path);
  }
}

export async function toggleItemVisibility(
  itemId: string,
  nextStatus: 'available' | 'archived'
): Promise<void> {
  const path = `${COLLECTIONS.ITEMS}/${itemId}`;
  const photosPath = `${COLLECTIONS.ITEM_PHOTOS}?itemId=${itemId}`;
  const visibility = nextStatus === 'archived' ? 'owner_only' : 'family';

  let existingPhotos: RecordModel[];
  try {
    existingPhotos = await pb.collection(COLLECTIONS.ITEM_PHOTOS).getFullList({
      filter: pb.filter('itemId = {:itemId}', { itemId }),
    });
  } catch (error) {
    handlePocketBaseError(error, OperationType.LIST, photosPath);
  }

  try {
    await pb.collection(COLLECTIONS.ITEMS).update(itemId, {
      status: nextStatus,
    });

    await Promise.all(
      existingPhotos.map((photoRec) =>
        pb.collection(COLLECTIONS.ITEM_PHOTOS).update(photoRec.id, {
          visibility,
        })
      )
    );
  } catch (error) {
    handlePocketBaseError(error, OperationType.UPDATE, path);
  }
}

export async function claimItem(
  itemId: string,
  user: AppUser,
  claimantName: string,
  claimNote: string
): Promise<void> {
  const path = `${COLLECTIONS.ITEMS}/${itemId}`;

  try {
    let currentRecord: RecordModel;
    try {
      currentRecord = await pb.collection(COLLECTIONS.ITEMS).getOne(itemId);
    } catch (error) {
      if (error instanceof ClientResponseError && error.status === 404) {
        throw new Error('CONFLICT: This piece is no longer in the catalog.');
      }
      throw error;
    }

    if (currentRecord.status !== 'available') {
      throw new Error('CONFLICT: This piece was just claimed by another family member.');
    }

    try {
      await pb.collection(COLLECTIONS.ITEMS).update(itemId, {
        status: 'claimed',
        claimedByUid: user.id,
        claimedByName: clampText(claimantName, BLUEPRINT_LIMITS.OWNER_NAME_MAX, 'Family Member'),
        claimNote: clampText(claimNote, BLUEPRINT_LIMITS.CLAIM_NOTE_MAX),
        claimedAt: new Date().toISOString(),
      });
    } catch (error) {
      if (error instanceof ClientResponseError && (error.status === 403 || error.status === 404)) {
        throw new Error(
          'CONFLICT: This piece was just claimed by another family member or is no longer available.'
        );
      }
      throw error;
    }
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('CONFLICT:')) {
      throw new Error(error.message.replace('CONFLICT: ', ''));
    }
    handlePocketBaseError(error, OperationType.UPDATE, path);
  }
}

export async function releaseClaim(itemId: string): Promise<void> {
  const path = `${COLLECTIONS.ITEMS}/${itemId}`;
  try {
    await pb.collection(COLLECTIONS.ITEMS).update(itemId, {
      status: 'available',
      claimedByUid: '',
      claimedByName: '',
      claimNote: '',
      claimedAt: '',
    });
  } catch (error) {
    handlePocketBaseError(error, OperationType.UPDATE, path);
  }
}

export async function deleteItem(itemId: string): Promise<void> {
  const path = `${COLLECTIONS.ITEMS}/${itemId}`;
  const photosPath = `${COLLECTIONS.ITEM_PHOTOS}?itemId=${itemId}`;

  let existingPhotos: RecordModel[];
  try {
    existingPhotos = await pb.collection(COLLECTIONS.ITEM_PHOTOS).getFullList({
      filter: pb.filter('itemId = {:itemId}', { itemId }),
    });
  } catch (error) {
    handlePocketBaseError(error, OperationType.LIST, photosPath);
  }

  try {
    await Promise.all(
      existingPhotos.map((photoRec) =>
        pb
          .collection(COLLECTIONS.ITEM_PHOTOS)
          .delete(photoRec.id)
          .catch((err) => {
            if (!(err instanceof ClientResponseError && err.status === 404)) {
              throw err;
            }
          })
      )
    );
    await pb.collection(COLLECTIONS.ITEMS).delete(itemId);
  } catch (error) {
    handlePocketBaseError(error, OperationType.DELETE, path);
  }
}
