import { useEffect, useState, type FormEvent } from 'react';
import { Download, Eye, EyeOff, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { formatListingDate } from '../lib/dateUtils';
import {
  BLUEPRINT_LIMITS,
  type HeirloomItem,
  type ItemStatus,
  type MemberProfile,
  type SpaceType,
} from '../types/heirloom';
import { SafeImage } from './SafeImage';

interface MySpaceDashboardProps {
  profile: MemberProfile | null;
  personalItems: HeirloomItem[];
  estateItems: HeirloomItem[];
  isAdmin: boolean;
  onSaveProfile: (updates: {
    displayName: string;
    spaceTitle: string;
    spaceDescription: string;
  }) => Promise<void>;
  onOpenUpload: (spaceType: SpaceType) => void;
  onEditItem: (item: HeirloomItem) => void;
  onInspectItem: (item: HeirloomItem) => void;
  onToggleVisibility: (item: HeirloomItem) => Promise<void>;
  onReleaseClaim: (item: HeirloomItem) => Promise<void>;
  onDeleteItem: (item: HeirloomItem) => Promise<void>;
}

export function MySpaceDashboard({
  profile,
  personalItems,
  estateItems,
  isAdmin,
  onSaveProfile,
  onOpenUpload,
  onEditItem,
  onInspectItem,
  onToggleVisibility,
  onReleaseClaim,
  onDeleteItem,
}: MySpaceDashboardProps) {
  const [workspaceMode, setWorkspaceMode] = useState<SpaceType>(isAdmin ? 'estate' : 'personal');
  const [statusFilter, setStatusFilter] = useState<'all' | ItemStatus>('all');
  const [editingProfile, setEditingProfile] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [spaceTitle, setSpaceTitle] = useState('');
  const [spaceDescription, setSpaceDescription] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setSpaceTitle(profile.spaceTitle);
      setSpaceDescription(profile.spaceDescription);
    }
  }, [profile]);

  const activeItems =
    workspaceMode === 'estate' && isAdmin
      ? estateItems
      : personalItems.filter((item) => item.spaceType === 'personal');

  const availableCount = activeItems.filter((i) => i.status === 'available').length;
  const claimedCount = activeItems.filter((i) => i.status === 'claimed').length;
  const archivedCount = activeItems.filter((i) => i.status === 'archived').length;

  const filteredItems =
    statusFilter === 'all' ? activeItems : activeItems.filter((i) => i.status === statusFilter);

  const handleProfileSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await onSaveProfile({ displayName, spaceTitle, spaceDescription });
      setEditingProfile(false);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleDownloadCsv = () => {
    const header = ['Title', 'Category', 'Era', 'Listed Date', 'Status', 'Claimed By', 'Claim Note', 'Conditions'];
    const rows = activeItems.map((item) => [
      item.title,
      item.category,
      item.era,
      formatListingDate(item.createdAt),
      item.status,
      item.claimedByName || '',
      item.claimNote || '',
      item.provenance || '',
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${workspaceMode}-inventory-ledger.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-8 py-10 space-y-8">
      {/* Workspace Header & Admin Mode Toggle */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#E4DFD5]">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2 text-xs text-[#6E685F]">
            <span>{workspaceMode === 'estate' ? 'Estate Custodian Studio' : 'Personal Family Space'}</span>
            <span aria-hidden="true">·</span>
            <span>{profile?.displayName || 'Family Member'}</span>
          </div>

          <h1 className="font-serif text-4xl font-medium text-[#1C1917]">
            {workspaceMode === 'estate'
              ? 'Main Estate Collection'
              : profile?.spaceTitle || 'My Space'}
          </h1>

          <p className="text-sm text-[#575148] leading-relaxed">
            {workspaceMode === 'estate'
              ? 'Upload and manage the primary family estate heirlooms, monitor which relatives have claimed pieces, and export your ledger.'
              : profile?.spaceDescription ||
                'Upload your own antiques and home goods to share with family members and manage your current inventory.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {isAdmin && (
            <div className="inline-flex p-1 bg-[#F2EEE7] border border-[#E4DFD5] rounded-md">
              <button
                type="button"
                onClick={() => setWorkspaceMode('estate')}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  workspaceMode === 'estate'
                    ? 'bg-[#FBF9F5] text-[#1C1917] shadow-xs'
                    : 'text-[#6E685F] hover:text-[#1C1917]'
                }`}
              >
                Estate Collection
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceMode('personal')}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  workspaceMode === 'personal'
                    ? 'bg-[#FBF9F5] text-[#1C1917] shadow-xs'
                    : 'text-[#6E685F] hover:text-[#1C1917]'
                }`}
              >
                My Personal Space
              </button>
            </div>
          )}

          {workspaceMode === 'personal' && (
            <button
              type="button"
              onClick={() => setEditingProfile((prev) => !prev)}
              className="px-3.5 py-2 text-xs font-medium text-[#1C1917] bg-[#F2EEE7] hover:bg-[#E8E2D6] border border-[#D6CEBE] rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              {editingProfile ? 'Close Space Settings' : 'Edit Space Details'}
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpenUpload(workspaceMode)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{workspaceMode === 'estate' ? 'Add Estate Item' : 'Upload to My Space'}</span>
          </button>
        </div>
      </div>

      {/* Editable Space Profile Form */}
      {editingProfile && workspaceMode === 'personal' && (
        <form
          onSubmit={handleProfileSubmit}
          className="bg-[#F5F2EB] border border-[#E4DFD5] rounded-lg p-6 space-y-4"
        >
          <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
            Personal Space Settings
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="space-display-name"
                className="block text-xs font-medium text-[#575148] mb-1"
              >
                Your Name
              </label>
              <input
                id="space-display-name"
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.OWNER_NAME_MAX}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-md"
              />
            </div>
            <div>
              <label
                htmlFor="space-title-input"
                className="block text-xs font-medium text-[#575148] mb-1"
              >
                Space Title
              </label>
              <input
                id="space-title-input"
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.SPACE_TITLE_MAX}
                value={spaceTitle}
                onChange={(e) => setSpaceTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-md"
              />
            </div>
            <div className="sm:col-span-2">
              <label
                htmlFor="space-desc-input"
                className="block text-xs font-medium text-[#575148] mb-1"
              >
                Note for Family Members
              </label>
              <textarea
                id="space-desc-input"
                rows={2}
                maxLength={BLUEPRINT_LIMITS.SPACE_DESC_MAX}
                value={spaceDescription}
                onChange={(e) => setSpaceDescription(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-md"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setEditingProfile(false)}
              className="px-3.5 py-1.5 text-xs font-medium text-[#575148] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingProfile}
              className="px-4 py-1.5 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-md cursor-pointer"
            >
              {savingProfile ? 'Saving...' : 'Save Space Details'}
            </button>
          </div>
        </form>
      )}

      {/* 4-Column KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FBF9F5] border border-[#E4DFD5] rounded-lg p-5">
          <p className="text-xs text-[#6E685F] mb-1">Total Inventory</p>
          <p className="font-mono text-2xl font-medium text-[#1C1917] tabular-nums">
            {activeItems.length}
          </p>
        </div>
        <div className="bg-[#FBF9F5] border border-[#E4DFD5] rounded-lg p-5">
          <p className="text-xs text-[#6E685F] mb-1">Available to Claim</p>
          <p className="font-mono text-2xl font-medium text-[#14532D] tabular-nums">
            {availableCount}
          </p>
        </div>
        <div className="bg-[#FBF9F5] border border-[#E4DFD5] rounded-lg p-5">
          <p className="text-xs text-[#6E685F] mb-1">Claimed by Family</p>
          <p className="font-mono text-2xl font-medium text-[#78350F] tabular-nums">
            {claimedCount}
          </p>
        </div>
        <div className="bg-[#FBF9F5] border border-[#E4DFD5] rounded-lg p-5">
          <p className="text-xs text-[#6E685F] mb-1">Drafts / Hidden</p>
          <p className="font-mono text-2xl font-medium text-[#575148] tabular-nums">
            {archivedCount}
          </p>
        </div>
      </div>

      {/* Filter Toolbar + Owner Utilities */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex flex-wrap p-1 bg-[#F2EEE7] border border-[#E4DFD5] rounded-md self-start">
          {(['all', 'available', 'claimed', 'archived'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 text-xs font-medium rounded capitalize transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === status
                  ? 'bg-[#FBF9F5] text-[#1C1917] shadow-xs'
                  : 'text-[#6E685F] hover:text-[#1C1917]'
              }`}
            >
              {status === 'archived' ? 'Hidden' : status}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {activeItems.length > 0 && (
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#575148] hover:text-[#1C1917] border border-[#D6CEBE] rounded-md transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download CSV</span>
            </button>
          )}
        </div>
      </div>

      {/* Inventory Table / Empty State */}
      {filteredItems.length === 0 ? (
        <div className="border border-dashed border-[#CFC6B4] rounded-lg p-12 text-center space-y-3 bg-[#F5F2EB]/40">
          <h2 className="font-serif text-2xl font-medium text-[#1C1917]">
            {activeItems.length === 0
              ? 'No items in this space yet'
              : 'No items match this status filter'}
          </h2>
          <p className="text-sm text-[#575148] max-w-md mx-auto">
            {workspaceMode === 'estate'
              ? 'Upload photographs of estate antiques and home goods to populate Nonnie’s Closet.'
              : 'Upload photographs of furniture, ceramics, art, or home goods from your home to share with family.'}
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onOpenUpload(workspaceMode)}
              className="px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-md transition-colors cursor-pointer"
            >
              Upload First Piece
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-[#FBF9F5] border border-[#E4DFD5] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E4DFD5] bg-[#F5F2EB] text-xs font-medium text-[#6E685F]">
                  <th className="py-3 px-4">Piece</th>
                  <th className="py-3 px-4">Category &amp; Era</th>
                  <th className="py-3 px-4">Listed</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Claimed By</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4DFD5] text-sm">
                {filteredItems.map((item) => {
                  const isBusy = busyId === item.id;
                  return (
                    <tr key={item.id} className="hover:bg-[#F5F2EB]/50 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3.5">
                          <button
                            type="button"
                            onClick={() => onInspectItem(item)}
                            className="w-16 h-12 rounded bg-[#F2EEE7] border border-[#E4DFD5] overflow-hidden shrink-0 cursor-pointer"
                          >
                            <SafeImage
                              src={item.imageUrl}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                          </button>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onInspectItem(item)}
                              className="font-serif text-base font-semibold text-[#1C1917] hover:text-[#1E3A5F] text-left cursor-pointer truncate block max-w-[260px]"
                            >
                              {item.title}
                            </button>
                            <p className="text-xs text-[#6E685F] truncate max-w-[260px]">
                              {item.provenance || item.condition}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-xs text-[#575148]">
                        <span className="font-medium text-[#1C1917]">{item.category}</span>
                        {item.era && <span className="block text-[#6E685F]">{item.era}</span>}
                      </td>

                      <td className="py-3.5 px-4 font-mono text-xs text-[#6E685F] tabular-nums whitespace-nowrap">
                        {formatListingDate(item.createdAt)}
                      </td>

                      <td className="py-3.5 px-4 text-xs font-medium">
                        {item.status === 'available' && (
                          <span className="text-[#14532D]">Available</span>
                        )}
                        {item.status === 'claimed' && (
                          <span className="text-[#78350F]">Claimed</span>
                        )}
                        {item.status === 'archived' && (
                          <span className="text-[#6E685F]">Hidden</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-xs text-[#575148]">
                        {item.status === 'claimed' ? (
                          <div>
                            <span className="font-medium text-[#1C1917]">{item.claimedByName}</span>
                            {item.claimNote && (
                              <span className="block text-[#6E685F] truncate max-w-[200px]">
                                &ldquo;{item.claimNote}&rdquo;
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[#8C8478]">—</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onEditItem(item)}
                            title="Edit item"
                            className="p-2 text-[#575148] hover:text-[#1C1917] hover:bg-[#F2EEE7] rounded transition-colors cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>

                          {item.status === 'claimed' ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={async () => {
                                setBusyId(item.id);
                                try {
                                  await onReleaseClaim(item);
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              title="Release claim and return to available list"
                              className="p-2 text-[#1E3A5F] hover:bg-[#F2EEE7] rounded transition-colors cursor-pointer"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={async () => {
                                setBusyId(item.id);
                                try {
                                  await onToggleVisibility(item);
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              title={item.status === 'available' ? 'Hide from catalog' : 'Publish to catalog'}
                              className="p-2 text-[#575148] hover:text-[#1C1917] hover:bg-[#F2EEE7] rounded transition-colors cursor-pointer"
                            >
                              {item.status === 'available' ? (
                                <EyeOff className="w-4 h-4" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </button>
                          )}

                          {confirmDeleteId === item.id ? (
                            <div className="inline-flex items-center gap-1 bg-[#9A3412]/10 px-2 py-1 rounded">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={async () => {
                                  setBusyId(item.id);
                                  try {
                                    await onDeleteItem(item);
                                    setConfirmDeleteId(null);
                                  } finally {
                                    setBusyId(null);
                                  }
                                }}
                                className="text-xs font-medium text-[#9A3412] hover:underline cursor-pointer"
                              >
                                Confirm
                              </button>
                              <span className="text-[#8C8478]">·</span>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="text-xs text-[#575148] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              title="Remove listing"
                              aria-label={`Remove ${item.title}`}
                              className="p-2 text-[#575148] hover:text-[#9A3412] hover:bg-[#F2EEE7] rounded transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  );
}
