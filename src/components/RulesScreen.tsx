import { useState } from 'react';
import { ArrowLeft, ArrowRight, Camera, CheckCircle2, FileCheck2, Scale } from 'lucide-react';
import { SCHEMA_LIMITS } from '../types/marketplace';

interface RulesScreenProps {
  isSignedIn: boolean;
  userDisplayName?: string | null;
  initialCampusHandle?: string;
  isSubmitting: boolean;
  errorMessage: string | null;
  onBack: () => void;
  onAcceptAndContinue: (campusHandle: string) => Promise<void>;
  readOnly?: boolean;
}

export function RulesScreen({
  isSignedIn,
  userDisplayName,
  initialCampusHandle = '',
  isSubmitting,
  errorMessage,
  onBack,
  onAcceptAndContinue,
  readOnly = false,
}: RulesScreenProps) {
  const [agreed, setAgreed] = useState(readOnly);
  const [campusHandle, setCampusHandle] = useState(initialCampusHandle || 'Engineering / Campus Student');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly) {
      onBack();
      return;
    }
    if (!agreed || isSubmitting) return;
    await onAcceptAndContinue(campusHandle.trim() || 'Campus Student');
  };

  return (
    <main className="min-h-screen w-full bg-[#EAF5FE] text-slate-900 flex flex-col">
      <header className="max-w-5xl w-full mx-auto px-6 md:px-10 pt-8 pb-6 flex items-center justify-between gap-6 border-b border-sky-200/80">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 hover:text-slate-950 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{readOnly ? 'Back to Marketplace' : 'Back'}</span>
        </button>
        <span className="font-display text-lg font-bold text-slate-950 whitespace-nowrap shrink-0">
          CampusSwap Rules
        </span>
      </header>

      <section className="max-w-3xl w-full mx-auto px-6 md:px-10 py-12 flex-1">
        <div className="mb-8">
          <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-slate-950 text-balance mb-3">
            Before you begin, read and follow these 3 rules
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            Every student offering or booking an item on CampusSwap must follow these rules to keep campus trades safe and honest.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-white rounded-2xl border border-sky-200 divide-y divide-slate-100 shadow-sm">
            <div className="p-6 md:p-7 flex items-start gap-5">
              <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-900 flex items-center justify-center shrink-0 mt-0.5">
                <Camera className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-950 mb-1">
                  1. Upload clearly the photo of the thing you want to change
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Take a clear, well-lit photo showing the actual item you are offering to sell or exchange. Do not upload blurry, stock, or unrelated pictures.
                </p>
              </div>
            </div>

            <div className="p-6 md:p-7 flex items-start gap-5">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0 mt-0.5">
                <Scale className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-950 mb-1">
                  2. Do not do fake activities here — you can face legal action after that
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Fake listings, scam pricing, no-show slot abuse, or misleading exchanges are strictly forbidden. Any fraudulent activity is logged and can lead to campus disciplinary and legal action.
                </p>
              </div>
            </div>

            <div className="p-6 md:p-7 flex items-start gap-5">
              <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-900 flex items-center justify-center shrink-0 mt-0.5">
                <FileCheck2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-950 mb-1">
                  3. Give real info about your thing
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Provide honest, accurate details about the item condition, your exact chosen price, what items you accept in exchange, and real meetup slots.
                </p>
              </div>
            </div>
          </div>

          {!readOnly && (
            <div className="bg-white rounded-2xl border border-sky-200 p-6 space-y-5 shadow-sm">
              <div>
                <label
                  htmlFor="campus-handle"
                  className="block text-sm font-semibold text-slate-900 mb-1.5"
                >
                  Department or Campus Year
                </label>
                <input
                  id="campus-handle"
                  type="text"
                  required
                  maxLength={SCHEMA_LIMITS.CAMPUS_HANDLE_MAX}
                  value={campusHandle}
                  onChange={(e) => setCampusHandle(e.target.value)}
                  placeholder="e.g., B.Tech CSE · 3rd Year"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-sky-600 focus:ring-2 focus:ring-sky-600/15"
                />
              </div>

              <label className="flex items-start gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded border-slate-300 text-sky-700 focus:ring-sky-600 cursor-pointer"
                />
                <span className="text-sm text-slate-700 leading-relaxed">
                  I agree to upload clear real photos, provide truthful item info, and avoid any fake activity knowing legal action applies.
                </span>
              </label>

              {errorMessage && (
                <p className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3">
                  {errorMessage}
                </p>
              )}

              <div className="pt-1 flex flex-wrap items-center justify-between gap-4">
                <span className="text-xs text-slate-500">
                  {isSignedIn && userDisplayName
                    ? `Verified account: ${userDisplayName}`
                    : 'Next step: verify with your Google student account'}
                </span>

                <button
                  type="submit"
                  disabled={!agreed || isSubmitting}
                  className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-sky-700 text-white text-sm font-semibold hover:bg-sky-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {isSubmitting
                      ? 'Connecting...'
                      : isSignedIn
                      ? 'Accept & Enter Marketplace'
                      : 'Accept & Sign in with Google'}
                  </span>
                  {!isSubmitting && <ArrowRight className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {readOnly && (
            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Return to Marketplace
              </button>
            </div>
          )}
        </form>
      </section>
    </main>
  );
}
