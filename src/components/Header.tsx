import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { AppUser } from '../types/heirloom';

export type AppView = 'catalog' | 'spaces' | 'claims' | 'myspace';

interface HeaderProps {
  user: AppUser | null;
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onOpenUpload: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  claimCount: number;
}

export function Header({
  user,
  activeView,
  onNavigate,
  onOpenUpload,
  onSignIn,
  onSignOut,
  claimCount,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (view: AppView) => {
    onNavigate(view);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 bg-[#FBF9F5]/95 backdrop-blur-sm border-b border-[#E4DFD5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleNav('catalog')}
          className="font-serif text-[41px] font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E3A5F] rounded-sm"
        >
          Nonnie&apos;s Closet
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        {user ? (
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#575148]"
          >
            <button
              type="button"
              onClick={() => handleNav('catalog')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                activeView === 'catalog'
                  ? 'border-[#1E3A5F] text-[#1C1917]'
                  : 'border-transparent hover:text-[#1C1917]'
              }`}
            >
              Catalog
            </button>
            <button
              type="button"
              onClick={() => handleNav('spaces')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                activeView === 'spaces'
                  ? 'border-[#1E3A5F] text-[#1C1917]'
                  : 'border-transparent hover:text-[#1C1917]'
              }`}
            >
              Family Spaces
            </button>
            <button
              type="button"
              onClick={() => handleNav('claims')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                activeView === 'claims'
                  ? 'border-[#1E3A5F] text-[#1C1917]'
                  : 'border-transparent hover:text-[#1C1917]'
              }`}
            >
              My Claims{claimCount > 0 ? ` (${claimCount})` : ''}
            </button>
            <button
              type="button"
              onClick={() => handleNav('myspace')}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                activeView === 'myspace'
                  ? 'border-[#1E3A5F] text-[#1C1917]'
                  : 'border-transparent hover:text-[#1C1917]'
              }`}
            >
              My Space
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent text-[#6E685F] hover:text-[#1C1917] transition-colors cursor-pointer"
            >
              Sign Out
            </button>
          </nav>
        ) : (
          <nav
            aria-label="Preview navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#575148]"
          >
            <a
              href="#featured-collection"
              className="whitespace-nowrap shrink-0 py-1 hover:text-[#1C1917] transition-colors"
            >
              Featured Items
            </a>
            <a
              href="#how-it-works"
              className="whitespace-nowrap shrink-0 py-1 hover:text-[#1C1917] transition-colors"
            >
              How It Works
            </a>
            <a
              href="#family-spaces-info"
              className="whitespace-nowrap shrink-0 py-1 hover:text-[#1C1917] transition-colors"
            >
              Personal Spaces
            </a>
            <a
              href="#archive-notes"
              className="whitespace-nowrap shrink-0 py-1 hover:text-[#1C1917] transition-colors"
            >
              Conditions
            </a>
          </nav>
        )}

        {/* Zone 3: 1 primary action + mobile menu toggle */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onOpenUpload}
              className="px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1E3A5F]"
            >
              Upload Item
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="px-4 py-2 text-sm font-medium text-white bg-[#1E3A5F] hover:bg-[#162C49] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#1E3A5F]"
            >
              Sign In
            </button>
          )}

          {user && (
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden p-2 text-[#1C1917] hover:bg-[#F2EEE7] rounded-md transition-colors cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          )}
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {user && mobileOpen && (
        <div className="md:hidden border-t border-[#E4DFD5] bg-[#FBF9F5] px-4 py-3 space-y-1">
          <button
            type="button"
            onClick={() => handleNav('catalog')}
            className={`w-full text-left px-3 py-2.5 text-sm font-medium rounded-md ${
              activeView === 'catalog' ? 'bg-[#F2EEE7] text-[#1C1917]' : 'text-[#575148]'
            }`}
          >
            Catalog
          </button>
          <button
            type="button"
            onClick={() => handleNav('spaces')}
            className={`w-full text-left px-3 py-2.5 text-sm font-medium rounded-md ${
              activeView === 'spaces' ? 'bg-[#F2EEE7] text-[#1C1917]' : 'text-[#575148]'
            }`}
          >
            Family Spaces
          </button>
          <button
            type="button"
            onClick={() => handleNav('claims')}
            className={`w-full text-left px-3 py-2.5 text-sm font-medium rounded-md ${
              activeView === 'claims' ? 'bg-[#F2EEE7] text-[#1C1917]' : 'text-[#575148]'
            }`}
          >
            My Claims{claimCount > 0 ? ` (${claimCount})` : ''}
          </button>
          <button
            type="button"
            onClick={() => handleNav('myspace')}
            className={`w-full text-left px-3 py-2.5 text-sm font-medium rounded-md ${
              activeView === 'myspace' ? 'bg-[#F2EEE7] text-[#1C1917]' : 'text-[#575148]'
            }`}
          >
            My Space
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onSignOut();
            }}
            className="w-full text-left px-3 py-2.5 text-sm font-medium text-[#6E685F] hover:text-[#1C1917] rounded-md"
          >
            Sign Out
          </button>
        </div>
      )}
    </header>
  );
}
