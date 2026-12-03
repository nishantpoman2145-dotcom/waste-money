import { ArrowRight } from 'lucide-react';

interface EntrySpaceProps {
  onStart: () => void;
  userDisplayName?: string | null;
}

export function EntrySpace({ onStart, userDisplayName }: EntrySpaceProps) {
  return (
    <main className="min-h-screen w-full bg-[#CCE9FC] bg-gradient-to-b from-[#DDF1FE] via-[#C7E7FC] to-[#B6E0FB] text-slate-900 flex flex-col justify-between">
      <div className="max-w-6xl w-full mx-auto px-6 md:px-10 pt-8 flex items-center justify-between">
        <span className="font-display text-xl font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0">
          CampusSwap
        </span>
        <span className="text-sm font-medium text-sky-950/75 whitespace-nowrap shrink-0">
          {userDisplayName ? `Signed in as ${userDisplayName}` : 'Student Exchange'}
        </span>
      </div>

      <section className="max-w-5xl w-full mx-auto px-6 md:px-10 py-16 md:py-24">
        <p className="text-sm font-medium text-sky-900 mb-4 tracking-wide">
          Campus Price &amp; Item Exchange
        </p>

        <h1 className="font-display text-[clamp(2.5rem,5vw,4.25rem)] font-bold leading-[1.06] tracking-tight text-slate-950 max-w-3xl text-balance mb-6">
          Offer what you have, set your price, or trade for what you need.
        </h1>

        <p className="text-lg md:text-xl text-slate-800 max-w-2xl leading-relaxed mb-10">
          List items with your chosen price and the things you are willing to exchange them for.
          Other students can inspect real photos, pick an open campus meetup slot, and book directly.
        </p>

        <div className="flex flex-wrap items-center gap-5">
          <button
            type="button"
            onClick={onStart}
            className="inline-flex items-center gap-3 px-8 py-4 rounded-xl bg-slate-950 text-white font-semibold text-base hover:bg-slate-800 active:scale-[0.99] transition-all shadow-sm cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
          >
            <span>Start</span>
            <ArrowRight className="w-5 h-5" />
          </button>

          <span className="text-sm text-sky-950/80">
            Review campus rules next to enter
          </span>
        </div>
      </section>

      <footer className="max-w-6xl w-full mx-auto px-6 md:px-10 pb-10 pt-6 border-t border-sky-900/15">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm text-slate-800">
          <div>
            <p className="font-semibold text-slate-950 mb-1">01. Offer with Price &amp; Swap</p>
            <p className="text-slate-700 leading-relaxed">
              Set your exact price and specify which items you are open to changing it for.
            </p>
          </div>
          <div>
            <p className="font-semibold text-slate-950 mb-1">02. Real Item Photos</p>
            <p className="text-slate-700 leading-relaxed">
              Upload a clear photo in one clean box and preview it immediately before listing.
            </p>
          </div>
          <div>
            <p className="font-semibold text-slate-950 mb-1">03. Bookable Campus Slots</p>
            <p className="text-slate-700 leading-relaxed">
              Pick an available meetup time slot to reserve an item at price or by exchange.
            </p>
          </div>
        </div>
      </footer>
    </main>
  );
}
