import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthModal, type AuthModalTab } from './components/AuthModal';
import { CatalogView } from './components/CatalogView';
import { FamilySpacesView } from './components/FamilySpacesView';
import { Header, type AppView } from './components/Header';
import { HeroLanding } from './components/HeroLanding';
import { ItemDetailModal } from './components/ItemDetailModal';
import { MyClaimsView } from './components/MyClaimsView';
import { MySpaceDashboard } from './components/MySpaceDashboard';
import { UploadItemModal } from './components/UploadItemModal';
import { VerifyEmailView } from './components/VerifyEmailView';
import { toTimestampMs } from './lib/dateUtils';
import {
  COLLECTIONS,
  claimItem,
  createItem,
  deleteItem,
  ensureUserRecords,
  mapItemRecord,
  mapProfileRecord,
  releaseClaim,
  toggleItemVisibility,
  updateItemDetails,
  updateMemberProfile,
} from './lib/itemsService';
import { pb, testPocketBaseConnection, toAppUser } from './lib/pocketbase';
import {
  formatPocketBaseAuthError,
  handlePocketBaseError,
  OperationType,
} from './lib/pocketbaseErrors';
import {
  BLUEPRINT_LIMITS,
  ESTATE_OWNER_EMAIL,
  type AppUser,
  type HeirloomItem,
  type ItemFormInput,
  type MemberProfile,
  type SpaceType,
} from './types/heirloom';

function sortItemsDesc(items: HeirloomItem[]): HeirloomItem[] {
  return [...items].sort((a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt));
}

function applyItemRealtimeEvent(
  list: HeirloomItem[],
  action: string,
  item: HeirloomItem,
  predicate: (candidate: HeirloomItem) => boolean
): HeirloomItem[] {
  const without = list.filter((existing) => existing.id !== item.id);
  if (action === 'delete' || !predicate(item)) {
    return without;
  }
  return sortItemsDesc([item, ...without]);
}

export default function App() {
  const [user, setUser] = useState<AppUser | null>(null);
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<AuthModalTab>('signin');

  const [isAdmin, setIsAdmin] = useState(false);
  const [myProfile, setMyProfile] = useState<MemberProfile | null>(null);
  const [memberProfiles, setMemberProfiles] = useState<MemberProfile[]>([]);

  const [availableItems, setAvailableItems] = useState<HeirloomItem[]>([]);
  const [previewItems, setPreviewItems] = useState<HeirloomItem[]>([]);
  const [previewLoading, setPreviewLoading] = useState(true);
  const [personalItems, setPersonalItems] = useState<HeirloomItem[]>([]);
  const [claimedItems, setClaimedItems] = useState<HeirloomItem[]>([]);
  const [estateItems, setEstateItems] = useState<HeirloomItem[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);

  const [activeView, setActiveView] = useState<AppView>('catalog');
  const [selectedItem, setSelectedItem] = useState<HeirloomItem | null>(null);

  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadDefaultSpace, setUploadDefaultSpace] = useState<SpaceType>('personal');
  const [editingItem, setEditingItem] = useState<HeirloomItem | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    void testPocketBaseConnection();
  }, []);

  // Load user-provided available inventory for the signed-out landing page preview
  useEffect(() => {
    if (!authReady || user) return;
    let cancelled = false;
    setPreviewLoading(true);

    pb.collection(COLLECTIONS.ITEMS)
      .getFullList({
        filter: pb.filter('status = {:status}', { status: 'available' }),
      })
      .then((records) => {
        if (!cancelled) {
          setPreviewItems(sortItemsDesc(records.map(mapItemRecord)));
        }
      })
      .catch((err) => {
        console.error('Preview fetch error:', err);
      })
      .finally(() => {
        if (!cancelled) {
          setPreviewLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const initializeAuthenticatedMember = useCallback(async (activeUser: AppUser) => {
    try {
      let adminFlag =
        Boolean(activeUser.verified) &&
        (activeUser.email === ESTATE_OWNER_EMAIL || activeUser.isAdmin === true);

      if (!adminFlag && activeUser.verified) {
        try {
          await pb
            .collection(COLLECTIONS.ADMINS)
            .getFirstListItem(pb.filter('uid = {:uid}', { uid: activeUser.id }));
          adminFlag = true;
        } catch {
          adminFlag = false;
        }
      }

      setIsAdmin(adminFlag);
      const profile = await ensureUserRecords(activeUser, adminFlag);
      setMyProfile(profile);
    } catch (err) {
      console.error('Initialization error:', err);
    }
  }, []);

  useEffect(() => {
    let active = true;
    let initializedVerifiedUserId: string | null = null;

    const syncAuthState = async (nextUser: AppUser | null) => {
      if (!active) return;
      setUser(nextUser);
      if (!nextUser) {
        initializedVerifiedUserId = null;
        setIsEmailVerified(false);
        setIsAdmin(false);
        setMyProfile(null);
        setAvailableItems([]);
        setPersonalItems([]);
        setClaimedItems([]);
        setEstateItems([]);
        setMemberProfiles([]);
        setCatalogLoading(false);
        setAuthReady(true);
        return;
      }

      const verified = Boolean(nextUser.verified);
      setIsEmailVerified(verified);

      if (verified) {
        if (initializedVerifiedUserId !== nextUser.id) {
          initializedVerifiedUserId = nextUser.id;
          await initializeAuthenticatedMember(nextUser);
        }
      } else {
        initializedVerifiedUserId = null;
        setCatalogLoading(false);
      }
      if (active) {
        setAuthReady(true);
      }
    };

    let initialHydrationDone = false;
    const unsub = pb.authStore.onChange((_token, record) => {
      if (!initialHydrationDone) return;
      void syncAuthState(pb.authStore.isValid ? toAppUser(record) : null);
    });

    const hydrateAuth = async () => {
      if (pb.authStore.isValid) {
        try {
          const authData = await pb.collection(COLLECTIONS.USERS).authRefresh();
          await syncAuthState(toAppUser(authData.record));
        } catch {
          pb.authStore.clear();
          await syncAuthState(null);
        }
      } else {
        await syncAuthState(null);
      }
    };

    void hydrateAuth().finally(() => {
      initialHydrationDone = true;
    });

    return () => {
      active = false;
      unsub();
    };
  }, [initializeAuthenticatedMember]);

  const userId = user?.id ?? null;

  // Fetch initial collections and attach PocketBase realtime subscriptions only when authenticated AND email-verified
  useEffect(() => {
    if (!authReady || !userId || !isEmailVerified) return;

    let cancelled = false;
    let unsubItems: (() => Promise<void>) | null = null;
    let unsubProfiles: (() => Promise<void>) | null = null;
    setCatalogLoading(true);

    const loadInitialData = async () => {
      try {
        const [availableRecs, personalRecs, claimedRecs, profileRecs, estateRecs] =
          await Promise.all([
            pb.collection(COLLECTIONS.ITEMS).getFullList({
              filter: pb.filter('status = {:status}', { status: 'available' }),
            }),
            pb.collection(COLLECTIONS.ITEMS).getFullList({
              filter: pb.filter('ownerId = {:uid}', { uid: userId }),
            }),
            pb.collection(COLLECTIONS.ITEMS).getFullList({
              filter: pb.filter('claimedByUid = {:uid}', { uid: userId }),
            }),
            pb.collection(COLLECTIONS.MEMBER_PROFILES).getFullList({
              filter: pb.filter('visibility = {:visibility}', { visibility: 'family' }),
            }),
            isAdmin
              ? pb.collection(COLLECTIONS.ITEMS).getFullList({
                  filter: pb.filter('spaceType = {:spaceType}', { spaceType: 'estate' }),
                })
              : Promise.resolve([]),
          ]);

        if (cancelled) return;

        setAvailableItems(sortItemsDesc(availableRecs.map(mapItemRecord)));
        setPersonalItems(sortItemsDesc(personalRecs.map(mapItemRecord)));
        setClaimedItems(sortItemsDesc(claimedRecs.map(mapItemRecord)));

        const profiles = profileRecs
          .map(mapProfileRecord)
          .sort((a, b) => a.displayName.localeCompare(b.displayName));
        setMemberProfiles(profiles);
        const mine = profiles.find((p) => p.uid === userId);
        if (mine) setMyProfile(mine);

        if (isAdmin) {
          setEstateItems(sortItemsDesc(estateRecs.map(mapItemRecord)));
        }
      } catch (err) {
        if (!cancelled) {
          handlePocketBaseError(err, OperationType.LIST, COLLECTIONS.ITEMS);
        }
      } finally {
        if (!cancelled) {
          setCatalogLoading(false);
        }
      }
    };

    void loadInitialData().catch(() => {});

    pb.collection(COLLECTIONS.ITEMS)
      .subscribe('*', (event) => {
        if (cancelled) return;
        const item = mapItemRecord(event.record);
        const action = event.action;

        setAvailableItems((prev) =>
          applyItemRealtimeEvent(prev, action, item, (i) => i.status === 'available')
        );
        setPersonalItems((prev) =>
          applyItemRealtimeEvent(prev, action, item, (i) => i.ownerId === userId)
        );
        setClaimedItems((prev) =>
          applyItemRealtimeEvent(prev, action, item, (i) => i.claimedByUid === userId)
        );
        if (isAdmin) {
          setEstateItems((prev) =>
            applyItemRealtimeEvent(prev, action, item, (i) => i.spaceType === 'estate')
          );
        }
      })
      .then((unsub) => {
        if (cancelled) {
          void unsub();
        } else {
          unsubItems = unsub;
        }
      })
      .catch((err) => {
        console.error('PocketBase items realtime subscription error:', err);
      });

    pb.collection(COLLECTIONS.MEMBER_PROFILES)
      .subscribe('*', (event) => {
        if (cancelled) return;
        const profile = mapProfileRecord(event.record);
        const action = event.action;

        setMemberProfiles((prev) => {
          const without = prev.filter((p) => p.id !== profile.id && p.uid !== profile.uid);
          if (action === 'delete' || profile.visibility !== 'family') {
            return without;
          }
          return [...without, profile].sort((a, b) => a.displayName.localeCompare(b.displayName));
        });

        if (profile.uid === userId && action !== 'delete') {
          setMyProfile(profile);
        }
      })
      .then((unsub) => {
        if (cancelled) {
          void unsub();
        } else {
          unsubProfiles = unsub;
        }
      })
      .catch((err) => {
        console.error('PocketBase memberProfiles realtime subscription error:', err);
      });

    return () => {
      cancelled = true;
      if (unsubItems) void unsubItems();
      if (unsubProfiles) void unsubProfiles();
    };
  }, [authReady, userId, isEmailVerified, isAdmin]);

  // Keep open detail modal synced with real-time item updates
  const liveSelectedItem = useMemo(() => {
    if (!selectedItem) return null;
    const allKnown = [...availableItems, ...personalItems, ...claimedItems, ...estateItems];
    return allKnown.find((i) => i.id === selectedItem.id) || selectedItem;
  }, [selectedItem, availableItems, personalItems, claimedItems, estateItems]);

  const handleOpenAuthModal = (tab: AuthModalTab) => {
    setAuthError(null);
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  };

  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const authData = await pb.collection(COLLECTIONS.USERS).authWithOAuth2({
        provider: 'google',
      });
      if (authData.meta?.name && !authData.record.name) {
        try {
          await pb.collection(COLLECTIONS.USERS).update(authData.record.id, {
            name: String(authData.meta.name).slice(0, BLUEPRINT_LIMITS.OWNER_NAME_MAX),
          });
        } catch {
          // Non-fatal if users update rule restricts updating name
        }
      }
    } catch (err) {
      const message = formatPocketBaseAuthError(err);
      setAuthError(message);
      throw new Error(message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailSignIn = async (email: string, password: string) => {
    setAuthError(null);
    try {
      await pb.collection(COLLECTIONS.USERS).authWithPassword(email, password);
    } catch (err) {
      throw new Error(formatPocketBaseAuthError(err));
    }
  };

  const handleEmailSignUp = async (name: string, email: string, password: string) => {
    setAuthError(null);
    try {
      await pb.collection(COLLECTIONS.USERS).create({
        email,
        password,
        passwordConfirm: password,
        name,
        emailVisibility: false,
      });
      await pb.collection(COLLECTIONS.USERS).requestVerification(email);
      try {
        await pb.collection(COLLECTIONS.USERS).authWithPassword(email, password);
      } catch {
        // If PocketBase collection enforces "Only verified" on login, user verifies via email first
      }
      showToast(`Account created! Please check ${email} to verify your address.`);
    } catch (err) {
      throw new Error(formatPocketBaseAuthError(err));
    }
  };

  const handleResetPassword = async (email: string) => {
    try {
      await pb.collection(COLLECTIONS.USERS).requestPasswordReset(email);
    } catch (err) {
      throw new Error(formatPocketBaseAuthError(err));
    }
  };

  const handleRefreshVerification = async (): Promise<boolean> => {
    if (!pb.authStore.isValid) return false;
    const authData = await pb.collection(COLLECTIONS.USERS).authRefresh();
    const refreshedUser = toAppUser(authData.record);
    if (refreshedUser?.verified) {
      showToast("Email verified — welcome to Nonnie's Closet.");
      return true;
    }
    return false;
  };

  const handleResendVerification = async () => {
    if (!user?.email) return;
    await pb.collection(COLLECTIONS.USERS).requestVerification(user.email);
  };

  const handleSignOut = async () => {
    pb.authStore.clear();
    setActiveView('catalog');
    setSelectedItem(null);
    setUploadModalOpen(false);
  };

  const currentDisplayName =
    myProfile?.displayName || user?.name || user?.email?.split('@')[0] || 'Family Member';

  const handleOpenUpload = (preferredSpace?: SpaceType) => {
    setEditingItem(null);
    setUploadDefaultSpace(preferredSpace ?? (isAdmin ? 'estate' : 'personal'));
    setUploadModalOpen(true);
  };

  const handleEditItem = (item: HeirloomItem) => {
    setEditingItem(item);
    setUploadDefaultSpace(item.spaceType);
    setUploadModalOpen(true);
  };

  const handleUploadSubmit = async (
    input: ItemFormInput,
    spaceType: SpaceType,
    existing: HeirloomItem | null
  ) => {
    if (!user) return;
    if (existing) {
      const nextOwnerName =
        existing.ownerId === user.id ? currentDisplayName : existing.ownerName;
      await updateItemDetails(
        existing.id,
        existing.status,
        input,
        nextOwnerName,
        existing.ownerId
      );
      showToast(`Updated "${input.title}".`);
    } else {
      await createItem(input, spaceType, user, currentDisplayName);
      showToast(`Added "${input.title}" to Nonnie's Closet.`);
    }
  };

  const handleClaim = async (item: HeirloomItem, note: string) => {
    if (!user) return;
    await claimItem(item.id, user, currentDisplayName, note);
    setSelectedItem(null);
    showToast(`Claimed "${item.title}". It has been moved to My Claims.`);
  };

  const handleRelease = async (item: HeirloomItem) => {
    await releaseClaim(item.id);
    setSelectedItem(null);
    showToast(`Released "${item.title}" back to the available family catalog.`);
  };

  const handleToggleVisibility = async (item: HeirloomItem) => {
    const nextStatus = item.status === 'available' ? 'archived' : 'available';
    await toggleItemVisibility(item.id, nextStatus);
    showToast(
      nextStatus === 'available'
        ? `"${item.title}" is now visible in the family catalog.`
        : `"${item.title}" is now hidden as a draft.`
    );
  };

  const handleDeleteItem = async (item: HeirloomItem) => {
    await deleteItem(item.id);
    setSelectedItem((prev) => (prev?.id === item.id ? null : prev));
    setEditingItem((prev) => {
      if (prev?.id === item.id) {
        setUploadModalOpen(false);
        return null;
      }
      return prev;
    });
    showToast(`Removed "${item.title}" from the catalog and database.`);
  };

  const handleSaveProfile = async (updates: {
    displayName: string;
    spaceTitle: string;
    spaceDescription: string;
  }) => {
    if (!user) return;
    const updated = await updateMemberProfile(user.id, updates, myProfile?.id);
    setMyProfile(updated);
    showToast('Updated your personal space details.');
  };

  const isVerifiedSignedIn = Boolean(user && isEmailVerified);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-[#1C1917]">
      <Header
        user={isVerifiedSignedIn ? user : null}
        activeView={activeView}
        onNavigate={setActiveView}
        onOpenUpload={() => handleOpenUpload()}
        onSignIn={() => handleOpenAuthModal('signin')}
        onSignOut={handleSignOut}
        claimCount={claimedItems.length}
      />

      <div className="flex-1">
        {!authReady ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-8 py-20 text-center">
            <p className="font-serif text-xl text-[#575148]">Opening Nonnie&apos;s Closet...</p>
          </div>
        ) : !user ? (
          <HeroLanding
            previewItems={previewItems}
            previewLoading={previewLoading}
            onGoogleSignIn={() => void handleGoogleSignIn().catch(() => {})}
            onOpenAuthModal={handleOpenAuthModal}
            authLoading={authLoading}
            authError={authError}
          />
        ) : !isEmailVerified ? (
          <VerifyEmailView
            user={user}
            onRefreshVerification={handleRefreshVerification}
            onResendEmail={handleResendVerification}
            onSignOut={handleSignOut}
          />
        ) : activeView === 'catalog' ? (
          <CatalogView
            items={availableItems}
            loading={catalogLoading}
            currentUserId={user.id}
            onSelectItem={setSelectedItem}
            onOpenUpload={() => handleOpenUpload('personal')}
          />
        ) : activeView === 'spaces' ? (
          <FamilySpacesView
            profiles={memberProfiles}
            availableItems={availableItems}
            currentUserId={user.id}
            onSelectItem={setSelectedItem}
            onOpenMySpace={() => setActiveView('myspace')}
          />
        ) : activeView === 'claims' ? (
          <MyClaimsView
            claimedItems={claimedItems}
            onInspect={setSelectedItem}
            onRelease={handleRelease}
            onBrowseCatalog={() => setActiveView('catalog')}
          />
        ) : (
          <MySpaceDashboard
            profile={myProfile}
            personalItems={personalItems}
            estateItems={estateItems}
            isAdmin={isAdmin}
            onSaveProfile={handleSaveProfile}
            onOpenUpload={handleOpenUpload}
            onEditItem={handleEditItem}
            onInspectItem={setSelectedItem}
            onToggleVisibility={handleToggleVisibility}
            onReleaseClaim={handleRelease}
            onDeleteItem={handleDeleteItem}
          />
        )}
      </div>

      <footer className="border-t border-[#E4DFD5] py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#6E685F]">
          <span>Nonnie&apos;s Closet · A Family Exchange Registry</span>
          {isVerifiedSignedIn && (
            <span>
              Signed in as {currentDisplayName}
              {isAdmin ? ' · Estate Owner' : ''}
            </span>
          )}
        </div>
      </footer>

      <AuthModal
        isOpen={authModalOpen}
        initialTab={authModalTab}
        onClose={() => setAuthModalOpen(false)}
        onGoogleSignIn={handleGoogleSignIn}
        onEmailSignIn={handleEmailSignIn}
        onEmailSignUp={handleEmailSignUp}
        onResetPassword={handleResetPassword}
      />

      <ItemDetailModal
        item={liveSelectedItem}
        currentUserId={user?.id || ''}
        isAdmin={isAdmin}
        onClose={() => setSelectedItem(null)}
        onClaim={handleClaim}
        onRelease={handleRelease}
        onEdit={handleEditItem}
        onDelete={handleDeleteItem}
      />

      <UploadItemModal
        isOpen={uploadModalOpen}
        isAdmin={isAdmin}
        defaultSpaceType={uploadDefaultSpace}
        editingItem={editingItem}
        onClose={() => {
          setUploadModalOpen(false);
          setEditingItem(null);
        }}
        onSubmit={handleUploadSubmit}
        onDelete={handleDeleteItem}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-[#1C1917] text-[#FBF9F5] text-sm px-4 py-3 rounded-md shadow-lg border border-[#44403C] max-w-sm"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
