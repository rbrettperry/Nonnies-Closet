import { useEffect, useState, type ChangeEvent, type DragEvent, type FormEvent } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2, Upload, X } from 'lucide-react';
import { compressImageToDataUrl } from '../lib/imageUtils';
import { getItemPhotos } from '../lib/itemsService';
import {
  BLUEPRINT_LIMITS,
  ITEM_CATEGORIES,
  ITEM_CONDITIONS,
  type HeirloomItem,
  type ItemCategory,
  type ItemCondition,
  type ItemFormInput,
  type SpaceType,
} from '../types/heirloom';
import { SafeImage } from './SafeImage';

interface UploadItemModalProps {
  isOpen: boolean;
  isAdmin: boolean;
  defaultSpaceType: SpaceType;
  editingItem: HeirloomItem | null;
  onClose: () => void;
  onSubmit: (
    input: ItemFormInput,
    spaceType: SpaceType,
    editingItem: HeirloomItem | null
  ) => Promise<void>;
  onDelete?: (item: HeirloomItem) => Promise<void>;
}

export function UploadItemModal({
  isOpen,
  isAdmin,
  defaultSpaceType,
  editingItem,
  onClose,
  onSubmit,
  onDelete,
}: UploadItemModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ItemCategory>('Furniture');
  const [era, setEra] = useState('');
  const [condition, setCondition] = useState<ItemCondition>('Good');
  const [dimensions, setDimensions] = useState('');
  const [provenance, setProvenance] = useState('');
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [urlDraft, setUrlDraft] = useState('');
  const [status, setStatus] = useState<'available' | 'archived'>('available');
  const [spaceType, setSpaceType] = useState<SpaceType>(defaultSpaceType);

  const [showUrlInput, setShowUrlInput] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setErrorMsg(null);
    setShowUrlInput(false);
    setUrlDraft('');
    setConfirmRemove(false);

    if (editingItem) {
      setTitle(editingItem.title);
      setCategory(editingItem.category);
      setEra(editingItem.era);
      setCondition(editingItem.condition);
      setDimensions(editingItem.dimensions);
      setProvenance(editingItem.provenance);
      setDescription(editingItem.description);
      setPhotos(editingItem.imageUrl ? [editingItem.imageUrl] : []);
      setStatus(editingItem.status === 'archived' ? 'archived' : 'available');
      setSpaceType(editingItem.spaceType);

      setLoadingPhotos(true);
      getItemPhotos(editingItem.id)
        .then((fetched) => {
          if (!cancelled && fetched.length > 0) {
            setPhotos(fetched);
          }
        })
        .catch(() => {
          // Fall back to existing cover imageUrl already set above
        })
        .finally(() => {
          if (!cancelled) {
            setLoadingPhotos(false);
          }
        });
    } else {
      setTitle('');
      setCategory('Furniture');
      setEra('');
      setCondition('Good');
      setDimensions('');
      setProvenance('');
      setDescription('');
      setPhotos([]);
      setStatus('available');
      setSpaceType(defaultSpaceType);
      setLoadingPhotos(false);
    }

    return () => {
      cancelled = true;
    };
  }, [isOpen, editingItem, defaultSpaceType]);

  if (!isOpen) return null;

  const maxPhotos = BLUEPRINT_LIMITS.MAX_ITEM_PHOTOS;

  const processFiles = async (fileList: File[]) => {
    const remainingSlots = maxPhotos - photos.length;
    if (remainingSlots <= 0) {
      setErrorMsg(`You can attach up to ${maxPhotos} photos per piece. Remove one to add another.`);
      return;
    }

    const filesToProcess = fileList.slice(0, remainingSlots);
    const skippedCount = fileList.length - filesToProcess.length;

    setCompressing(true);
    setErrorMsg(null);

    const added: string[] = [];
    let firstFailure: string | null = null;

    for (const file of filesToProcess) {
      try {
        const compressed = await compressImageToDataUrl(file);
        added.push(compressed);
      } catch (err) {
        if (!firstFailure) {
          firstFailure = err instanceof Error ? err.message : 'Unable to process image file.';
        }
      }
    }

    if (added.length > 0) {
      setPhotos((prev) => [...prev, ...added].slice(0, maxPhotos));
    }

    if (firstFailure) {
      setErrorMsg(firstFailure);
    } else if (skippedCount > 0) {
      setErrorMsg(
        `Added ${added.length} photo${added.length === 1 ? '' : 's'}. Maximum of ${maxPhotos} photos per piece (${skippedCount} skipped).`
      );
    }

    setCompressing(false);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (files.length > 0) {
      void processFiles(files);
    }
  };

  const handleDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setDragging(false);
    const files = e.dataTransfer.files ? Array.from(e.dataTransfer.files) : [];
    if (files.length > 0) {
      void processFiles(files);
    }
  };

  const handleAddUrl = () => {
    const trimmed = urlDraft.trim();
    if (!trimmed) {
      setErrorMsg('Please paste a valid image URL.');
      return;
    }
    if (trimmed.length > BLUEPRINT_LIMITS.IMAGE_URL_MAX) {
      setErrorMsg('Image URL exceeds the maximum allowed length.');
      return;
    }
    if (photos.length >= maxPhotos) {
      setErrorMsg(`You can attach up to ${maxPhotos} photos per piece.`);
      return;
    }
    setErrorMsg(null);
    setPhotos((prev) => [...prev, trimmed]);
    setUrlDraft('');
  };

  const handleSetCover = (index: number) => {
    if (index <= 0 || index >= photos.length) return;
    setPhotos((prev) => {
      const next = [...prev];
      const [chosen] = next.splice(index, 1);
      return [chosen, ...next];
    });
  };

  const handleMovePhoto = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= photos.length) return;
    setPhotos((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const handleRemovePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('Please enter an item title.');
      return;
    }
    if (photos.length === 0) {
      setErrorMsg('Please upload at least one photograph or add an image URL.');
      return;
    }
    if (photos.some((url) => url.length > BLUEPRINT_LIMITS.IMAGE_URL_MAX)) {
      setErrorMsg('One or more image payloads are too large. Please use smaller photographs.');
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    try {
      await onSubmit(
        {
          title,
          description,
          category,
          era,
          condition,
          dimensions,
          provenance,
          imageUrl: photos[0],
          photos,
          status,
        },
        spaceType,
        editingItem
      );
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save item.');
    } finally {
      setSaving(false);
    }
  };

  const isClaimedEdit = editingItem?.status === 'claimed';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#FBF9F5] border border-[#E4DFD5] rounded-lg max-w-2xl w-full overflow-hidden shadow-xl my-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4DFD5]">
          <h2 id="upload-modal-title" className="font-serif text-2xl font-semibold text-[#1C1917]">
            {editingItem ? 'Edit Heirloom Details' : 'Add Piece to Ledger'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upload form"
            className="p-1.5 text-[#575148] hover:text-[#1C1917] hover:bg-[#F2EEE7] rounded-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {errorMsg && (
            <p
              role="alert"
              className="text-sm text-[#9A3412] bg-[#9A3412]/8 border border-[#9A3412]/20 rounded-md px-3.5 py-2.5"
            >
              {errorMsg}
            </p>
          )}

          {/* Destination Space Switch for Estate Owner when creating */}
          {!editingItem && isAdmin && (
            <div>
              <span className="block text-xs font-medium text-[#575148] mb-1.5">
                Destination Collection
              </span>
              <div className="inline-flex p-1 bg-[#F2EEE7] border border-[#E4DFD5] rounded-md">
                <button
                  type="button"
                  onClick={() => setSpaceType('estate')}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    spaceType === 'estate'
                      ? 'bg-[#FBF9F5] text-[#1C1917] shadow-xs'
                      : 'text-[#6E685F] hover:text-[#1C1917]'
                  }`}
                >
                  Main Estate Collection
                </button>
                <button
                  type="button"
                  onClick={() => setSpaceType('personal')}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    spaceType === 'personal'
                      ? 'bg-[#FBF9F5] text-[#1C1917] shadow-xs'
                      : 'text-[#6E685F] hover:text-[#1C1917]'
                  }`}
                >
                  My Personal Space
                </button>
              </div>
            </div>
          )}

          {/* Multi-Photo Upload Area */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-[#575148]">Item Photographs *</span>
                <span className="font-mono text-xs tabular-nums text-[#6E685F]">
                  ({photos.length} / {maxPhotos})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowUrlInput((prev) => !prev)}
                className="text-xs text-[#1E3A5F] hover:underline cursor-pointer"
              >
                {showUrlInput ? 'Upload from device instead' : 'Or add image URL'}
              </button>
            </div>

            {showUrlInput ? (
              <div className="flex gap-2">
                <input
                  type="url"
                  value={urlDraft}
                  onChange={(e) => setUrlDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddUrl();
                    }
                  }}
                  placeholder="https://example.com/antique-chair-side.jpg"
                  className="flex-1 px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-md text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
                />
                <button
                  type="button"
                  onClick={handleAddUrl}
                  disabled={photos.length >= maxPhotos}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#1C1917] bg-[#F2EEE7] hover:bg-[#E4DFD5] disabled:opacity-50 border border-[#D6CEBE] rounded-md transition-colors cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Photo</span>
                </button>
              </div>
            ) : (
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                className={`block border border-dashed rounded-md p-4 transition-colors cursor-pointer ${
                  dragging
                    ? 'border-[#1E3A5F] bg-[#1E3A5F]/5'
                    : 'border-[#CFC6B4] bg-[#F5F2EB]/60 hover:border-[#9C9488]'
                } ${photos.length >= maxPhotos ? 'opacity-60 pointer-events-none' : ''}`}
              >
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={photos.length >= maxPhotos || compressing}
                  onChange={handleFileChange}
                  className="sr-only"
                />
                <div className="py-2 flex flex-col items-center justify-center text-center gap-1">
                  <Upload className="w-5 h-5 text-[#6E685F]" />
                  <p className="text-sm font-medium text-[#1C1917]">
                    {compressing
                      ? 'Optimizing photographs...'
                      : photos.length >= maxPhotos
                      ? `Maximum of ${maxPhotos} photographs attached`
                      : photos.length > 0
                      ? 'Drop more photos or click to add another angle'
                      : 'Drop photos or click to browse'}
                  </p>
                  <p className="text-xs text-[#6E685F]">
                    Select up to {maxPhotos} angles (front, sides, back, maker&apos;s mark) — automatically resized
                  </p>
                </div>
              </label>
            )}

            {(photos.length > 0 || loadingPhotos) && (
              <div className="mt-3 space-y-2">
                {loadingPhotos && (
                  <p className="text-xs text-[#6E685F]">Loading existing gallery photographs...</p>
                )}
                {photos.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {photos.map((photoUrl, idx) => (
                      <div
                        key={`${idx}-${photoUrl.slice(0, 24)}`}
                        className="group relative bg-white border border-[#E4DFD5] rounded-md overflow-hidden"
                      >
                        <div className="aspect-[4/3] bg-[#F2EEE7] relative overflow-hidden">
                          <SafeImage
                            src={photoUrl}
                            alt={`Item photograph ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          {idx === 0 && (
                            <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider bg-[#1C1917]/85 text-[#FBF9F5] rounded">
                              Cover
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemovePhoto(idx)}
                            aria-label={`Remove photograph ${idx + 1}`}
                            className="absolute top-1.5 right-1.5 p-1 rounded bg-[#1C1917]/75 hover:bg-[#9A3412] text-white transition-colors cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>

                        <div className="px-2 py-1.5 flex items-center justify-between gap-1 bg-[#FBF9F5] border-t border-[#E4DFD5]">
                          {idx === 0 ? (
                            <span className="text-[11px] font-medium text-[#575148]">
                              Main view
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleSetCover(idx)}
                              className="text-[11px] font-medium text-[#1E3A5F] hover:underline cursor-pointer"
                            >
                              Set cover
                            </button>
                          )}

                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => handleMovePhoto(idx, -1)}
                              disabled={idx === 0}
                              aria-label={`Move photograph ${idx + 1} left`}
                              className="p-0.5 text-[#575148] hover:text-[#1C1917] disabled:opacity-30 cursor-pointer disabled:cursor-default"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMovePhoto(idx, 1)}
                              disabled={idx === photos.length - 1}
                              aria-label={`Move photograph ${idx + 1} right`}
                              className="p-0.5 text-[#575148] hover:text-[#1C1917] disabled:opacity-30 cursor-pointer disabled:cursor-default"
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Core Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="item-title" className="block text-xs font-medium text-[#575148] mb-1">
                Item Title *
              </label>
              <input
                id="item-title"
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.TITLE_MAX}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., 1920s Walnut Writing Desk"
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-md text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
              />
            </div>

            <div>
              <label
                htmlFor="item-category"
                className="block text-xs font-medium text-[#575148] mb-1"
              >
                Category
              </label>
              <select
                id="item-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ItemCategory)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-md text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
              >
                {ITEM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="item-condition"
                className="block text-xs font-medium text-[#575148] mb-1"
              >
                Condition
              </label>
              <select
                id="item-condition"
                value={condition}
                onChange={(e) => setCondition(e.target.value as ItemCondition)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-md text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
              >
                {ITEM_CONDITIONS.map((cond) => (
                  <option key={cond} value={cond}>
                    {cond}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="item-era" className="block text-xs font-medium text-[#575148] mb-1">
                Era / Decade
              </label>
              <input
                id="item-era"
                type="text"
                maxLength={BLUEPRINT_LIMITS.ERA_MAX}
                value={era}
                onChange={(e) => setEra(e.target.value)}
                placeholder="e.g., c. 1890 Victorian"
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-md text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
              />
            </div>

            <div>
              <label
                htmlFor="item-dimensions"
                className="block text-xs font-medium text-[#575148] mb-1"
              >
                Dimensions
              </label>
              <input
                id="item-dimensions"
                type="text"
                maxLength={BLUEPRINT_LIMITS.DIMENSIONS_MAX}
                value={dimensions}
                onChange={(e) => setDimensions(e.target.value)}
                placeholder='e.g., 30" H × 42" W × 20" D'
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-md text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="item-provenance"
                className="block text-xs font-medium text-[#575148] mb-1"
              >
                Conditions / Room Origin
              </label>
              <input
                id="item-provenance"
                type="text"
                maxLength={BLUEPRINT_LIMITS.PROVENANCE_MAX}
                value={provenance}
                onChange={(e) => setProvenance(e.target.value)}
                placeholder="e.g., Aunt Clara's parlor in Charleston"
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-md text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="item-description"
                className="block text-xs font-medium text-[#575148] mb-1"
              >
                Description &amp; Notes
              </label>
              <textarea
                id="item-description"
                rows={3}
                maxLength={BLUEPRINT_LIMITS.DESCRIPTION_MAX}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Materials, maker's marks, repairs, or family stories..."
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-md text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
              />
            </div>

            {!isClaimedEdit && (
              <div className="sm:col-span-2">
                <span className="block text-xs font-medium text-[#575148] mb-1.5">
                  Catalog Visibility
                </span>
                <div className="inline-flex p-1 bg-[#F2EEE7] border border-[#E4DFD5] rounded-md">
                  <button
                    type="button"
                    onClick={() => setStatus('available')}
                    className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                      status === 'available'
                        ? 'bg-[#FBF9F5] text-[#1C1917] shadow-xs'
                        : 'text-[#6E685F] hover:text-[#1C1917]'
                    }`}
                  >
                    Available to Claim
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatus('archived')}
                    className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                      status === 'archived'
                        ? 'bg-[#FBF9F5] text-[#1C1917] shadow-xs'
                        : 'text-[#6E685F] hover:text-[#1C1917]'
                    }`}
                  >
                    Save as Draft (Hidden)
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-[#E4DFD5] flex flex-wrap items-center justify-between gap-3">
            <div>
              {editingItem && onDelete && (
                confirmRemove ? (
                  <div className="inline-flex items-center gap-2 bg-[#9A3412]/8 border border-[#9A3412]/25 rounded-md px-3 py-1.5">
                    <span className="text-xs font-medium text-[#9A3412]">Remove permanently?</span>
                    <button
                      type="button"
                      disabled={removing || saving}
                      onClick={async () => {
                        setRemoving(true);
                        setErrorMsg(null);
                        try {
                          await onDelete(editingItem);
                          onClose();
                        } catch (err) {
                          setErrorMsg(err instanceof Error ? err.message : 'Unable to remove listing.');
                        } finally {
                          setRemoving(false);
                        }
                      }}
                      className="text-xs font-semibold text-[#9A3412] hover:underline cursor-pointer"
                    >
                      {removing ? 'Removing...' : 'Confirm'}
                    </button>
                    <span className="text-[#8C8478]">·</span>
                    <button
                      type="button"
                      disabled={removing}
                      onClick={() => setConfirmRemove(false)}
                      className="text-xs text-[#575148] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={saving || removing}
                    onClick={() => setConfirmRemove(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9A3412] hover:underline cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove Listing</span>
                  </button>
                )
              )}
            </div>

            <div className="flex items-center gap-3 ml-auto">
              <button
                type="button"
                onClick={onClose}
                disabled={saving || removing}
                className="px-4 py-2 text-sm font-medium text-[#575148] hover:text-[#1C1917] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || compressing || removing}
                className="px-5 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
              >
                {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Add to Ledger'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
