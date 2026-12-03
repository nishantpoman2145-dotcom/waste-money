import { useRef, useState } from 'react';
import { Camera, Check, ImagePlus, Plus, Trash2, Upload } from 'lucide-react';
import { createListing } from '../services/firestoreService';
import {
  ITEM_CONDITIONS,
  LISTING_CATEGORIES,
  SCHEMA_LIMITS,
  type CurrencyCode,
  type ItemCondition,
  type ListingCategory,
} from '../types/marketplace';
import { compressImageToDataUrl } from '../utils/imageProcessor';

interface OfferItemFormProps {
  sellerId: string;
  sellerName: string;
  onSuccess: () => void;
  onCancel: () => void;
}

const PRESET_SLOTS = [
  'Today 4:00 PM – 5:00 PM',
  'Tomorrow 10:00 AM – 11:00 AM',
  'Tomorrow 2:00 PM – 3:00 PM',
  'Tomorrow 5:00 PM – 6:00 PM',
  'Sat 11:00 AM – 12:00 PM',
];

export function OfferItemForm({
  sellerId,
  sellerName,
  onSuccess,
  onCancel,
}: OfferItemFormProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [isCompressing, setIsCompressing] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ListingCategory>('Books & Notes');
  const [condition, setCondition] = useState<ItemCondition>('Good');
  const [price, setPrice] = useState('350');
  const [currency, setCurrency] = useState<CurrencyCode>('INR');
  const [acceptsSwap, setAcceptsSwap] = useState(true);
  const [exchangeFor, setExchangeFor] = useState('');
  const [description, setDescription] = useState('');
  const [meetupSpot, setMeetupSpot] = useState('Main Campus Library Gate');

  const [selectedSlots, setSelectedSlots] = useState<string[]>([
    'Tomorrow 10:00 AM – 11:00 AM',
    'Tomorrow 5:00 PM – 6:00 PM',
  ]);
  const [customSlot, setCustomSlot] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setIsCompressing(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setPhotoDataUrl(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process photo.');
    } finally {
      setIsCompressing(false);
    }
  };

  const toggleSlot = (slot: string) => {
    setError(null);
    if (selectedSlots.includes(slot)) {
      setSelectedSlots((prev) => prev.filter((s) => s !== slot));
    } else {
      if (selectedSlots.length >= SCHEMA_LIMITS.SLOTS_MAX) {
        setError(`You can offer up to ${SCHEMA_LIMITS.SLOTS_MAX} booking slots per listing.`);
        return;
      }
      setSelectedSlots((prev) => [...prev, slot]);
    }
  };

  const handleAddCustomSlot = () => {
    const cleaned = customSlot.trim().slice(0, SCHEMA_LIMITS.SLOT_LABEL_MAX);
    if (cleaned.length < SCHEMA_LIMITS.SLOT_LABEL_MIN) return;
    if (selectedSlots.includes(cleaned)) {
      setCustomSlot('');
      return;
    }
    if (selectedSlots.length >= SCHEMA_LIMITS.SLOTS_MAX) {
      setError(`Maximum ${SCHEMA_LIMITS.SLOTS_MAX} booking slots allowed.`);
      return;
    }
    setSelectedSlots((prev) => [...prev, cleaned]);
    setCustomSlot('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!photoDataUrl) {
      setError('Rule 1: Please upload a clear photo of your item in the upload box above.');
      return;
    }

    const numericPrice = Number(price);
    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      setError('Please enter a valid price.');
      return;
    }

    const resolvedExchange = acceptsSwap
      ? exchangeFor.trim()
      : 'Price only (no swap)';

    if (acceptsSwap && resolvedExchange.length < SCHEMA_LIMITS.EXCHANGE_FOR_MIN) {
      setError('Please enter which things you can exchange this item for.');
      return;
    }

    setIsSubmitting(true);
    try {
      await createListing({
        sellerId,
        sellerName,
        title,
        description,
        category,
        condition,
        price: numericPrice,
        currency,
        exchangeFor: resolvedExchange,
        acceptsSwap,
        photoDataUrl,
        meetupSpot,
        availableSlots: selectedSlots,
      });
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish listing.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="font-display text-2xl md:text-3xl font-bold text-slate-950 tracking-tight mb-2">
          Offer an item on CampusSwap
        </h1>
        <p className="text-sm text-slate-600">
          Upload one clear photo of your item, choose your price and what you can change it for, and set open booking slots.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8 bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm">
        {/* 1-Column Photo Upload Box — displays uploaded photo inside the exact same box */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-semibold text-slate-900">
              Item Photo (1-Column Upload)
            </label>
            <span className="text-xs text-slate-500">
              Rule 1 · Clear photo of actual item
            </span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              void handleFileChange(e.target.files?.[0]);
              e.target.value = '';
            }}
          />

          <div
            role="button"
            tabIndex={0}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              void handleFileChange(e.dataTransfer.files?.[0]);
            }}
            className={`relative w-full aspect-[4/3] rounded-xl overflow-hidden transition-colors cursor-pointer flex items-center justify-center ${
              photoDataUrl
                ? 'border border-slate-200 bg-slate-100'
                : 'border-2 border-dashed border-sky-300 bg-sky-50/70 hover:bg-sky-50 hover:border-sky-500'
            }`}
          >
            {photoDataUrl ? (
              <>
                <img
                  src={photoDataUrl}
                  alt="Uploaded item preview"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-slate-950/80 via-slate-950/40 to-transparent flex items-center justify-between gap-4">
                  <span className="text-xs font-medium text-white flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-sky-300" />
                    Photo uploaded and ready
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        fileInputRef.current?.click();
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/95 text-slate-900 text-xs font-semibold hover:bg-white transition-colors cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Change Photo
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPhotoDataUrl('');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900/80 text-white text-xs font-medium hover:bg-slate-900 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center px-6 py-10">
                <div className="w-12 h-12 rounded-xl bg-sky-100 text-sky-800 flex items-center justify-center mx-auto mb-3">
                  {isCompressing ? <Camera className="w-6 h-6 animate-pulse" /> : <ImagePlus className="w-6 h-6" />}
                </div>
                <p className="text-sm font-semibold text-slate-900 mb-1">
                  {isCompressing ? 'Processing your photo...' : 'Click or drag & drop to upload item photo'}
                </p>
                <p className="text-xs text-slate-500">
                  Your uploaded photo will appear right inside this box · JPEG, PNG, or WebP
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Item Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="md:col-span-2">
            <label htmlFor="item-title" className="block text-sm font-semibold text-slate-900 mb-1.5">
              Item Name
            </label>
            <input
              id="item-title"
              type="text"
              required
              minLength={SCHEMA_LIMITS.TITLE_MIN}
              maxLength={SCHEMA_LIMITS.TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Casio FX-991ES Plus Scientific Calculator"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-600/15"
            />
          </div>

          <div>
            <label htmlFor="item-category" className="block text-sm font-semibold text-slate-900 mb-1.5">
              Category
            </label>
            <select
              id="item-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as ListingCategory)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:border-sky-600"
            >
              {LISTING_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="item-condition" className="block text-sm font-semibold text-slate-900 mb-1.5">
              Condition
            </label>
            <select
              id="item-condition"
              value={condition}
              onChange={(e) => setCondition(e.target.value as ItemCondition)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:border-sky-600"
            >
              {ITEM_CONDITIONS.map((cond) => (
                <option key={cond} value={cond}>
                  {cond}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="item-price" className="block text-sm font-semibold text-slate-900 mb-1.5">
              Your Chosen Price
            </label>
            <div className="flex gap-2">
              <select
                aria-label="Currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-mono text-slate-900 bg-white focus:outline-none focus:border-sky-600"
              >
                <option value="INR">INR ₹</option>
                <option value="USD">USD $</option>
              </select>
              <input
                id="item-price"
                type="number"
                required
                min={SCHEMA_LIMITS.PRICE_MIN}
                max={SCHEMA_LIMITS.PRICE_MAX}
                step="1"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-600/15"
              />
            </div>
          </div>

          <div>
            <label htmlFor="meetup-spot" className="block text-sm font-semibold text-slate-900 mb-1.5">
              Campus Meetup Spot
            </label>
            <input
              id="meetup-spot"
              type="text"
              required
              minLength={SCHEMA_LIMITS.MEETUP_SPOT_MIN}
              maxLength={SCHEMA_LIMITS.MEETUP_SPOT_MAX}
              value={meetupSpot}
              onChange={(e) => setMeetupSpot(e.target.value)}
              placeholder="e.g., Central Library Entrance"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-600/15"
            />
          </div>
        </div>

        {/* Exchange / Swap Preference */}
        <div className="pt-2 border-t border-slate-100 space-y-4">
          <label className="flex items-center gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={acceptsSwap}
              onChange={(e) => setAcceptsSwap(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-sky-700 focus:ring-sky-600 cursor-pointer"
            />
            <span className="text-sm font-semibold text-slate-900">
              I am also open to changing this item for another item
            </span>
          </label>

          {acceptsSwap && (
            <div>
              <label htmlFor="exchange-for" className="block text-sm font-semibold text-slate-900 mb-1.5">
                Which things can you change it for?
              </label>
              <input
                id="exchange-for"
                type="text"
                required={acceptsSwap}
                minLength={SCHEMA_LIMITS.EXCHANGE_FOR_MIN}
                maxLength={SCHEMA_LIMITS.EXCHANGE_FOR_MAX}
                value={exchangeFor}
                onChange={(e) => setExchangeFor(e.target.value)}
                placeholder="e.g., Engineering Drawing Kit, Desk Lamp, or Data Structures Textbook"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-600/15"
              />
            </div>
          )}
        </div>

        {/* Real Info Description */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="item-description" className="text-sm font-semibold text-slate-900">
              Real Item Details
            </label>
            <span className="text-xs text-slate-500">
              Rule 3 · Honest specs, age &amp; condition
            </span>
          </div>
          <textarea
            id="item-description"
            required
            rows={3}
            minLength={SCHEMA_LIMITS.DESCRIPTION_MIN}
            maxLength={SCHEMA_LIMITS.DESCRIPTION_MAX}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the actual condition, usage history, included accessories, or minor wear."
            className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-600/15"
          />
        </div>

        {/* Booking Slots Selection */}
        <div className="pt-2 border-t border-slate-100 space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-sm font-semibold text-slate-900">
              Offer Booking Slots for Other Students
            </label>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {selectedSlots.length}/{SCHEMA_LIMITS.SLOTS_MAX} slots
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {PRESET_SLOTS.map((slot) => {
              const active = selectedSlots.includes(slot);
              return (
                <button
                  key={slot}
                  type="button"
                  onClick={() => toggleSlot(slot)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-sky-700 text-white border-sky-700'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-sky-400'
                  }`}
                >
                  {slot}
                </button>
              );
            })}
            {selectedSlots
              .filter((s) => !PRESET_SLOTS.includes(s))
              .map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => toggleSlot(slot)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-sky-700 text-white border border-sky-700 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {slot} ×
                </button>
              ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={customSlot}
              maxLength={SCHEMA_LIMITS.SLOT_LABEL_MAX}
              onChange={(e) => setCustomSlot(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCustomSlot();
                }
              }}
              placeholder="Add custom slot (e.g., Mon 1:15 PM – 1:45 PM)"
              className="flex-1 px-4 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-sky-600"
            />
            <button
              type="button"
              onClick={handleAddCustomSlot}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Add Slot
            </button>
          </div>
        </div>

        {error && (
          <p className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3">
            {error}
          </p>
        )}

        <div className="pt-2 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || isCompressing}
            className="px-6 py-2.5 rounded-xl bg-sky-700 text-white text-sm font-semibold hover:bg-sky-800 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {isSubmitting ? 'Publishing...' : 'Publish Item'}
          </button>
        </div>
      </form>
    </section>
  );
}
