import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { Plus, Search } from 'lucide-react';
import { BookingSlotModal } from './components/BookingSlotModal';
import { BookingsDashboard } from './components/BookingsDashboard';
import { EntrySpace } from './components/EntrySpace';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ListingCard } from './components/ListingCard';
import { OfferItemForm } from './components/OfferItemForm';
import { RulesScreen } from './components/RulesScreen';
import { auth, googleProvider } from './firebase';
import {
  ensureUserAccountWithRules,
  getUserProfile,
  subscribeBuyerBookings,
  subscribeMarketplaceListings,
  subscribeMyListings,
  subscribeSellerBookings,
} from './services/firestoreService';
import {
  LISTING_CATEGORIES,
  type Booking,
  type Listing,
  type ListingCategory,
  type UserProfile,
} from './types/marketplace';

type AppStage = 'entry' | 'rules' | 'marketplace';
type MarketplaceTab = 'browse' | 'offer' | 'bookings' | 'rules';

function CampusSwapApp() {
  const [stage, setStage] = useState<AppStage>('entry');
  const [activeTab, setActiveTab] = useState<MarketplaceTab>('browse');

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const [listings, setListings] = useState<Listing[]>([]);
  const [myListings, setMyListings] = useState<Listing[]>([]);
  const [buyerBookings, setBuyerBookings] = useState<Booking[]>([]);
  const [sellerBookings, setSellerBookings] = useState<Booking[]>([]);
  const [listingsLoaded, setListingsLoaded] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | ListingCategory>('All');
  const [swapOnly, setSwapOnly] = useState(false);
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (user) {
        try {
          const profile = await getUserProfile(user.uid);
          setUserProfile(profile);
        } catch {
          setUserProfile(null);
        }
      } else {
        setUserProfile(null);
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!authReady || !authUser || stage !== 'marketplace') return;

    const unsubMarketplace = subscribeMarketplaceListings((items) => {
      setListings(items);
      setListingsLoaded(true);
    });
    const unsubMyListings = subscribeMyListings(authUser.uid, setMyListings);
    const unsubBuyerBookings = subscribeBuyerBookings(authUser.uid, setBuyerBookings);
    const unsubSellerBookings = subscribeSellerBookings(authUser.uid, setSellerBookings);

    return () => {
      unsubMarketplace();
      unsubMyListings();
      unsubBuyerBookings();
      unsubSellerBookings();
    };
  }, [authReady, authUser, stage]);

  const handleAcceptRulesAndContinue = async (campusHandle: string) => {
    setAuthError(null);
    setIsAuthenticating(true);
    try {
      let currentUser = auth.currentUser;
      if (!currentUser) {
        const result = await signInWithPopup(auth, googleProvider);
        currentUser = result.user;
      }
      const profile = await ensureUserAccountWithRules(currentUser, campusHandle);
      setAuthUser(currentUser);
      setUserProfile(profile);
      setStage('marketplace');
      setActiveTab('browse');
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Could not complete Google sign-in. Please allow popups and try again.'
      );
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setUserProfile(null);
    setListings([]);
    setMyListings([]);
    setBuyerBookings([]);
    setSellerBookings([]);
    setListingsLoaded(false);
    setStage('entry');
  };

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return listings.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (swapOnly && !item.acceptsSwap) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.exchangeFor.toLowerCase().includes(q) ||
        item.meetupSpot.toLowerCase().includes(q)
      );
    });
  }, [listings, searchQuery, selectedCategory, swapOnly]);

  if (stage === 'entry') {
    return (
      <EntrySpace
        userDisplayName={authUser?.displayName}
        onStart={() => {
          setAuthError(null);
          setStage('rules');
        }}
      />
    );
  }

  if (stage === 'rules') {
    return (
      <RulesScreen
        isSignedIn={Boolean(authUser)}
        userDisplayName={authUser?.displayName}
        initialCampusHandle={userProfile?.campusHandle}
        isSubmitting={isAuthenticating}
        errorMessage={authError}
        onBack={() => setStage('entry')}
        onAcceptAndContinue={handleAcceptRulesAndContinue}
      />
    );
  }

  if (activeTab === 'rules') {
    return (
      <RulesScreen
        isSignedIn={Boolean(authUser)}
        userDisplayName={authUser?.displayName}
        isSubmitting={false}
        errorMessage={null}
        readOnly
        onBack={() => setActiveTab('browse')}
        onAcceptAndContinue={async () => setActiveTab('browse')}
      />
    );
  }

  const displayName = userProfile?.displayName || authUser?.displayName || 'Student';

  return (
    <div className="min-h-screen bg-[#F6FAFE] text-slate-900 flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('browse')}
            className="font-display text-xl font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0 cursor-pointer"
          >
            CampusSwap
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => setActiveTab('browse')}
              className={`hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'browse' ? 'text-slate-950 underline underline-offset-8 decoration-2 decoration-sky-700' : ''
              }`}
            >
              Browse Items
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('offer')}
              className={`hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'offer' ? 'text-slate-950 underline underline-offset-8 decoration-2 decoration-sky-700' : ''
              }`}
            >
              Offer Item
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('bookings')}
              className={`hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'bookings' ? 'text-slate-950 underline underline-offset-8 decoration-2 decoration-sky-700' : ''
              }`}
            >
              My Bookings ({buyerBookings.length + sellerBookings.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('rules')}
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Rules
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('offer')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-700 text-white text-xs font-semibold hover:bg-sky-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Offer Item</span>
            </button>
          </div>
        </div>

        {/* Mobile navigation row */}
        <div className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center justify-around text-xs font-medium text-slate-600">
          <button
            type="button"
            onClick={() => setActiveTab('browse')}
            className={`px-2 py-1 whitespace-nowrap shrink-0 ${activeTab === 'browse' ? 'text-sky-700 font-semibold' : ''}`}
          >
            Browse
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('offer')}
            className={`px-2 py-1 whitespace-nowrap shrink-0 ${activeTab === 'offer' ? 'text-sky-700 font-semibold' : ''}`}
          >
            Offer
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('bookings')}
            className={`px-2 py-1 whitespace-nowrap shrink-0 ${activeTab === 'bookings' ? 'text-sky-700 font-semibold' : ''}`}
          >
            Bookings
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('rules')}
            className="px-2 py-1 whitespace-nowrap shrink-0"
          >
            Rules
          </button>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-6 py-8 flex-1">
        {bannerNotice && (
          <div className="mb-6 bg-sky-50 border border-sky-200 text-sky-950 rounded-xl px-4 py-3 text-sm flex items-center justify-between gap-4">
            <span>{bannerNotice}</span>
            <button
              type="button"
              onClick={() => setBannerNotice(null)}
              className="text-xs font-semibold text-sky-800 hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeTab === 'browse' && (
          <div className="space-y-8">
            {/* Compact Workspace Header & Filter Toolbar */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 md:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl md:text-3xl font-bold text-slate-950 tracking-tight">
                    Student Offerings &amp; Bookable Slots
                  </h1>
                  <p className="text-sm text-slate-600 mt-1">
                    Signed in as {displayName} · Choose an item to get at its listed price or propose an exchange.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSwapOnly((prev) => !prev)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      swapOnly
                        ? 'bg-sky-700 text-white border-sky-700'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-sky-400'
                    }`}
                  >
                    Swap / Exchange Open Only
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-600 border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Sign out
                  </button>
                </div>
              </div>

              <div className="flex flex-col md:flex-row gap-4 md:items-center justify-between">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search item, swap preference, or meetup spot..."
                    className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-sky-600"
                  />
                </div>

                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
                  {(['All', ...LISTING_CATEGORIES] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selectedCategory === cat
                          ? 'bg-white text-slate-950 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Listings Grid */}
            {!listingsLoaded ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="bg-white rounded-2xl border border-slate-200 overflow-hidden animate-pulse">
                    <div className="aspect-[4/3] bg-slate-100" />
                    <div className="p-5 space-y-3">
                      <div className="h-3 bg-slate-100 rounded w-1/2" />
                      <div className="h-5 bg-slate-100 rounded w-3/4" />
                      <div className="h-4 bg-slate-100 rounded w-1/3" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredListings.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
                <h2 className="font-display text-xl font-semibold text-slate-950 mb-2">
                  No matching student offerings yet
                </h2>
                <p className="text-sm text-slate-600 max-w-md mx-auto mb-6">
                  Be the first student to offer an item with your chosen price, what you can change it for, and open booking slots.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('offer')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-700 text-white text-sm font-semibold hover:bg-sky-800 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Offer an Item
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                {filteredListings.map((item) => (
                  <ListingCard
                    key={item.id}
                    listing={item}
                    currentUserId={authUser?.uid ?? ''}
                    onSelect={(chosen) => setSelectedListing(chosen)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'offer' && authUser && (
          <OfferItemForm
            sellerId={authUser.uid}
            sellerName={displayName}
            onCancel={() => setActiveTab('browse')}
            onSuccess={() => {
              setBannerNotice('Your item is now live with open booking slots.');
              setActiveTab('browse');
            }}
          />
        )}

        {activeTab === 'bookings' && (
          <BookingsDashboard
            buyerBookings={buyerBookings}
            sellerBookings={sellerBookings}
            myListings={myListings}
            onGoOffer={() => setActiveTab('offer')}
          />
        )}
      </main>

      {selectedListing && authUser && (
        <BookingSlotModal
          listing={selectedListing}
          currentUserId={authUser.uid}
          currentUserName={displayName}
          onClose={() => setSelectedListing(null)}
          onBooked={() => {
            setSelectedListing(null);
            setBannerNotice('Slot booked and saved! View details in My Bookings.');
            setActiveTab('bookings');
          }}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CampusSwapApp />
    </ErrorBoundary>
  );
}
