import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  where,
  type QuerySnapshot,
} from 'firebase/firestore';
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
import { auth, db, googleProvider, testFirestoreConnection } from './lib/firebase';
import { handleFirestoreError, OperationType } from './lib/firestoreErrors';
import {
  claimItem,
  createItem,
  deleteItem,
  ensureUserRecords,
  releaseClaim,
  toggleItemVisibility,
  updateItemDetails,
  updateMemberProfile,
} from './lib/itemsService';
import {
  ESTATE_OWNER_EMAIL,
  type HeirloomItem,
  type ItemFormInput,
  type MemberProfile,
  type SpaceType,
} from './types/heirloom';

function sortItemsDesc(snapshot: QuerySnapshot): HeirloomItem[] {
  const list = snapshot.docs.map((d) => d.data() as HeirloomItem);
  return list.sort((a, b) => {
    const aMs = a.createdAt?.toMillis?.() ?? 0;
    const bMs = b.createdAt?.toMillis?.() ?? 0;
    return bMs - aMs;
  });
}

function formatAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in Firebase Authentication. Enable the Email/Password provider in Firebase Console, or sign in with Google.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Switch to Sign In to access it.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Please choose a stronger password (at least 6 characters).';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please check your details or reset your password.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in window was closed before completing.';
    default:
      return error instanceof Error ? error.message : 'Unable to authenticate right now.';
  }
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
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
    void testFirestoreConnection();
  }, []);

  // Load user-provided available inventory for the signed-out landing page preview
  useEffect(() => {
    if (!authReady || user) return;
    let cancelled = false;
    setPreviewLoading(true);

    getDocs(query(collection(db, 'items'), where('status', '==', 'available')))
      .then((snap) => {
        if (!cancelled) {
          setPreviewItems(sortItemsDesc(snap));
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

  const initializeAuthenticatedMember = useCallback(async (activeUser: User) => {
    setCatalogLoading(true);
    try {
      let adminFlag =
        Boolean(activeUser.emailVerified) && activeUser.email === ESTATE_OWNER_EMAIL;

      if (!adminFlag && activeUser.emailVerified) {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', activeUser.uid));
          adminFlag = adminSnap.exists();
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
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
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

      const verified = Boolean(nextUser.emailVerified);
      setIsEmailVerified(verified);

      if (verified) {
        await initializeAuthenticatedMember(nextUser);
      } else {
        setCatalogLoading(false);
      }
      setAuthReady(true);
    });

    return () => unsub();
  }, [initializeAuthenticatedMember]);

  // Attach Firestore listeners only when authenticated AND email-verified
  useEffect(() => {
    if (!authReady || !user || !isEmailVerified) return;

    const itemsCol = collection(db, 'items');
    const profilesCol = collection(db, 'memberProfiles');

    const unsubAvailable = onSnapshot(
      query(itemsCol, where('status', '==', 'available')),
      (snap) => {
        setAvailableItems(sortItemsDesc(snap));
        setCatalogLoading(false);
      },
      (err) => {
        setCatalogLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'items');
      }
    );

    const unsubPersonal = onSnapshot(
      query(itemsCol, where('ownerId', '==', user.uid)),
      (snap) => {
        setPersonalItems(sortItemsDesc(snap));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'items');
      }
    );

    const unsubClaimed = onSnapshot(
      query(itemsCol, where('claimedByUid', '==', user.uid)),
      (snap) => {
        setClaimedItems(sortItemsDesc(snap));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'items');
      }
    );

    const unsubProfiles = onSnapshot(
      query(profilesCol, where('visibility', '==', 'family')),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as MemberProfile);
        list.sort((a, b) => a.displayName.localeCompare(b.displayName));
        setMemberProfiles(list);
        const mine = list.find((p) => p.uid === user.uid);
        if (mine) setMyProfile(mine);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'memberProfiles');
      }
    );

    let unsubEstate: (() => void) | undefined;
    if (isAdmin) {
      unsubEstate = onSnapshot(
        query(itemsCol, where('spaceType', '==', 'estate')),
        (snap) => {
          setEstateItems(sortItemsDesc(snap));
        },
        (err) => {
          handleFirestoreError(err, OperationType.LIST, 'items');
        }
      );
    }

    return () => {
      unsubAvailable();
      unsubPersonal();
      unsubClaimed();
      unsubProfiles();
      if (unsubEstate) unsubEstate();
    };
  }, [authReady, user, isEmailVerified, isAdmin]);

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
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const message = formatAuthError(err);
      setAuthError(message);
      throw new Error(message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailSignIn = async (email: string, password: string) => {
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      throw new Error(formatAuthError(err));
    }
  };

  const handleEmailSignUp = async (name: string, email: string, password: string) => {
    setAuthError(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: name });
      await sendEmailVerification(cred.user);
      showToast(`Account created! Please check ${email} to verify your address.`);
    } catch (err) {
      throw new Error(formatAuthError(err));
    }
  };

  const handleResetPassword = async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (err) {
      throw new Error(formatAuthError(err));
    }
  };

  const handleRefreshVerification = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    if (auth.currentUser.emailVerified) {
      await auth.currentUser.getIdToken(true);
      setIsEmailVerified(true);
      await initializeAuthenticatedMember(auth.currentUser);
      showToast("Email verified — welcome to Nonnie's Closet.");
      return true;
    }
    return false;
  };

  const handleResendVerification = async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveView('catalog');
    setSelectedItem(null);
    setUploadModalOpen(false);
  };

  const currentDisplayName =
    myProfile?.displayName || user?.displayName || user?.email?.split('@')[0] || 'Family Member';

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
        existing.ownerId === user.uid ? currentDisplayName : existing.ownerName;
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
    await updateMemberProfile(user.uid, updates);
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
            currentUserId={user.uid}
            onSelectItem={setSelectedItem}
            onOpenUpload={() => handleOpenUpload('personal')}
          />
        ) : activeView === 'spaces' ? (
          <FamilySpacesView
            profiles={memberProfiles}
            availableItems={availableItems}
            currentUserId={user.uid}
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
        currentUserId={user?.uid || ''}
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
