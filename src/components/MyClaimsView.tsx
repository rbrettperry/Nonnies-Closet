import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { formatListingDate } from '../lib/dateUtils';
import type { HeirloomItem } from '../types/heirloom';
import { SafeImage } from './SafeImage';

interface MyClaimsViewProps {
  claimedItems: HeirloomItem[];
  onInspect: (item: HeirloomItem) => void;
  onRelease: (item: HeirloomItem) => Promise<void>;
  onBrowseCatalog: () => void;
}

export function MyClaimsView({
  claimedItems,
  onInspect,
  onRelease,
  onBrowseCatalog,
}: MyClaimsViewProps) {
  const [releasingId, setReleasingId] = useState<string | null>(null);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E4DFD5]">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-[#6E685F] mb-1.5">
            Personal Reservations
          </p>
          <h1 className="font-serif text-4xl font-medium text-[#1C1917]">My Claimed Pieces</h1>
        </div>
        <p className="text-sm text-[#575148] font-mono tabular-nums">
          {claimedItems.length} {claimedItems.length === 1 ? 'piece' : 'pieces'} reserved
        </p>
      </div>

      {claimedItems.length === 0 ? (
        <div className="border border-dashed border-[#CFC6B4] rounded-lg p-12 text-center space-y-3 bg-[#F5F2EB]/40">
          <h2 className="font-serif text-2xl font-medium text-[#1C1917]">
            You have not claimed any pieces yet
          </h2>
          <p className="text-sm text-[#575148] max-w-md mx-auto">
            Browse the family catalog and select any piece to claim it. Claimed items are
            immediately reserved for your household and removed from other members&apos; lists.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onBrowseCatalog}
              className="px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-md transition-colors cursor-pointer"
            >
              Browse Available Items
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {claimedItems.map((item) => {
            const busy = releasingId === item.id;
            return (
              <article
                key={item.id}
                className="bg-[#FBF9F5] border border-[#E4DFD5] rounded-lg overflow-hidden flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => onInspect(item)}
                  className="aspect-[4/3] bg-[#F2EEE7] overflow-hidden cursor-pointer"
                >
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                </button>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#6E685F] mb-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="truncate">
                          {item.spaceType === 'estate'
                            ? 'Estate Collection'
                            : `${item.ownerName}'s Space`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="shrink-0">{item.category}</span>
                      </div>
                      <span className="font-mono text-[11px] tabular-nums shrink-0">
                        Listed {formatListingDate(item.createdAt)}
                      </span>
                    </div>
                    <h2 className="font-serif text-xl font-semibold text-[#1C1917] mb-2">
                      {item.title}
                    </h2>
                    {item.claimNote && (
                      <p className="text-xs text-[#575148] bg-[#F5F2EB] border border-[#E4DFD5] rounded px-3 py-2">
                        Your note: &ldquo;{item.claimNote}&rdquo;
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#E4DFD5] flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onInspect(item)}
                      className="text-xs font-medium text-[#1C1917] hover:underline cursor-pointer"
                    >
                      View Details
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setReleasingId(item.id);
                        try {
                          await onRelease(item);
                        } finally {
                          setReleasingId(null);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E3A5F] hover:underline cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{busy ? 'Releasing...' : 'Release Claim'}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
