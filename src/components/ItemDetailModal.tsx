import { useEffect, useState } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, RotateCcw, Trash2, X } from 'lucide-react';
import { formatListingDate } from '../lib/dateUtils';
import { getItemPhotos } from '../lib/itemsService';
import type { HeirloomItem } from '../types/heirloom';
import { BLUEPRINT_LIMITS } from '../types/heirloom';
import { SafeImage } from './SafeImage';

interface ItemDetailModalProps {
  item: HeirloomItem | null;
  currentUserId: string;
  isAdmin: boolean;
  onClose: () => void;
  onClaim: (item: HeirloomItem, note: string) => Promise<void>;
  onRelease: (item: HeirloomItem) => Promise<void>;
  onEdit?: (item: HeirloomItem) => void;
  onDelete?: (item: HeirloomItem) => Promise<void>;
}

export function ItemDetailModal({
  item,
  currentUserId,
  isAdmin,
  onClose,
  onClaim,
  onRelease,
  onEdit,
  onDelete,
}: ItemDetailModalProps) {
  const [claimNote, setClaimNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [subPhotos, setSubPhotos] = useState<string[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex(0);
    setSubPhotos([]);
    setErrorMsg(null);
    setClaimNote('');
    setConfirmRemove(false);

    if (!item) return;
    let cancelled = false;

    getItemPhotos(item.id)
      .then((fetched) => {
        if (!cancelled && fetched.length > 0) {
          setSubPhotos(fetched);
        }
      })
      .catch(() => {
        // Fall back gracefully to primary item.imageUrl
      });

    return () => {
      cancelled = true;
    };
  }, [item?.id, item?.imageUrl]);

  const galleryPhotos = item
    ? subPhotos.length > 0
      ? subPhotos
      : item.imageUrl
      ? [item.imageUrl]
      : []
    : [];

  useEffect(() => {
    if (!item || galleryPhotos.length <= 1) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev - 1 + galleryPhotos.length) % galleryPhotos.length);
      } else if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev + 1) % galleryPhotos.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, galleryPhotos.length]);

  if (!item) return null;

  const isOwner = item.ownerId === currentUserId;
  const isClaimant = item.claimedByUid === currentUserId;
  const canRelease = item.status === 'claimed' && (isClaimant || isOwner || isAdmin);
  const canEdit = isOwner || isAdmin;
  const safeIndex = Math.min(activeIndex, Math.max(0, galleryPhotos.length - 1));
  const currentPhoto = galleryPhotos[safeIndex] || item.imageUrl;

  const handleClaim = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onClaim(item, claimNote);
      setClaimNote('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to claim this piece.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRelease = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onRelease(item);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to release this claim.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!onDelete) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onDelete(item);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to remove this listing.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="item-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#FBF9F5] border border-[#E4DFD5] rounded-lg max-w-4xl w-full overflow-hidden shadow-xl my-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4DFD5]">
          <div className="flex items-center gap-2 text-xs text-[#6E685F]">
            <span>{item.spaceType === 'estate' ? 'Estate Collection' : `${item.ownerName}'s Space`}</span>
            <span aria-hidden="true">·</span>
            <span>{item.category}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close item details"
            className="p-1.5 text-[#575148] hover:text-[#1C1917] hover:bg-[#F2EEE7] rounded-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Left: Museum frame image & multi-angle thumbnail strip */}
          <div className="md:col-span-6 bg-[#F2EEE7] flex flex-col justify-center p-4 sm:p-6 border-b md:border-b-0 md:border-r border-[#E4DFD5]">
            <div className="w-full aspect-[4/3] rounded-md overflow-hidden border border-[#E4DFD5] relative bg-[#E9E4DA]">
              <SafeImage
                src={currentPhoto}
                alt={`${item.title}${galleryPhotos.length > 1 ? ` — view ${safeIndex + 1} of ${galleryPhotos.length}` : ''}`}
                className="w-full h-full object-cover"
              />

              {galleryPhotos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex((prev) => (prev - 1 + galleryPhotos.length) % galleryPhotos.length)
                    }
                    aria-label="Previous photograph"
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-[#FBF9F5]/90 hover:bg-[#FBF9F5] border border-[#E4DFD5] text-[#1C1917] shadow-sm transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveIndex((prev) => (prev + 1) % galleryPhotos.length)}
                    aria-label="Next photograph"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-[#FBF9F5]/90 hover:bg-[#FBF9F5] border border-[#E4DFD5] text-[#1C1917] shadow-sm transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-[#1C1917]/80 text-[#FBF9F5] font-mono text-xs tabular-nums">
                    {safeIndex + 1} / {galleryPhotos.length}
                  </span>
                </>
              )}
            </div>

            {galleryPhotos.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 mt-3">
                {galleryPhotos.map((photoUrl, idx) => (
                  <button
                    key={`${idx}-${photoUrl.slice(0, 24)}`}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`View photograph ${idx + 1}`}
                    aria-pressed={idx === safeIndex}
                    className={`aspect-[4/3] rounded overflow-hidden border transition-all cursor-pointer ${
                      idx === safeIndex
                        ? 'border-[#1E3A5F] ring-2 ring-[#1E3A5F]'
                        : 'border-[#D6CEBE] opacity-75 hover:opacity-100'
                    }`}
                  >
                    <SafeImage
                      src={photoUrl}
                      alt={`${item.title} thumbnail ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Contiguous Accession & Claim Module */}
          <div className="md:col-span-6 p-6 flex flex-col justify-between gap-6">
            <div>
              <h2
                id="item-detail-title"
                className="font-serif text-3xl font-semibold text-[#1C1917] leading-tight mb-3"
              >
                {item.title}
              </h2>

              {item.description && (
                <p className="text-sm text-[#44403C] leading-relaxed mb-5">
                  {item.description}
                </p>
              )}

              {/* Accession metadata list */}
              <dl className="divide-y divide-[#E4DFD5] border-y border-[#E4DFD5] text-sm">
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#6E685F]">Availability</dt>
                  <dd className="font-medium text-right">
                    {item.status === 'available' && (
                      <span className="text-[#14532D]">Available to Claim</span>
                    )}
                    {item.status === 'claimed' && (
                      <span className="text-[#78350F]">
                        Claimed by {isClaimant ? 'You' : item.claimedByName}
                      </span>
                    )}
                    {item.status === 'archived' && (
                      <span className="text-[#6E685F]">Hidden / Draft</span>
                    )}
                  </dd>
                </div>
                {item.era && (
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#6E685F]">Era &amp; Origin</dt>
                    <dd className="text-[#1C1917] text-right">{item.era}</dd>
                  </div>
                )}
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#6E685F]">Condition</dt>
                  <dd className="text-[#1C1917] text-right">{item.condition}</dd>
                </div>
                {item.dimensions && (
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#6E685F]">Dimensions</dt>
                    <dd className="font-mono text-xs text-[#1C1917] text-right pt-0.5 tabular-nums">
                      {item.dimensions}
                    </dd>
                  </div>
                )}
                {item.provenance && (
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#6E685F]">Conditions</dt>
                    <dd className="text-[#1C1917] text-right max-w-[60%]">{item.provenance}</dd>
                  </div>
                )}
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#6E685F]">Listed</dt>
                  <dd className="font-mono text-xs text-[#1C1917] text-right pt-0.5 tabular-nums">
                    {formatListingDate(item.createdAt)}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Claim / Release Action Box */}
            <div className="space-y-3">
              {errorMsg && (
                <p
                  role="alert"
                  className="text-xs text-[#9A3412] bg-[#9A3412]/8 border border-[#9A3412]/20 rounded-md px-3 py-2"
                >
                  {errorMsg}
                </p>
              )}

              {item.status === 'available' && (
                <>
                  <div>
                    <label
                      htmlFor="claim-note-input"
                      className="block text-xs font-medium text-[#575148] mb-1.5"
                    >
                      Optional pickup or family note
                    </label>
                    <input
                      id="claim-note-input"
                      type="text"
                      maxLength={BLUEPRINT_LIMITS.CLAIM_NOTE_MAX}
                      value={claimNote}
                      onChange={(e) => setClaimNote(e.target.value)}
                      placeholder="e.g., Would love this for our dining room — picking up Sunday"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-md text-[#1C1917] placeholder:text-[#9C9488] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleClaim}
                    disabled={submitting}
                    className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
                  >
                    {submitting ? 'Claiming Piece...' : 'Claim This Piece'}
                  </button>
                  <p className="text-xs text-[#6E685F] text-center">
                    Claiming removes this piece from the available family list immediately.
                  </p>
                </>
              )}

              {item.status === 'claimed' && (
                <div className="bg-[#F2EEE7] border border-[#E4DFD5] rounded-md p-4 space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-medium text-[#14532D]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Claimed by {isClaimant ? 'you' : item.claimedByName}</span>
                  </div>
                  {item.claimNote && (
                    <p className="text-xs text-[#575148]">Note: &ldquo;{item.claimNote}&rdquo;</p>
                  )}
                  {canRelease && (
                    <button
                      type="button"
                      onClick={handleRelease}
                      disabled={submitting}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E3A5F] hover:underline cursor-pointer pt-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{submitting ? 'Releasing...' : 'Release Claim Back to Family Catalog'}</span>
                    </button>
                  )}
                </div>
              )}

              {canEdit && (onEdit || onDelete) && (
                <div className="pt-3 border-t border-[#E4DFD5] space-y-2.5">
                  {confirmRemove ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-[#9A3412]/8 border border-[#9A3412]/25 rounded-md px-3 py-2">
                      <span className="text-xs font-medium text-[#9A3412]">
                        Remove from catalog &amp; database?
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmRemove(false)}
                          disabled={submitting}
                          className="text-xs text-[#575148] hover:text-[#1C1917] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleDelete}
                          disabled={submitting}
                          className="px-2.5 py-1 text-xs font-medium text-white bg-[#9A3412] hover:bg-[#7C2D12] disabled:opacity-60 rounded transition-colors cursor-pointer"
                        >
                          {submitting ? 'Removing...' : 'Confirm Remove'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-3">
                      {onDelete ? (
                        <button
                          type="button"
                          onClick={() => setConfirmRemove(true)}
                          disabled={submitting}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9A3412] hover:underline cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove Listing</span>
                        </button>
                      ) : (
                        <span />
                      )}
                      {onEdit && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onEdit(item);
                          }}
                          className="text-xs font-medium text-[#575148] hover:text-[#1C1917] hover:underline cursor-pointer"
                        >
                          Edit Item Details
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
