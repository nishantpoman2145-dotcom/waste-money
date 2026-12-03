import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  SCHEMA_LIMITS,
  type Booking,
  type BookingDealType,
  type CurrencyCode,
  type ItemCondition,
  type Listing,
  type ListingCategory,
  type UserProfile,
} from '../types/marketplace';
import { generateFirestoreId } from '../utils/formatters';

function clampString(value: string, max: number): string {
  return value.trim().slice(0, max);
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function ensureUserAccountWithRules(
  user: User,
  campusHandle?: string
): Promise<UserProfile> {
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const privatePath = `users/${uid}/private/info`;

  const displayName = clampString(
    user.displayName || user.email?.split('@')[0] || 'Student',
    SCHEMA_LIMITS.DISPLAY_NAME_MAX
  );
  const resolvedHandle = clampString(
    campusHandle || 'Campus Student',
    SCHEMA_LIMITS.CAMPUS_HANDLE_MAX
  );
  const email = clampString(user.email || '', 120);

  try {
    const existingSnap = await getDoc(doc(db, 'users', uid));
    if (existingSnap.exists()) {
      const existingData = existingSnap.data() as UserProfile;
      if (campusHandle && campusHandle.trim() && campusHandle.trim() !== existingData.campusHandle) {
        await updateDoc(doc(db, 'users', uid), {
          displayName,
          campusHandle: resolvedHandle,
          updatedAt: serverTimestamp(),
        });
        const refreshed = await getDoc(doc(db, 'users', uid));
        return refreshed.data() as UserProfile;
      }
      return existingData;
    }

    const batch = writeBatch(db);
    batch.set(doc(db, 'users', uid), {
      uid,
      displayName,
      campusHandle: resolvedHandle,
      rulesAccepted: true,
      rulesAcceptedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (email.length >= 3) {
      batch.set(doc(db, 'users', uid, 'private', 'info'), {
        uid,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();

    const createdSnap = await getDoc(doc(db, 'users', uid));
    return createdSnap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${userPath} & ${privatePath}`);
  }
}

export async function updateCampusHandle(uid: string, displayName: string, campusHandle: string): Promise<void> {
  const path = `users/${uid}`;
  const cleanName = clampString(displayName, SCHEMA_LIMITS.DISPLAY_NAME_MAX);
  const cleanHandle = clampString(campusHandle, SCHEMA_LIMITS.CAMPUS_HANDLE_MAX);
  if (cleanName.length < SCHEMA_LIMITS.DISPLAY_NAME_MIN || cleanHandle.length < SCHEMA_LIMITS.CAMPUS_HANDLE_MIN) {
    throw new Error('Name and campus handle cannot be empty.');
  }
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: cleanName,
      campusHandle: cleanHandle,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface CreateListingInput {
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
}

export async function createListing(input: CreateListingInput): Promise<string> {
  const listingId = generateFirestoreId('lst');
  const path = `listings/${listingId}`;

  const title = clampString(input.title, SCHEMA_LIMITS.TITLE_MAX);
  const description = clampString(input.description, SCHEMA_LIMITS.DESCRIPTION_MAX);
  const exchangeFor = clampString(input.exchangeFor, SCHEMA_LIMITS.EXCHANGE_FOR_MAX);
  const meetupSpot = clampString(input.meetupSpot, SCHEMA_LIMITS.MEETUP_SPOT_MAX);
  const sellerName = clampString(input.sellerName, SCHEMA_LIMITS.DISPLAY_NAME_MAX);
  const slots = input.availableSlots
    .map((s) => clampString(s, SCHEMA_LIMITS.SLOT_LABEL_MAX))
    .filter((s) => s.length >= SCHEMA_LIMITS.SLOT_LABEL_MIN)
    .slice(0, SCHEMA_LIMITS.SLOTS_MAX);

  if (title.length < SCHEMA_LIMITS.TITLE_MIN) {
    throw new Error('Item title must be at least 3 characters.');
  }
  if (description.length < SCHEMA_LIMITS.DESCRIPTION_MIN) {
    throw new Error('Please provide real details about your item (at least 10 characters).');
  }
  if (exchangeFor.length < SCHEMA_LIMITS.EXCHANGE_FOR_MIN) {
    throw new Error('Specify what items you can exchange for (or "Price only").');
  }
  if (meetupSpot.length < SCHEMA_LIMITS.MEETUP_SPOT_MIN) {
    throw new Error('Please enter a campus meetup spot.');
  }
  if (slots.length < SCHEMA_LIMITS.SLOTS_MIN) {
    throw new Error('Add at least 1 booking slot for students to meet you.');
  }
  if (
    !SCHEMA_LIMITS.PHOTO_PATTERN.test(input.photoDataUrl) ||
    input.photoDataUrl.length > SCHEMA_LIMITS.PHOTO_MAX
  ) {
    throw new Error('Please upload a clear photo of your item.');
  }
  if (Number.isNaN(input.price) || input.price < SCHEMA_LIMITS.PRICE_MIN || input.price > SCHEMA_LIMITS.PRICE_MAX) {
    throw new Error('Price must be between 0 and 1,000,000.');
  }

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'listings', listingId), {
      sellerId: input.sellerId,
      sellerName,
      title,
      description,
      category: input.category,
      condition: input.condition,
      price: Number(input.price),
      currency: input.currency,
      exchangeFor,
      acceptsSwap: input.acceptsSwap,
      photoDataUrl: input.photoDataUrl,
      meetupSpot,
      availableSlots: slots,
      bookedSlots: [],
      activeBookingId: '',
      status: 'available',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return listingId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeListing(listingId: string): Promise<void> {
  const path = `listings/${listingId}`;
  try {
    await deleteDoc(doc(db, 'listings', listingId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface BookSlotInput {
  listing: Listing;
  buyerId: string;
  buyerName: string;
  dealType: BookingDealType;
  swapOfferItem: string;
  slot: string;
  note: string;
}

export async function bookListingSlot(input: BookSlotInput): Promise<string> {
  const { listing } = input;
  if (listing.sellerId === input.buyerId) {
    throw new Error('You cannot book a slot on your own listing.');
  }
  if (listing.status !== 'available') {
    throw new Error('This item already has a booked slot.');
  }
  if (!listing.availableSlots.includes(input.slot)) {
    throw new Error('Please choose one of the offered booking slots.');
  }
  if (input.dealType === 'swap' && !listing.acceptsSwap) {
    throw new Error('This listing only accepts the listed price.');
  }

  const swapOfferItem =
    input.dealType === 'swap'
      ? clampString(input.swapOfferItem, SCHEMA_LIMITS.SWAP_OFFER_MAX)
      : '';

  if (input.dealType === 'swap' && swapOfferItem.length < SCHEMA_LIMITS.SWAP_OFFER_MIN) {
    throw new Error('Please describe the item you want to exchange.');
  }

  const bookingId = generateFirestoreId('bkg');
  const buyerName = clampString(input.buyerName, SCHEMA_LIMITS.DISPLAY_NAME_MAX);
  const note = clampString(input.note, SCHEMA_LIMITS.NOTE_MAX);

  try {
    const batch = writeBatch(db);

    batch.set(doc(db, 'bookings', bookingId), {
      listingId: listing.id,
      listingTitle: clampString(listing.title, SCHEMA_LIMITS.TITLE_MAX),
      sellerId: listing.sellerId,
      sellerName: clampString(listing.sellerName, SCHEMA_LIMITS.DISPLAY_NAME_MAX),
      buyerId: input.buyerId,
      buyerName,
      dealType: input.dealType,
      agreedPrice: input.dealType === 'price' ? listing.price : 0,
      currency: listing.currency,
      swapOfferItem,
      slot: input.slot,
      meetupSpot: listing.meetupSpot,
      note,
      status: 'confirmed',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.update(doc(db, 'listings', listing.id), {
      status: 'booked',
      bookedSlots: [...listing.bookedSlots, input.slot],
      activeBookingId: bookingId,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return bookingId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `bookings/${bookingId}`);
  }
}

export async function completeBookingHandover(booking: Booking): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'bookings', booking.id), {
      status: 'completed',
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'listings', booking.listingId), {
      status: 'completed',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${booking.id}`);
  }
}

export const BOOKING_CANCEL_WINDOW_MS = 30 * 60 * 1000;

export function getRemainingBookingCancelMs(booking: Booking, nowMs = Date.now()): number {
  const createdMs = booking.createdAt?.toMillis?.();
  if (!createdMs) {
    return BOOKING_CANCEL_WINDOW_MS;
  }
  return Math.max(0, createdMs + BOOKING_CANCEL_WINDOW_MS - nowMs);
}

export async function cancelBookingAndReopenListing(
  booking: Booking,
  isBuyerAction = true
): Promise<void> {
  if (isBuyerAction && getRemainingBookingCancelMs(booking) <= 0) {
    throw new Error('The 30-minute window to cancel this booking has expired.');
  }
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'bookings', booking.id), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'listings', booking.listingId), {
      status: 'available',
      bookedSlots: [],
      activeBookingId: '',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${booking.id}`);
  }
}

export async function cancelOfferAnytime(listing: Listing): Promise<void> {
  if (listing.status === 'completed' || listing.status === 'cancelled') {
    throw new Error('This offer is already closed.');
  }

  try {
    if (listing.status === 'booked' && listing.activeBookingId) {
      const batch = writeBatch(db);
      batch.update(doc(db, 'listings', listing.id), {
        status: 'cancelled',
        bookedSlots: [],
        activeBookingId: '',
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'bookings', listing.activeBookingId), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      return;
    }

    await updateDoc(doc(db, 'listings', listing.id), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `listings/${listing.id}`);
  }
}

export function subscribeMarketplaceListings(
  onData: (listings: Listing[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'listings';
  const q = query(
    collection(db, 'listings'),
    where('status', 'in', ['available', 'booked'])
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Listing[] = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Listing, 'id'>),
        }))
        .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeMyListings(
  uid: string,
  onData: (listings: Listing[]) => void
): Unsubscribe {
  const path = 'listings';
  const q = query(
    collection(db, 'listings'),
    where('sellerId', '==', uid)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Listing[] = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Listing, 'id'>),
        }))
        .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeBuyerBookings(
  uid: string,
  onData: (bookings: Booking[]) => void
): Unsubscribe {
  const path = 'bookings';
  const q = query(
    collection(db, 'bookings'),
    where('buyerId', '==', uid)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Booking[] = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Booking, 'id'>),
        }))
        .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeSellerBookings(
  uid: string,
  onData: (bookings: Booking[]) => void
): Unsubscribe {
  const path = 'bookings';
  const q = query(
    collection(db, 'bookings'),
    where('sellerId', '==', uid)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Booking[] = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Booking, 'id'>),
        }))
        .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}
