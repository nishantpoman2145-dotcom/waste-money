import { useState } from 'react';
import { CalendarClock, ImageOff, Repeat } from 'lucide-react';
import type { Listing } from '../types/marketplace';
import { formatPrice } from '../utils/formatters';

interface ListingCardProps {
  listing: Listing;
  currentUserId: string;
  onSelect: (listing: Listing) => void;
}

export function ListingCard({ listing, currentUserId, onSelect }: ListingCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const isOwnListing = listing.sellerId === currentUserId;
  const isBooked = listing.status === 'booked';
  const openSlotsCount = Math.max(0, listing.availableSlots.length - listing.bookedSlots.length);

  return (
    <article
      onClick={() => onSelect(listing)}
      className="group bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col hover:-translate-y-0.5 hover:shadow-md transition-all duration-150 cursor-pointer"
    >
      <div className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden">
        {!imgFailed && listing.photoDataUrl ? (
          <img
            src={listing.photoDataUrl}
            alt={listing.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-sky-50 to-slate-100 text-slate-500 p-4 text-center">
            <ImageOff className="w-7 h-7 mb-2 text-slate-400" />
            <span className="text-xs font-medium text-slate-600 line-clamp-1">{listing.title}</span>
          </div>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1.5 truncate">
            <span>{listing.category}</span>
            <span aria-hidden="true">·</span>
            <span>{listing.condition}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{listing.meetupSpot}</span>
          </div>

          <h3 className="font-display text-base font-semibold text-slate-950 leading-snug line-clamp-1 mb-2">
            {listing.title}
          </h3>

          <div className="flex items-baseline justify-between gap-3 mb-2.5">
            <span className="text-lg font-bold font-mono tabular-nums text-slate-950">
              {formatPrice(listing.price, listing.currency)}
            </span>
            <span className="text-xs font-medium text-slate-500 truncate">
              by {isOwnListing ? 'You' : listing.sellerName}
            </span>
          </div>

          {listing.acceptsSwap ? (
            <p className="text-xs text-sky-900 bg-sky-50 border border-sky-100 rounded-lg px-3 py-2 flex items-start gap-2 line-clamp-2">
              <Repeat className="w-3.5 h-3.5 text-sky-700 shrink-0 mt-0.5" />
              <span>
                <strong className="font-semibold">Can change for:</strong> {listing.exchangeFor}
              </span>
            </p>
          ) : (
            <p className="text-xs text-slate-500 py-1">
              Price purchase only
            </p>
          )}
        </div>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 truncate">
            <CalendarClock className="w-3.5 h-3.5 text-sky-700 shrink-0" />
            {isBooked
              ? 'Slot reserved'
              : `${openSlotsCount} book ${openSlotsCount === 1 ? 'slot' : 'slots'} open`}
          </span>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(listing);
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isBooked
                ? 'bg-slate-100 text-slate-600'
                : isOwnListing
                ? 'bg-slate-900 text-white hover:bg-slate-800'
                : 'bg-sky-700 text-white hover:bg-sky-800'
            }`}
          >
            {isBooked ? 'View Status' : isOwnListing ? 'View Listing' : 'Book Slot'}
          </button>
        </div>
      </div>
    </article>
  );
}
