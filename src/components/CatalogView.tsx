import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { ITEM_CATEGORIES, type HeirloomItem, type ItemCategory } from '../types/heirloom';
import { ItemCard } from './ItemCard';

interface CatalogViewProps {
  items: HeirloomItem[];
  loading: boolean;
  currentUserId: string;
  onSelectItem: (item: HeirloomItem) => void;
  onOpenUpload: () => void;
}

export function CatalogView({
  items,
  loading,
  currentUserId,
  onSelectItem,
  onOpenUpload,
}: CatalogViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | ItemCategory>('All');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'estate' | 'personal'>('all');

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (sourceFilter !== 'all' && item.spaceType !== sourceFilter) return false;
      if (q) {
        const haystack = `${item.title} ${item.description} ${item.era} ${item.provenance} ${item.ownerName}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [items, searchQuery, selectedCategory, sourceFilter]);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-8 py-10 space-y-8">
      {/* Editorial Catalog Heading */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#E4DFD5]">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-[#6E685F] mb-1.5">
            Available Family Inventory
          </p>
          <h1 className="font-serif text-4xl font-medium text-[#1C1917] text-balance">
            Antiques &amp; Home Goods
          </h1>
          <p className="text-sm text-[#575148] mt-2 max-w-2xl">
            Select any available piece to inspect conditions and measurements. Once claimed, it is
            reserved for your household and removed from the open family catalog.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <span className="font-mono text-xs text-[#6E685F] tabular-nums">
            {items.length} {items.length === 1 ? 'piece' : 'pieces'} available
          </span>
        </div>
      </div>

      {/* Workspace Filter & Search Toolbar */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#8C8478] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title, era, room, or family member..."
              aria-label="Search available items"
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#D6CEBE] rounded-md text-[#1C1917] placeholder:text-[#9C9488] focus:outline-none focus:ring-2 focus:ring-[#1E3A5F]"
            />
          </div>

          {/* Source Segmented Filter */}
          <div className="inline-flex p-1 bg-[#F2EEE7] border border-[#E4DFD5] rounded-md self-start md:self-auto">
            {(
              [
                { id: 'all', label: 'All Collections' },
                { id: 'estate', label: 'Estate Collection' },
                { id: 'personal', label: 'Family Spaces' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSourceFilter(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  sourceFilter === opt.id
                    ? 'bg-[#FBF9F5] text-[#1C1917] shadow-xs'
                    : 'text-[#6E685F] hover:text-[#1C1917]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('All')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              selectedCategory === 'All'
                ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                : 'bg-[#FBF9F5] text-[#575148] border-[#E4DFD5] hover:border-[#CFC6B4] hover:text-[#1C1917]'
            }`}
          >
            All Categories
          </button>
          {ITEM_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedCategory === category
                  ? 'bg-[#1E3A5F] text-white border-[#1E3A5F]'
                  : 'bg-[#FBF9F5] text-[#575148] border-[#E4DFD5] hover:border-[#CFC6B4] hover:text-[#1C1917]'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {/* Catalog Grid */}
      {loading ? (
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
      ) : filteredItems.length === 0 ? (
        <div className="border border-dashed border-[#CFC6B4] rounded-lg p-12 text-center space-y-3 bg-[#F5F2EB]/40">
          <h2 className="font-serif text-2xl font-medium text-[#1C1917]">
            {items.length === 0
              ? 'All pieces have been claimed or none are listed yet'
              : 'No available pieces match your filters'}
          </h2>
          <p className="text-sm text-[#575148] max-w-md mx-auto">
            {items.length === 0
              ? 'Upload an antique or home good to your personal space, or invite the estate custodian to add new pieces.'
              : 'Try clearing your search or switching category filters to see other available items.'}
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            {items.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                  setSourceFilter('all');
                }}
                className="px-4 py-2 text-sm font-medium text-[#1C1917] bg-[#F2EEE7] hover:bg-[#E8E2D6] border border-[#D6CEBE] rounded-md cursor-pointer"
              >
                Reset Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenUpload}
                className="px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-md cursor-pointer"
              >
                Upload an Item
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredItems.map((item) => (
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
