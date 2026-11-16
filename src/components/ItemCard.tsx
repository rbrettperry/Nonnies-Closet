import { formatListingDate } from '../lib/dateUtils';
import type { HeirloomItem } from '../types/heirloom';
import { SafeImage } from './SafeImage';

interface ItemCardProps {
  item: HeirloomItem;
  onSelect: (item: HeirloomItem) => void;
  currentUserId: string;
}

export function ItemCard({ item, onSelect, currentUserId }: ItemCardProps) {
  const isOwner = item.ownerId === currentUserId;
  const originLabel =
    item.spaceType === 'estate'
      ? 'Estate Collection'
      : isOwner
        ? 'Your Personal Space'
        : `${item.ownerName}'s Space`;

  return (
    <article className="group bg-[#FBF9F5] border border-[#E4DFD5] rounded-lg overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-sm">
      <button
        type="button"
        onClick={() => onSelect(item)}
        className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1E3A5F] cursor-pointer"
      >
        <div className="aspect-[4/3] bg-[#F2EEE7] overflow-hidden">
          <SafeImage
            src={item.imageUrl}
            alt={item.title}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        </div>
      </button>

      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-[#6E685F] mb-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <span className="shrink-0">{item.category}</span>
              {item.era && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{item.era}</span>
                </>
              )}
            </div>
            <span className="font-mono text-[11px] tabular-nums shrink-0">
              Listed {formatListingDate(item.createdAt)}
            </span>
          </div>

          <h3 className="font-serif text-xl font-semibold text-[#1C1917] leading-snug mb-2">
            <button
              type="button"
              onClick={() => onSelect(item)}
              className="text-left hover:text-[#1E3A5F] transition-colors cursor-pointer"
            >
              {item.title}
            </button>
          </h3>

          {item.description && (
            <p className="text-sm text-[#575148] line-clamp-2 leading-relaxed mb-3">
              {item.description}
            </p>
          )}
        </div>

        <div className="pt-3 mt-2 border-t border-[#E4DFD5] flex items-center justify-between gap-3">
          <div className="text-xs text-[#6E685F] truncate">
            <span>{originLabel}</span>
            <span aria-hidden="true" className="mx-1.5">
              ·
            </span>
            <span>{item.condition}</span>
          </div>

          <button
            type="button"
            onClick={() => onSelect(item)}
            className="text-xs font-medium text-[#1E3A5F] hover:text-[#162C49] hover:underline whitespace-nowrap shrink-0 cursor-pointer py-1"
          >
            Inspect &amp; Claim
          </button>
        </div>
      </div>
    </article>
  );
}
