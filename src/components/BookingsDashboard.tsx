import { useEffect, useState } from 'react';
import { Ban, CalendarClock, CheckCircle2, Clock, MapPin, Repeat, Trash2, XCircle } from 'lucide-react';
import {
  cancelBookingAndReopenListing,
  cancelOfferAnytime,
  completeBookingHandover,
  getRemainingBookingCancelMs,
  removeListing,
} from '../services/firestoreService';
import type { Booking, Listing } from '../types/marketplace';
import { formatPrice } from '../utils/formatters';

interface BookingsDashboardProps {
  buyerBookings: Booking[];
  sellerBookings: Booking[];
  myListings: Listing[];
  onGoOffer: () => void;
}

function formatRemainingWindow(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}m ${seconds.toString().padStart(2, '0')}s left to cancel`;
}

export function BookingsDashboard({
  buyerBookings,
  sellerBookings,
  myListings,
  onGoOffer,
}: BookingsDashboardProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 5000);
    return () => window.clearInterval(timer);
  }, []);

  const handleComplete = async (booking: Booking) => {
    setActionError(null);
    setBusyId(booking.id);
    try {
      await completeBookingHandover(booking);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to complete handover.');
    } finally {
      setBusyId(null);
    }
  };

  const handleBuyerCancelBooking = async (booking: Booking) => {
    setActionError(null);
    setBusyId(booking.id);
    try {
      await cancelBookingAndReopenListing(booking, true);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to cancel booking.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSellerReopenSlot = async (booking: Booking) => {
    setActionError(null);
    setBusyId(booking.id);
    try {
      await cancelBookingAndReopenListing(booking, false);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to reopen slot.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelOffer = async (listing: Listing) => {
    setActionError(null);
    setBusyId(listing.id);
    try {
      await cancelOfferAnytime(listing);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to cancel offer.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteListing = async (listingId: string) => {
    setActionError(null);
    setBusyId(listingId);
    try {
      await removeListing(listingId);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to remove listing.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-12">
      {actionError && (
        <div className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3">
          {actionError}
        </div>
      )}

      {/* Section 1: Slots I Booked (30-minute buyer cancel window) */}
      <section>
        <div className="mb-5">
          <h2 className="font-display text-2xl font-bold text-slate-950 tracking-tight">
            Slots I Booked
          </h2>
          <p className="text-sm text-slate-600">
            Items you reserved from other students. Bookings can be cancelled within 30 minutes of booking.
          </p>
        </div>

        {buyerBookings.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
            <p className="text-sm text-slate-600">
              You have not booked any slots yet. Browse items to reserve a meetup slot.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {buyerBookings.map((booking) => {
              const remainingMs = getRemainingBookingCancelMs(booking, nowMs);
              const canBuyerCancel = booking.status === 'confirmed' && remainingMs > 0;

              return (
                <div
                  key={booking.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-display text-base font-semibold text-slate-950">
                        {booking.listingTitle}
                      </h3>
                      <span
                        className={`text-xs font-semibold capitalize shrink-0 ${
                          booking.status === 'confirmed'
                            ? 'text-sky-700'
                            : booking.status === 'completed'
                            ? 'text-emerald-700'
                            : 'text-slate-500'
                        }`}
                      >
                        {booking.status}
                      </span>
                    </div>

                    <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="inline-flex items-center gap-1">
                        <CalendarClock className="w-3.5 h-3.5 text-sky-700" />
                        {booking.slot}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-sky-700" />
                        {booking.meetupSpot}
                      </span>
                    </div>

                    <div className="text-sm text-slate-800 pt-1">
                      {booking.dealType === 'price' ? (
                        <span>
                          Price deal:{' '}
                          <strong className="font-mono tabular-nums">
                            {formatPrice(booking.agreedPrice, booking.currency)}
                          </strong>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5">
                          <Repeat className="w-3.5 h-3.5 text-sky-700" />
                          Swap offer: <strong>{booking.swapOfferItem}</strong>
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-500">
                      Seller: {booking.sellerName}
                      {booking.note ? ` · Note: "${booking.note}"` : ''}
                    </p>
                  </div>

                  {booking.status === 'confirmed' && (
                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-mono tabular-nums text-slate-600">
                        <Clock className="w-3.5 h-3.5 text-sky-700" />
                        {canBuyerCancel
                          ? formatRemainingWindow(remainingMs)
                          : '30-min cancel window ended'}
                      </span>

                      {canBuyerCancel ? (
                        <button
                          type="button"
                          disabled={busyId === booking.id}
                          onClick={() => void handleBuyerCancelBooking(booking)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Cancel Booking
                        </button>
                      ) : (
                        <span className="text-xs font-medium text-slate-400 whitespace-nowrap shrink-0">
                          Locked after 30m
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 2: Incoming Bookings & My Offered Items (Cancel offer anytime) */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-950 tracking-tight">
              My Offered Items &amp; Incoming Bookings
            </h2>
            <p className="text-sm text-slate-600">
              You can cancel your offered item at any time, reopen a booked slot, or mark a handover complete.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoOffer}
            className="px-4 py-2 rounded-xl bg-sky-700 text-white text-xs font-semibold hover:bg-sky-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            + Offer New Item
          </button>
        </div>

        {sellerBookings.length > 0 && (
          <div className="space-y-3 mb-8">
            <h3 className="text-sm font-semibold text-slate-800">Booked Slots on Your Items</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {sellerBookings.map((booking) => {
                const parentListing = myListings.find((l) => l.id === booking.listingId);
                return (
                  <div
                    key={booking.id}
                    className="bg-white rounded-2xl border border-sky-200 p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <h4 className="font-display text-base font-semibold text-slate-950">
                          {booking.listingTitle}
                        </h4>
                        <span
                          className={`text-xs font-semibold capitalize shrink-0 ${
                            booking.status === 'confirmed'
                              ? 'text-sky-700'
                              : booking.status === 'completed'
                              ? 'text-emerald-700'
                              : 'text-slate-500'
                          }`}
                        >
                          {booking.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        Booked by <strong>{booking.buyerName}</strong> · Slot: <strong>{booking.slot}</strong>
                      </p>
                      <p className="text-sm text-slate-800">
                        {booking.dealType === 'price'
                          ? `Paying ${formatPrice(booking.agreedPrice, booking.currency)}`
                          : `Offering swap: ${booking.swapOfferItem}`}
                      </p>
                      {booking.note && (
                        <p className="text-xs text-slate-500">Buyer note: &ldquo;{booking.note}&rdquo;</p>
                      )}
                    </div>

                    {booking.status === 'confirmed' && (
                      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={busyId === booking.id}
                          onClick={() => void handleSellerReopenSlot(booking)}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                        >
                          Reopen Slot
                        </button>
                        {parentListing && (
                          <button
                            type="button"
                            disabled={busyId === parentListing.id}
                            onClick={() => void handleCancelOffer(parentListing)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            Cancel Offer
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busyId === booking.id}
                          onClick={() => void handleComplete(booking)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Mark Completed
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {myListings.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
            <p className="text-sm text-slate-600">
              You have not offered any items yet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {myListings.map((item) => {
              const canCancelOffer = item.status === 'available' || item.status === 'booked';
              const canDelete = item.status === 'available' || item.status === 'cancelled';

              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col justify-between"
                >
                  <div className="aspect-[4/3] w-full bg-slate-100">
                    <img
                      src={item.photoDataUrl}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span>{item.category}</span>
                        <span
                          className={`capitalize font-semibold ${
                            item.status === 'cancelled'
                              ? 'text-slate-500'
                              : item.status === 'completed'
                              ? 'text-emerald-700'
                              : item.status === 'booked'
                              ? 'text-sky-700'
                              : 'text-slate-800'
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>
                      <h4 className="font-display text-sm font-semibold text-slate-950 truncate">
                        {item.title}
                      </h4>
                      <p className="text-sm font-mono font-bold tabular-nums text-slate-900">
                        {formatPrice(item.price, item.currency)}
                      </p>
                      <p className="text-xs text-slate-600 line-clamp-1">
                        {item.acceptsSwap ? `Swap: ${item.exchangeFor}` : 'Price only'}
                      </p>
                    </div>

                    {(canCancelOffer || canDelete) && (
                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                        {canCancelOffer ? (
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => void handleCancelOffer(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            Cancel Offer
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">Offer cancelled</span>
                        )}

                        {canDelete && (
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => void handleDeleteListing(item.id)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-rose-700 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Remove
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
