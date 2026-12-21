export const ITEM_CATEGORIES = [
  'Furniture',
  'Lighting',
  'Ceramics & Glass',
  'Silver & Brass',
  'Artwork & Prints',
  'Textiles & Rugs',
  'Books & Ephemera',
  'Home Goods',
  'Tools',
  'Garden & Plants',
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export const ITEM_CONDITIONS = [
  'Mint',
  'Excellent',
  'Good',
  'Patina / Aged',
] as const;

export type ItemCondition = (typeof ITEM_CONDITIONS)[number];

export type ItemStatus = 'available' | 'claimed' | 'archived';
export type SpaceType = 'estate' | 'personal';

export const BLUEPRINT_LIMITS = {
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  ID_MAX: 128,
  TITLE_MAX: 120,
  DESCRIPTION_MAX: 1000,
  ERA_MAX: 60,
  DIMENSIONS_MAX: 80,
  PROVENANCE_MAX: 300,
  IMAGE_URL_MAX: 300000,
  MAX_ITEM_PHOTOS: 8,
  OWNER_NAME_MAX: 80,
  CLAIM_NOTE_MAX: 300,
  SPACE_TITLE_MAX: 100,
  SPACE_DESC_MAX: 400,
  ROLE_LABEL_MAX: 40,
} as const;

export const ESTATE_OWNER_EMAIL = 'r.brett.perry@gmail.com';

export interface AppUser {
  id: string;
  email: string;
  name: string;
  verified: boolean;
  isAdmin?: boolean;
}

export interface HeirloomItem {
  id: string;
  title: string;
  description: string;
  category: ItemCategory;
  era: string;
  condition: ItemCondition;
  dimensions: string;
  provenance: string;
  imageUrl: string;
  spaceType: SpaceType;
  ownerId: string;
  ownerName: string;
  status: ItemStatus;
  claimedByUid: string | null;
  claimedByName: string | null;
  claimNote: string;
  claimedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ItemPhoto {
  id: string;
  itemId: string;
  ownerId: string;
  imageUrl: string;
  order: number;
  visibility: 'family' | 'owner_only';
  createdAt: string;
  updatedAt: string;
}

export interface MemberProfile {
  id: string;
  uid: string;
  displayName: string;
  spaceTitle: string;
  spaceDescription: string;
  roleLabel: 'Family Member' | 'Estate Owner';
  visibility: 'family';
  createdAt: string;
  updatedAt: string;
}

export interface ItemFormInput {
  title: string;
  description: string;
  category: ItemCategory;
  era: string;
  condition: ItemCondition;
  dimensions: string;
  provenance: string;
  imageUrl: string;
  photos: string[];
  status: 'available' | 'archived';
}
