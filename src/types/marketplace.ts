import type { Timestamp } from 'firebase/firestore';

export type ListingCategory =
  | 'Books & Notes'
  | 'Electronics'
  | 'Lab & Gear'
  | 'Dorm & Living'
  | 'Sports & Hobby'
  | 'Other';

export type ItemCondition = 'New' | 'Like New' | 'Good' | 'Fair';

export type CurrencyCode = 'INR' | 'USD';

export type ListingStatus = 'available' | 'booked' | 'completed' | 'cancelled';

export type BookingDealType = 'price' | 'swap';

export type BookingStatus = 'confirmed' | 'completed' | 'cancelled';

export const LISTING_CATEGORIES: ListingCategory[] = [
  'Books & Notes',
  'Electronics',
  'Lab & Gear',
  'Dorm & Living',
  'Sports & Hobby',
  'Other',
];

export const ITEM_CONDITIONS: ItemCondition[] = ['New', 'Like New', 'Good', 'Fair'];

export const SCHEMA_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
  PHOTO_PATTERN: /^data:image\/(jpeg|jpg|png|webp);base64,/,
  DISPLAY_NAME_MIN: 1,
  DISPLAY_NAME_MAX: 80,
  CAMPUS_HANDLE_MIN: 1,
  CAMPUS_HANDLE_MAX: 60,
  TITLE_MIN: 3,
  TITLE_MAX: 100,
  DESCRIPTION_MIN: 10,
  DESCRIPTION_MAX: 800,
  PRICE_MIN: 0,
  PRICE_MAX: 1000000,
  EXCHANGE_FOR_MIN: 2,
  EXCHANGE_FOR_MAX: 200,
  PHOTO_MIN: 20,
  PHOTO_MAX: 450000,
  MEETUP_SPOT_MIN: 2,
  MEETUP_SPOT_MAX: 100,
  SLOTS_MIN: 1,
  SLOTS_MAX: 6,
  SLOT_LABEL_MIN: 2,
  SLOT_LABEL_MAX: 60,
  SWAP_OFFER_MIN: 2,
  SWAP_OFFER_MAX: 200,
  NOTE_MAX: 300,
} as const;

export interface UserProfile {
  uid: string;
  displayName: string;
  campusHandle: string;
  rulesAccepted: boolean;
  rulesAcceptedAt: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Listing {
  id: string;
  sellerId: string;
  sellerName: string;
  title: string;
  description: string;
  category: ListingCategory;
  condition: ItemCondition;
  price: number;
  currency: CurrencyCode;
  exchangeFor: string;
  acceptsSwap: boolean;
  photoDataUrl: string;
  meetupSpot: string;
  availableSlots: string[];
  bookedSlots: string[];
  activeBookingId: string;
  status: ListingStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Booking {
  id: string;
  listingId: string;
  listingTitle: string;
  sellerId: string;
  sellerName: string;
  buyerId: string;
  buyerName: string;
  dealType: BookingDealType;
  agreedPrice: number;
  currency: CurrencyCode;
  swapOfferItem: string;
  slot: string;
  meetupSpot: string;
  note: string;
  status: BookingStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
