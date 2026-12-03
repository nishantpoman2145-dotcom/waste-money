import { useState } from 'react';
import { Ban, CalendarClock, CheckCircle2, ImageOff, MapPin, Repeat, X } from 'lucide-react';
import { bookListingSlot, cancelOfferAnytime } from '../services/firestoreService';
import { SCHEMA_LIMITS, type BookingDealType, type Listing } from '../types/marketplace';
import { formatPrice } from '../utils/formatters';

interface BookingSlotModalProps {
  listing: Listing;
  currentUserId: string;
  currentUserName: string;
  onClose: () => void;
  onBooked: () => void;
}

export function BookingSlotModal({
  listing,
  currentUserId,
  currentUserName,
  onClose,
  onBooked,
}: BookingSlotModalProps) {
  const isOwnListing = listing.sellerId === currentUserId;
  const isAlreadyBooked = listing.status !== 'available';

  const firstOpenSlot =
    listing.availableSlots.find((s) => !listing.bookedSlots.includes(s)) ?? '';

  const [selectedSlot, setSelectedSlot] = useState<string>(firstOpenSlot);
  const [dealType, setDealType] = useState<BookingDealType>('price');
  const [swapOfferItem, setSwapOfferItem] = useState('');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isOwnListing || isAlreadyBooked) return;
    setError(null);

    if (!selectedSlot) {
      setError('Please choose an available booking slot.');
      return;
    }

    if (dealType === 'swap' && swapOfferItem.trim().length < SCHEMA_LIMITS.SWAP_OFFER_MIN) {
      setError('Please describe which item you are bringing to exchange.');
      return;
    }

    setIsSubmitting(true);
    try {
      await bookListingSlot({
        listing,
        buyerId: currentUserId,
        buyerName: currentUserName,
        dealType,
        swapOfferItem,
        slot: selectedSlot,
        note,
      });
      onBooked();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to book this slot.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelOffer = async () => {
    if (!isOwnListing) return;
    setError(null);
    setIsSubmitting(true);
    try {
      await cancelOfferAnytime(listing);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel offer.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4 md:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full overflow-hidden shadow-xl my-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>{listing.category}</span>
            <span aria-hidden="true">·</span>
            <span>{listing.condition}</span>
            <span aria-hidden="true">·</span>
            <span>Offered by {isOwnListing ? 'You' : listing.sellerName}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 items-stretch">
          {/* Left: Item photo & real details */}
          <div className="bg-slate-50 p-6 flex flex-col gap-5 border-b lg:border-b-0 lg:border-r border-slate-100">
            <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-slate-200 border border-slate-200">
              {!imgFailed && listing.photoDataUrl ? (
                <img
                  src={listing.photoDataUrl}
                  alt={listing.title}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-slate-500">
                  <ImageOff className="w-8 h-8 mb-2" />
                  <span className="text-xs">{listing.title}</span>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">Real Item Details</h3>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {listing.description}
              </p>
              <div className="flex items-center gap-2 text-xs text-slate-600 pt-1">
                <MapPin className="w-4 h-4 text-sky-700 shrink-0" />
                <span>Meetup spot: <strong className="text-slate-900">{listing.meetupSpot}</strong></span>
              </div>
            </div>
          </div>

          {/* Right: Price, Swap Option & Book Slots */}
          <form onSubmit={handleBook} className="p-6 flex flex-col justify-between gap-5">
            <div className="space-y-5">
              <div>
                <h2 id="booking-modal-title" className="font-display text-2xl font-bold text-slate-950 mb-2">
                  {listing.title}
                </h2>
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="text-2xl font-bold font-mono tabular-nums text-slate-950">
                    {formatPrice(listing.price, listing.currency)}
                  </span>
                  {listing.acceptsSwap && (
                    <span className="text-xs font-medium text-sky-900 bg-sky-50 border border-sky-200 rounded-lg px-2.5 py-1 inline-flex items-center gap-1.5">
                      <Repeat className="w-3.5 h-3.5 text-sky-700" />
                      Swap open for: {listing.exchangeFor}
                    </span>
                  )}
                </div>
              </div>

              {/* Booking Slots Picker */}
              <div>
                <label className="text-sm font-semibold text-slate-900 flex items-center gap-1.5 mb-2">
                  <CalendarClock className="w-4 h-4 text-sky-700" />
                  <span>Select a Booking Slot</span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {listing.availableSlots.map((slot) => {
                    const slotTaken = listing.bookedSlots.includes(slot);
                    const isSelected = selectedSlot === slot && !slotTaken;
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={slotTaken || isAlreadyBooked || isOwnListing}
                        onClick={() => setSelectedSlot(slot)}
                        className={`px-3 py-2.5 rounded-xl border text-left text-xs font-medium transition-colors cursor-pointer disabled:cursor-not-allowed ${
                          slotTaken
                            ? 'bg-slate-100 border-slate-200 text-slate-400 line-through'
                            : isSelected
                            ? 'bg-sky-700 border-sky-700 text-white'
                            : 'bg-white border-slate-200 text-slate-800 hover:border-sky-500'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate">{slot}</span>
                          {slotTaken && <span className="text-[11px] no-underline shrink-0">Booked</span>}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Price vs Swap Choice */}
              {!isOwnListing && !isAlreadyBooked && (
                <>
                  <div>
                    <span className="block text-sm font-semibold text-slate-900 mb-2">
                      How do you want to get this item?
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setDealType('price')}
                        className={`px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                          dealType === 'price'
                            ? 'bg-slate-950 text-white border-slate-950'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        Get with Price ({formatPrice(listing.price, listing.currency)})
                      </button>
                      <button
                        type="button"
                        disabled={!listing.acceptsSwap}
                        onClick={() => setDealType('swap')}
                        className={`px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                          dealType === 'swap'
                            ? 'bg-sky-700 text-white border-sky-700'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-sky-500'
                        }`}
                      >
                        Propose Exchange
                      </button>
                    </div>
                  </div>

                  {dealType === 'swap' && (
                    <div>
                      <label htmlFor="swap-offer-input" className="block text-xs font-semibold text-slate-900 mb-1.5">
                        What item will you exchange for this?
                      </label>
                      <input
                        id="swap-offer-input"
                        type="text"
                        required
                        minLength={SCHEMA_LIMITS.SWAP_OFFER_MIN}
                        maxLength={SCHEMA_LIMITS.SWAP_OFFER_MAX}
                        value={swapOfferItem}
                        onChange={(e) => setSwapOfferItem(e.target.value)}
                        placeholder={`e.g., ${listing.exchangeFor}`}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-sky-600"
                      />
                    </div>
                  )}

                  <div>
                    <label htmlFor="booking-note" className="block text-xs font-semibold text-slate-900 mb-1.5">
                      Optional Note for Seller
                    </label>
                    <input
                      id="booking-note"
                      type="text"
                      maxLength={SCHEMA_LIMITS.NOTE_MAX}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="e.g., I'll wait near the main gate steps at the booked slot."
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-sky-600"
                    />
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    You can cancel a confirmed booking within 30 minutes. Sellers may cancel an offer at any time.
                  </p>
                </>
              )}

              {error && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                  {error}
                </p>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Close
              </button>

              {!isOwnListing && !isAlreadyBooked && (
                <button
                  type="submit"
                  disabled={isSubmitting || !selectedSlot}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-700 text-white text-sm font-semibold hover:bg-sky-800 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isSubmitting ? 'Booking Slot...' : 'Confirm Book Slot'}</span>
                </button>
              )}

              {isAlreadyBooked && !isOwnListing && (
                <span className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-3.5 py-2 rounded-xl">
                  Slot currently reserved
                </span>
              )}

              {isOwnListing && (listing.status === 'available' || listing.status === 'booked') && (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void handleCancelOffer()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>{isSubmitting ? 'Cancelling...' : 'Cancel Offer Anytime'}</span>
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
