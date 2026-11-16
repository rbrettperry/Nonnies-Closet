import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { HeirloomItem, MemberProfile } from '../types/heirloom';
import { ItemCard } from './ItemCard';

interface FamilySpacesViewProps {
  profiles: MemberProfile[];
  availableItems: HeirloomItem[];
  currentUserId: string;
  onSelectItem: (item: HeirloomItem) => void;
  onOpenMySpace: () => void;
}

export function FamilySpacesView({
  profiles,
  availableItems,
  currentUserId,
  onSelectItem,
  onOpenMySpace,
}: FamilySpacesViewProps) {
  const [selectedSpaceUid, setSelectedSpaceUid] = useState<string | null>(null);

  const selectedProfile = profiles.find((p) => p.uid === selectedSpaceUid) || null;
  const spaceItems = selectedProfile
    ? availableItems.filter((item) => item.ownerId === selectedProfile.uid)
    : [];

  if (selectedProfile) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-10 space-y-8">
        <div>
          <button
            type="button"
            onClick={() => setSelectedSpaceUid(null)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#575148] hover:text-[#1C1917] mb-4 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to All Family Spaces</span>
          </button>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E4DFD5]">
            <div>
              <p className="text-xs text-[#6E685F] mb-1">
                {selectedProfile.displayName} · {selectedProfile.roleLabel}
              </p>
              <h1 className="font-serif text-4xl font-medium text-[#1C1917]">
                {selectedProfile.spaceTitle}
              </h1>
              {selectedProfile.spaceDescription && (
                <p className="text-sm text-[#575148] max-w-2xl mt-2 leading-relaxed">
                  {selectedProfile.spaceDescription}
                </p>
              )}
            </div>
            <p className="font-mono text-xs text-[#6E685F] tabular-nums shrink-0">
              {spaceItems.length} available {spaceItems.length === 1 ? 'piece' : 'pieces'}
            </p>
          </div>
        </div>

        {spaceItems.length === 0 ? (
          <div className="border border-dashed border-[#CFC6B4] rounded-lg p-12 text-center bg-[#F5F2EB]/40">
            <h2 className="font-serif text-2xl font-medium text-[#1C1917] mb-2">
              No available pieces in this space right now
            </h2>
            <p className="text-sm text-[#575148]">
              All listed pieces from {selectedProfile.displayName} have either been claimed or are
              currently saved as drafts.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {spaceItems.map((item) => (
              <ItemCard
                key={item.id}
                item={item}
                onSelect={onSelectItem}
                currentUserId={currentUserId}
              />
            ))}
          </div>
        )}
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E4DFD5]">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-[#6E685F] mb-1.5">
            Member Collections
          </p>
          <h1 className="font-serif text-4xl font-medium text-[#1C1917]">Family Spaces</h1>
        </div>
        <button
          type="button"
          onClick={onOpenMySpace}
          className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-md transition-colors self-start sm:self-auto cursor-pointer whitespace-nowrap"
        >
          Manage My Space
        </button>
      </div>

      {profiles.length === 0 ? (
        <div className="border border-dashed border-[#CFC6B4] rounded-lg p-12 text-center bg-[#F5F2EB]/40">
          <p className="text-sm text-[#575148]">
            Family spaces appear here automatically as relatives sign in and share their items.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {profiles.map((member) => {
            const count = availableItems.filter((item) => item.ownerId === member.uid).length;
            const isSelf = member.uid === currentUserId;
            return (
              <article
                key={member.uid}
                className="bg-[#FBF9F5] border border-[#E4DFD5] rounded-lg p-6 flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#6E685F] mb-2">
                    <span>{member.displayName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{member.roleLabel}</span>
                    {isSelf && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#1E3A5F] font-medium">You</span>
                      </>
                    )}
                  </div>
                  <h2 className="font-serif text-2xl font-semibold text-[#1C1917] mb-2">
                    {member.spaceTitle}
                  </h2>
                  <p className="text-sm text-[#575148] leading-relaxed line-clamp-3">
                    {member.spaceDescription}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#E4DFD5] flex items-center justify-between">
                  <span className="font-mono text-xs text-[#6E685F] tabular-nums">
                    {count} available {count === 1 ? 'piece' : 'pieces'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedSpaceUid(member.uid)}
                    className="text-xs font-medium text-[#1E3A5F] hover:underline cursor-pointer"
                  >
                    Browse Space
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
