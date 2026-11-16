import { ArrowRight } from 'lucide-react';
import { HERO_PARLOR_IMAGE, HOW_IT_WORKS_IMAGES } from '../lib/curatedAssets';
import { formatListingDate } from '../lib/dateUtils';
import type { HeirloomItem } from '../types/heirloom';
import { SafeImage } from './SafeImage';

interface HeroLandingProps {
  previewItems: HeirloomItem[];
  previewLoading: boolean;
  onGoogleSignIn: () => void;
  onOpenAuthModal: (tab: 'signin' | 'signup') => void;
  authLoading: boolean;
  authError: string | null;
}

export function HeroLanding({
  previewItems,
  previewLoading,
  onGoogleSignIn,
  onOpenAuthModal,
  authLoading,
  authError,
}: HeroLandingProps) {
  return (
    <main>
      {/* Split Editorial Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 pt-10 pb-14 lg:pt-14 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between py-2">
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-[#6E685F] mb-4">
                Nonnie&apos;s Closet - A Family Exchange Registry
              </p>
              <h1 className="font-serif text-[clamp(2.4rem,4.2vw,3.75rem)] leading-[1.06] font-medium tracking-tight text-[#1C1917] text-balance mb-6">
                All Things Need A Loving Home
              </h1>
              <p className="text-base leading-relaxed text-[#575148] max-w-md mb-8">
                Here&apos;s your chance to browse items and household pieces from Nonnie and Brett,
                claim items in real time, and open your own personal space to share pieces from your
                home.
                <br />
                <br />
                Welcome to the family exchange registry. Grab it before it goes to Goodwill!
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onGoogleSignIn}
                  disabled={authLoading}
                  className="inline-flex items-center gap-2.5 px-5 py-3 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
                >
                  <span>{authLoading ? 'Signing in...' : 'Sign In with Google'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuthModal('signin')}
                  disabled={authLoading}
                  className="px-5 py-3 text-sm font-medium text-[#1C1917] bg-[#F2EEE7] hover:bg-[#E8E2D6] border border-[#D6CEBE] rounded-md transition-colors cursor-pointer"
                >
                  Sign In with Email
                </button>
              </div>

              {authError && (
                <p
                  role="alert"
                  className="mt-4 text-sm text-[#9A3412] bg-[#9A3412]/8 border border-[#9A3412]/20 rounded-md px-3.5 py-2.5"
                >
                  {authError}
                </p>
              )}
            </div>

            <div className="pt-8 mt-8 border-t border-[#E4DFD5] text-xs text-[#6E685F] flex flex-wrap items-center gap-3">
              <span>Private Google Authentication</span>
              <span aria-hidden="true">·</span>
              <span>Instant Claim Lock</span>
              <span aria-hidden="true">·</span>
              <span>Personal Member Spaces</span>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="h-full min-h-[320px] lg:min-h-[460px] bg-[#F2EEE7] border border-[#E4DFD5] rounded-lg overflow-hidden">
              <SafeImage
                src={HERO_PARLOR_IMAGE}
                alt="Sunlit family parlor showcasing a Georgian mahogany sideboard, brass candlesticks, and heirloom porcelain"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* 4-Column Operational Index Strip below the hero split */}
        <div
          id="how-it-works"
          className="mt-12 pt-8 border-t border-[#E4DFD5]"
        >
          <h2 className="font-serif text-3xl font-medium text-[#1C1917] mb-6">
            How it Works
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <div className="aspect-[4/3] bg-[#F2EEE7] border border-[#E4DFD5] rounded-md overflow-hidden mb-3.5">
                <SafeImage
                  src={HOW_IT_WORKS_IMAGES.upload}
                  alt="Cartoon illustration of hands using a phone to photograph a brass candlestick and small clock"
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="font-mono text-xs text-[#6E685F] mb-1.5">01.</p>
              <h3 className="font-serif text-lg font-semibold text-[#1C1917] mb-1">
                Owner Uploads Pieces
              </h3>
              <p className="text-sm text-[#575148] leading-relaxed">
                The estate custodian photographs items with era, dimensions, and conditions notes.
              </p>
            </div>
            <div>
              <div className="aspect-[4/3] bg-[#F2EEE7] border border-[#E4DFD5] rounded-md overflow-hidden mb-3.5">
                <SafeImage
                  src={HOW_IT_WORKS_IMAGES.browse}
                  alt="Cartoon illustration of a family member browsing furniture and vases on a tablet"
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="font-mono text-xs text-[#6E685F] mb-1.5">02.</p>
              <h3 className="font-serif text-lg font-semibold text-[#1C1917] mb-1">
                Family Members Browse
              </h3>
              <p className="text-sm text-[#575148] leading-relaxed">
                Relatives sign in to inspect high-resolution photographs and filter by room or category.
              </p>
            </div>
            <div>
              <div className="aspect-[4/3] bg-[#F2EEE7] border border-[#E4DFD5] rounded-md overflow-hidden mb-3.5">
                <SafeImage
                  src={HOW_IT_WORKS_IMAGES.claim}
                  alt="Cartoon illustration of hands tying a blue checkmark claim tag onto a wooden armchair"
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="font-mono text-xs text-[#6E685F] mb-1.5">03.</p>
              <h3 className="font-serif text-lg font-semibold text-[#1C1917] mb-1">
                Claim &amp; Remove
              </h3>
              <p className="text-sm text-[#575148] leading-relaxed">
                Selecting a piece atomically claims it for your household and clears it for everyone else.
              </p>
            </div>
            <div id="family-spaces-info">
              <div className="aspect-[4/3] bg-[#F2EEE7] border border-[#E4DFD5] rounded-md overflow-hidden mb-3.5">
                <SafeImage
                  src={HOW_IT_WORKS_IMAGES.space}
                  alt="Cartoon illustration of hands placing a framed family photo and teapot onto a personal shelf"
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="font-mono text-xs text-[#6E685F] mb-1.5">04.</p>
              <h3 className="font-serif text-lg font-semibold text-[#1C1917] mb-1">
                Your Own Family Space
              </h3>
              <p className="text-sm text-[#575148] leading-relaxed">
                Every member receives a personal dashboard to list, edit, and manage their own items.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Catalog Preview */}
      <section
        id="featured-collection"
        className="border-t border-[#E4DFD5] bg-[#F5F2EB]/60 py-16"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-[#6E685F] mb-2">
                Curated Preview
              </p>
              <h2 className="font-serif text-3xl font-medium text-[#1C1917]">
                From Nonnie&apos;s Closet
              </h2>
            </div>
            <p className="text-sm text-[#575148] max-w-md">
              Sign in with your family account to view live availability, claim pieces, and open
              your personal space.
            </p>
          </div>

          {previewLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="bg-[#FBF9F5] border border-[#E4DFD5] rounded-lg overflow-hidden animate-pulse"
                >
                  <div className="aspect-[4/3] bg-[#EAE4D9]" />
                  <div className="p-5 space-y-3">
                    <div className="h-3 w-28 bg-[#EAE4D9] rounded" />
                    <div className="h-5 w-3/4 bg-[#EAE4D9] rounded" />
                    <div className="h-4 w-full bg-[#EAE4D9] rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : previewItems.length === 0 ? (
            <div className="border border-dashed border-[#CFC6B4] rounded-lg p-12 text-center space-y-3 bg-[#FBF9F5]">
              <h3 className="font-serif text-2xl font-medium text-[#1C1917]">
                No available items have been added yet
              </h3>
              <p className="text-sm text-[#575148] max-w-md mx-auto">
                Sign in to upload photographs of antiques or household pieces from your home and
                add them to the family exchange registry.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onOpenAuthModal('signin')}
                  className="px-5 py-2.5 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-md transition-colors cursor-pointer"
                >
                  Sign In to Add Items
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {previewItems.map((piece) => (
                <article
                  key={piece.id}
                  className="bg-[#FBF9F5] border border-[#E4DFD5] rounded-lg overflow-hidden flex flex-col"
                >
                  <div className="aspect-[4/3] bg-[#F2EEE7] overflow-hidden">
                    <SafeImage
                      src={piece.imageUrl}
                      alt={piece.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#6E685F] mb-1.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="shrink-0">{piece.category}</span>
                          {piece.era && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">{piece.era}</span>
                            </>
                          )}
                        </div>
                        <span className="font-mono text-[11px] tabular-nums shrink-0">
                          Listed {formatListingDate(piece.createdAt)}
                        </span>
                      </div>
                      <h3 className="font-serif text-xl font-semibold text-[#1C1917] mb-2">
                        {piece.title}
                      </h3>
                      {piece.description && (
                        <p className="text-sm text-[#575148] line-clamp-2 leading-relaxed">
                          {piece.description}
                        </p>
                      )}
                    </div>
                    <div className="mt-4 pt-3 border-t border-[#E4DFD5] flex items-center justify-between gap-3 text-xs text-[#6E685F]">
                      <span className="truncate">
                        {piece.provenance ||
                          (piece.spaceType === 'estate'
                            ? 'Estate Collection'
                            : `${piece.ownerName}'s Space`)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenAuthModal('signin')}
                        className="font-medium text-[#1E3A5F] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Sign in to claim
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Quiet Archival Provenance Footer Note */}
      <section id="archive-notes" className="border-t border-[#E4DFD5] py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="font-serif text-2xl font-medium text-[#1C1917] mb-2">
              Every piece carries a family story.
            </h2>
            <p className="text-sm text-[#575148] leading-relaxed">
              Condition notes and measurements stay attached to every catalog entry so relatives
              near and far know the state and scale of each piece before claiming it.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenAuthModal('signin')}
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Enter Nonnie&apos;s Closet
          </button>
        </div>
      </section>
    </main>
  );
}
