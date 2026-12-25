import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  Droplets,
  Layers,
  LogOut,
  Luggage,
  Plus,
  Shirt,
} from 'lucide-react';
import {
  auth,
  db,
  ensureLocalhostOrigin,
  getStandaloneUrl,
  handleFirestoreError,
  isEmbeddedPreview,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from './firebase.js';
import {
  CARE_STAGE_MAP,
  SAMPLE_ITEMS,
  SAMPLE_OUTFITS,
  SAMPLE_PACKING_LISTS,
} from './lib/constants.js';
import ClosetView from './components/ClosetView.jsx';
import LaundryView from './components/LaundryView.jsx';
import OutfitsView from './components/OutfitsView.jsx';
import PackingView from './components/PackingView.jsx';
import ItemModal from './components/ItemModal.jsx';
import OutfitModal from './components/OutfitModal.jsx';
import TripModal from './components/TripModal.jsx';
import PackPickerModal from './components/PackPickerModal.jsx';
import WearOutfitModal from './components/WearOutfitModal.jsx';
import ConfirmModal from './components/ConfirmModal.jsx';

const NAV_TABS = [
  { id: 'closet', label: 'Closet', icon: Shirt },
  { id: 'laundry', label: 'Laundry', icon: Droplets },
  { id: 'outfits', label: 'Outfits', icon: Layers },
  { id: 'packing', label: 'Pack', icon: Luggage },
];

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');
  const [showOpenInBrowser, setShowOpenInBrowser] = useState(false);
  const [activeTab, setActiveTab] = useState('closet');

  const [items, setItems] = useState([]);
  const [outfits, setOutfits] = useState([]);
  const [trips, setTrips] = useState([]);
  const [loadingData, setLoadingData] = useState(false);

  const [itemModal, setItemModal] = useState(null); // { item? }
  const [outfitModal, setOutfitModal] = useState(null); // { outfit? }
  const [tripModal, setTripModal] = useState(null); // { trip? }
  const [pickerTrip, setPickerTrip] = useState(null);
  const [wearModal, setWearModal] = useState(null); // { outfit, pieces }
  const [confirmState, setConfirmState] = useState(null);
  const [toast, setToast] = useState('');
  const toastTimer = useRef(null);

  const standaloneUrl = useMemo(() => getStandaloneUrl(), []);

  const showToast = useCallback((message) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2600);
  }, []);

  useEffect(() => {
    ensureLocalhostOrigin();
    if (isEmbeddedPreview()) {
      setShowOpenInBrowser(true);
    }

    let unsubItems = null;
    let unsubOutfits = null;
    let unsubTrips = null;

    const cleanupData = () => {
      unsubItems?.();
      unsubOutfits?.();
      unsubTrips?.();
      unsubItems = null;
      unsubOutfits = null;
      unsubTrips = null;
    };

    const unsubAuth = onAuthStateChanged(auth, (nextUser) => {
      cleanupData();
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setItems([]);
        setOutfits([]);
        setTrips([]);
        setLoadingData(false);
        return;
      }

      setLoadingData(true);
      const ownerId = nextUser.uid;

      const itemsQ = query(collection(db, 'items'), where('ownerId', '==', ownerId));
      const outfitsQ = query(collection(db, 'outfits'), where('ownerId', '==', ownerId));
      const tripsQ = query(collection(db, 'packingLists'), where('ownerId', '==', ownerId));

      unsubItems = onSnapshot(
        itemsQ,
        (snap) => {
          setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
          setLoadingData(false);
        },
        (err) => {
          setLoadingData(false);
          handleFirestoreError(err, OperationType.LIST, 'items');
        }
      );

      unsubOutfits = onSnapshot(
        outfitsQ,
        (snap) => {
          setOutfits(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'outfits')
      );

      unsubTrips = onSnapshot(
        tripsQ,
        (snap) => {
          setTrips(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'packingLists')
      );
    });

    return () => {
      cleanupData();
      unsubAuth();
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const handleSignIn = useCallback(async () => {
    setAuthError('');
    try {
      const signedIn = await signInWithGoogle();
      if (signedIn) {
        showToast(`Welcome, ${signedIn.displayName?.split(' ')[0] || 'friend'}!`);
      }
      return signedIn;
    } catch (err) {
      const code = err?.code || '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        code === 'auth/unauthorized-domain'
      ) {
        setShowOpenInBrowser(true);
        setAuthError(
          code === 'auth/unauthorized-domain'
            ? 'Sign-in domain is still propagating. Please reload in a moment or open in a full browser tab.'
            : 'Sign-in window was closed or blocked. Try again or open in a full browser tab.'
        );
      } else {
        setAuthError('Could not complete Google Sign-In. Please try again.');
      }
      return null;
    }
  }, [showToast]);

  const requireSignedInUser = useCallback(async () => {
    if (auth.currentUser) return auth.currentUser;
    return await handleSignIn();
  }, [handleSignIn]);

  // Display curated editorial read-only showcase until user signs in
  const isPreview = !user;
  const visibleItems = isPreview ? SAMPLE_ITEMS : items;
  const visibleOutfits = isPreview ? SAMPLE_OUTFITS : outfits;
  const visibleTrips = isPreview ? SAMPLE_PACKING_LISTS : trips;

  const dirtyCount = useMemo(
    () => visibleItems.filter((i) => i.careStatus === 'dirty').length,
    [visibleItems]
  );

  // Seed optional starter items as real Firestore docs owned by signed-in user
  const handleSeedSamples = async () => {
    const activeUser = await requireSignedInUser();
    if (!activeUser) return;
    try {
      const batch = writeBatch(db);
      const idMap = {};
      for (const sample of SAMPLE_ITEMS) {
        const ref = doc(collection(db, 'items'));
        idMap[sample.id] = ref.id;
        batch.set(ref, {
          ownerId: activeUser.uid,
          name: sample.name,
          category: sample.category,
          color: sample.color,
          colorHex: sample.colorHex,
          season: sample.season,
          occasion: sample.occasion,
          careStatus: sample.careStatus,
          favorite: sample.favorite,
          wearCount: sample.wearCount,
          lastWornAt: sample.lastWornAt,
          photoDataUrl: sample.photoDataUrl,
          notes: sample.notes,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const o of SAMPLE_OUTFITS) {
        const ref = doc(collection(db, 'outfits'));
        batch.set(ref, {
          ownerId: activeUser.uid,
          name: o.name,
          occasion: o.occasion,
          itemIds: o.itemIds.map((id) => idMap[id]).filter(Boolean),
          favorite: o.favorite,
          wearCount: o.wearCount,
          lastWornAt: o.lastWornAt,
          notes: o.notes,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const t of SAMPLE_PACKING_LISTS) {
        const ref = doc(collection(db, 'packingLists'));
        batch.set(ref, {
          ownerId: activeUser.uid,
          name: t.name,
          destination: t.destination,
          startDate: t.startDate,
          endDate: t.endDate,
          itemIds: t.itemIds.map((id) => idMap[id]).filter(Boolean),
          packedItemIds: t.packedItemIds.map((id) => idMap[id]).filter(Boolean),
          notes: t.notes,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      showToast('Added 6 example pieces to your closet');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'items');
    }
  };

  // Item CRUD
  const handleSaveItem = async (data) => {
    const activeUser = await requireSignedInUser();
    if (!activeUser) return;
    const editingItem = itemModal?.item;
    try {
      if (editingItem?.id && !isPreview) {
        await updateDoc(doc(db, 'items', editingItem.id), {
          ...data,
          updatedAt: serverTimestamp(),
        });
        showToast(`Updated ${data.name}`);
      } else {
        await addDoc(collection(db, 'items'), {
          ...data,
          ownerId: activeUser.uid,
          lastWornAt: null,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(`Added ${data.name} to closet`);
      }
      setItemModal(null);
    } catch (err) {
      handleFirestoreError(
        err,
        editingItem?.id ? OperationType.UPDATE : OperationType.CREATE,
        editingItem?.id ? `items/${editingItem.id}` : 'items'
      );
    }
  };

  const requestDeleteItem = (item) => {
    setConfirmState({
      title: 'Delete this piece?',
      message: `“${item.name}” will be removed from your closet, outfits, and packing lists.`,
      confirmLabel: 'Delete Piece',
      onConfirm: async () => {
        const activeUser = await requireSignedInUser();
        if (!activeUser) return;
        try {
          const batch = writeBatch(db);
          batch.delete(doc(db, 'items', item.id));
          for (const outfit of outfits) {
            if ((outfit.itemIds || []).includes(item.id)) {
              batch.update(doc(db, 'outfits', outfit.id), {
                itemIds: outfit.itemIds.filter((id) => id !== item.id),
                updatedAt: serverTimestamp(),
              });
            }
          }
          for (const trip of trips) {
            if (
              (trip.itemIds || []).includes(item.id) ||
              (trip.packedItemIds || []).includes(item.id)
            ) {
              batch.update(doc(db, 'packingLists', trip.id), {
                itemIds: (trip.itemIds || []).filter((id) => id !== item.id),
                packedItemIds: (trip.packedItemIds || []).filter((id) => id !== item.id),
                updatedAt: serverTimestamp(),
              });
            }
          }
          await batch.commit();
          setConfirmState(null);
          setItemModal(null);
          showToast(`Deleted ${item.name}`);
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `items/${item.id}`);
        }
      },
    });
  };

  const handleToggleItemFavorite = async (item) => {
    const activeUser = await requireSignedInUser();
    if (!activeUser || isPreview) return;
    try {
      await updateDoc(doc(db, 'items', item.id), {
        favorite: !item.favorite,
        updatedAt: serverTimestamp(),
      });
      showToast(!item.favorite ? `Favorited ${item.name}` : `Removed from favorites`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `items/${item.id}`);
    }
  };

  const handleSetCareStatus = async (item, nextStatus) => {
    const activeUser = await requireSignedInUser();
    if (!activeUser || isPreview) return;
    try {
      await updateDoc(doc(db, 'items', item.id), {
        careStatus: nextStatus,
        updatedAt: serverTimestamp(),
      });
      showToast(`${item.name} → ${CARE_STAGE_MAP[nextStatus]?.label || nextStatus}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `items/${item.id}`);
    }
  };

  const handleCycleCare = (item) => {
    const order = ['dirty', 'washed', 'dried', 'ironed'];
    const idx = order.indexOf(item.careStatus);
    const nextStatus = order[(idx + 1) % order.length];
    handleSetCareStatus(item, nextStatus);
  };

  const handleBulkAdvance = async (stageItems, nextStatus) => {
    const activeUser = await requireSignedInUser();
    if (!activeUser || isPreview || stageItems.length === 0) return;
    try {
      const batch = writeBatch(db);
      for (const item of stageItems) {
        batch.update(doc(db, 'items', item.id), {
          careStatus: nextStatus,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      showToast(
        `Moved ${stageItems.length} item${stageItems.length === 1 ? '' : 's'} to ${
          CARE_STAGE_MAP[nextStatus]?.label
        }`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'items');
    }
  };

  const handleQuickWearItem = async (item) => {
    const activeUser = await requireSignedInUser();
    if (!activeUser || isPreview) return;
    const nextCount = Math.min(10000, Number(item.wearCount || 0) + 1);
    try {
      await updateDoc(doc(db, 'items', item.id), {
        wearCount: nextCount,
        lastWornAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(`Logged wear #${nextCount} for ${item.name}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `items/${item.id}`);
    }
  };

  // Outfit CRUD
  const handleSaveOutfit = async (data) => {
    const activeUser = await requireSignedInUser();
    if (!activeUser) return;
    const editingOutfit = outfitModal?.outfit;
    try {
      if (editingOutfit?.id && !isPreview) {
        await updateDoc(doc(db, 'outfits', editingOutfit.id), {
          ...data,
          updatedAt: serverTimestamp(),
        });
        showToast(`Updated ${data.name}`);
      } else {
        await addDoc(collection(db, 'outfits'), {
          ...data,
          ownerId: activeUser.uid,
          wearCount: 0,
          lastWornAt: null,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(`Saved outfit “${data.name}”`);
      }
      setOutfitModal(null);
    } catch (err) {
      handleFirestoreError(
        err,
        editingOutfit?.id ? OperationType.UPDATE : OperationType.CREATE,
        editingOutfit?.id ? `outfits/${editingOutfit.id}` : 'outfits'
      );
    }
  };

  const requestDeleteOutfit = (outfit) => {
    setConfirmState({
      title: 'Delete this outfit?',
      message: `“${outfit.name}” will be removed, while your clothes stay safe in your closet.`,
      confirmLabel: 'Delete Outfit',
      onConfirm: async () => {
        const activeUser = await requireSignedInUser();
        if (!activeUser) return;
        try {
          await deleteDoc(doc(db, 'outfits', outfit.id));
          setConfirmState(null);
          setOutfitModal(null);
          showToast(`Deleted ${outfit.name}`);
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `outfits/${outfit.id}`);
        }
      },
    });
  };

  const handleToggleOutfitFavorite = async (outfit) => {
    const activeUser = await requireSignedInUser();
    if (!activeUser || isPreview) return;
    try {
      await updateDoc(doc(db, 'outfits', outfit.id), {
        favorite: !outfit.favorite,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `outfits/${outfit.id}`);
    }
  };

  const handleConfirmWearOutfit = async (dirtyIds) => {
    const activeUser = await requireSignedInUser();
    if (!activeUser || isPreview || !wearModal) return;
    const { outfit, pieces } = wearModal;
    try {
      const batch = writeBatch(db);
      const dirtySet = new Set(dirtyIds);
      const nextOutfitCount = Math.min(10000, Number(outfit.wearCount || 0) + 1);
      batch.update(doc(db, 'outfits', outfit.id), {
        wearCount: nextOutfitCount,
        lastWornAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      for (const piece of pieces) {
        const nextPieceCount = Math.min(10000, Number(piece.wearCount || 0) + 1);
        const payload = {
          wearCount: nextPieceCount,
          lastWornAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (dirtySet.has(piece.id)) {
          payload.careStatus = 'dirty';
        }
        batch.update(doc(db, 'items', piece.id), payload);
      }
      await batch.commit();
      setWearModal(null);
      showToast(
        `Wore “${outfit.name}” (${nextOutfitCount}×)${
          dirtyIds.length ? ` · ${dirtyIds.length} sent to Dirty` : ''
        }`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `outfits/${outfit.id}`);
    }
  };

  // Packing List CRUD
  const handleSaveTrip = async (data) => {
    const activeUser = await requireSignedInUser();
    if (!activeUser) return;
    const editingTrip = tripModal?.trip;
    try {
      if (editingTrip?.id && !isPreview) {
        await updateDoc(doc(db, 'packingLists', editingTrip.id), {
          ...data,
          updatedAt: serverTimestamp(),
        });
        showToast(`Updated ${data.name}`);
      } else {
        await addDoc(collection(db, 'packingLists'), {
          ...data,
          ownerId: activeUser.uid,
          itemIds: [],
          packedItemIds: [],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(`Created trip “${data.name}”`);
      }
      setTripModal(null);
    } catch (err) {
      handleFirestoreError(
        err,
        editingTrip?.id ? OperationType.UPDATE : OperationType.CREATE,
        editingTrip?.id ? `packingLists/${editingTrip.id}` : 'packingLists'
      );
    }
  };

  const requestDeleteTrip = (trip) => {
    setConfirmState({
      title: 'Delete this packing list?',
      message: `“${trip.name}” will be removed. Your clothes remain in your closet.`,
      confirmLabel: 'Delete Trip',
      onConfirm: async () => {
        const activeUser = await requireSignedInUser();
        if (!activeUser) return;
        try {
          await deleteDoc(doc(db, 'packingLists', trip.id));
          setConfirmState(null);
          setTripModal(null);
          showToast(`Deleted ${trip.name}`);
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `packingLists/${trip.id}`);
        }
      },
    });
  };

  const handleSavePickedTripItems = async (selectedIds) => {
    const activeUser = await requireSignedInUser();
    if (!activeUser || isPreview || !pickerTrip) return;
    const validPacked = (pickerTrip.packedItemIds || []).filter((id) =>
      selectedIds.includes(id)
    );
    try {
      await updateDoc(doc(db, 'packingLists', pickerTrip.id), {
        itemIds: selectedIds,
        packedItemIds: validPacked,
        updatedAt: serverTimestamp(),
      });
      setPickerTrip(null);
      showToast(`Updated ${pickerTrip.name} (${selectedIds.length} items)`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `packingLists/${pickerTrip.id}`);
    }
  };

  const handleTogglePacked = async (trip, itemId, isPacked) => {
    const activeUser = await requireSignedInUser();
    if (!activeUser || isPreview) return;
    try {
      await updateDoc(doc(db, 'packingLists', trip.id), {
        packedItemIds: isPacked ? arrayUnion(itemId) : arrayRemove(itemId),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `packingLists/${trip.id}`);
    }
  };

  const handleRemoveFromTrip = async (trip, itemId) => {
    const activeUser = await requireSignedInUser();
    if (!activeUser || isPreview) return;
    try {
      await updateDoc(doc(db, 'packingLists', trip.id), {
        itemIds: arrayRemove(itemId),
        packedItemIds: arrayRemove(itemId),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `packingLists/${trip.id}`);
    }
  };

  const openProtectedModal = async (opener) => {
    if (!user) {
      const signedIn = await handleSignIn();
      if (!signedIn) return;
      return;
    }
    opener();
  };

  const initials = user?.displayName
    ? user.displayName
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'W';

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-inner">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              <Shirt size={19} />
            </div>
            <div>
              <span className="brand-title">Folded</span>
              <span className="brand-sub">Wardrobe &amp; care</span>
            </div>
          </div>

          <nav className="desktop-nav" aria-label="Main navigation">
            {NAV_TABS.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  className={`desktop-nav-btn ${activeTab === tab.id ? 'active' : ''}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <Icon size={16} />
                  {tab.label}
                  {tab.id === 'laundry' && dirtyCount > 0 && (
                    <span className="desktop-nav-badge">{dirtyCount}</span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="header-actions">
            {user ? (
              <>
                <div className="user-chip">
                  {user.photoURL ? (
                    <img
                      className="user-avatar"
                      src={user.photoURL}
                      alt={user.displayName || 'Account'}
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span className="user-avatar">{initials}</span>
                  )}
                  <span style={{ maxWidth: 90, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {user.displayName?.split(' ')[0] || 'Signed in'}
                  </span>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  title="Sign out"
                  aria-label="Sign out"
                  onClick={async () => {
                    await signOutUser();
                    showToast('Signed out');
                  }}
                >
                  <LogOut size={16} />
                </button>
              </>
            ) : (
              <button
                type="button"
                className="auth-btn primary"
                onClick={handleSignIn}
                disabled={!authReady}
              >
                Sign in with Google
              </button>
            )}
          </div>
        </div>
      </header>

      {isPreview && authReady && (
        <div className="preview-banner">
          <div className="preview-banner-text">
            <strong>Previewing sample wardrobe.</strong> Sign in to upload your own photos and save laundry status, outfits &amp; trips.
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {showOpenInBrowser && (
              <a
                className="preview-banner-link"
                href={standaloneUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open in Browser to Sign In
              </a>
            )}
            <button type="button" className="btn btn-primary btn-sm" onClick={handleSignIn}>
              Start My Closet
            </button>
          </div>
        </div>
      )}

      {authError && (
        <div className="alert-banner" role="alert">
          <span>{authError}</span>
          <a href={standaloneUrl} target="_blank" rel="noopener noreferrer">
            Open in Browser to Sign In
          </a>
        </div>
      )}

      <main className="app-main">
        {loadingData ? (
          <div className="empty-state" style={{ marginTop: 24 }}>
            <span className="spinner" style={{ width: 24, height: 24, color: 'var(--accent)' }} />
            <p className="empty-copy">Opening your closet...</p>
          </div>
        ) : activeTab === 'closet' ? (
          <ClosetView
            items={visibleItems}
            isPreview={isPreview}
            onAddItem={() => openProtectedModal(() => setItemModal({ item: null }))}
            onEditItem={(item) =>
              isPreview ? handleSignIn() : setItemModal({ item })
            }
            onToggleFavorite={handleToggleItemFavorite}
            onCycleCare={handleCycleCare}
            onQuickWear={handleQuickWearItem}
            onSeedSamples={!isPreview ? handleSeedSamples : null}
          />
        ) : activeTab === 'laundry' ? (
          <LaundryView
            items={visibleItems}
            onSetCareStatus={handleSetCareStatus}
            onBulkAdvance={handleBulkAdvance}
            onEditItem={(item) =>
              isPreview ? handleSignIn() : setItemModal({ item })
            }
          />
        ) : activeTab === 'outfits' ? (
          <OutfitsView
            outfits={visibleOutfits}
            items={visibleItems}
            onAddOutfit={() => openProtectedModal(() => setOutfitModal({ outfit: null }))}
            onEditOutfit={(outfit) =>
              isPreview ? handleSignIn() : setOutfitModal({ outfit })
            }
            onToggleFavorite={handleToggleOutfitFavorite}
            onWearOutfit={(outfit, pieces) => {
              if (isPreview) {
                handleSignIn();
                return;
              }
              setWearModal({ outfit, pieces });
            }}
          />
        ) : (
          <PackingView
            trips={visibleTrips}
            items={visibleItems}
            onAddTrip={() => openProtectedModal(() => setTripModal({ trip: null }))}
            onEditTrip={(trip) =>
              isPreview ? handleSignIn() : setTripModal({ trip })
            }
            onOpenPicker={(trip) => {
              if (isPreview) {
                handleSignIn();
                return;
              }
              setPickerTrip(trip);
            }}
            onTogglePacked={handleTogglePacked}
            onRemoveFromTrip={handleRemoveFromTrip}
            onQuickIron={(item) => handleSetCareStatus(item, 'ironed')}
          />
        )}
      </main>

      {/* Primary Add FAB */}
      {(activeTab === 'closet' || activeTab === 'laundry') && (
        <button
          type="button"
          className="fab"
          onClick={() => openProtectedModal(() => setItemModal({ item: null }))}
          aria-label="Add clothing item"
        >
          <Plus size={19} strokeWidth={2.5} /> Add Piece
        </button>
      )}

      {/* Mobile Bottom Navigation */}
      <nav className="bottom-nav" aria-label="Bottom navigation">
        {NAV_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              className={`nav-item ${active ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon size={20} strokeWidth={active ? 2.3 : 1.9} />
              <span>{tab.label}</span>
              {tab.id === 'laundry' && dirtyCount > 0 && (
                <span className="nav-badge">{dirtyCount}</span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      {itemModal && (
        <ItemModal
          item={itemModal.item}
          onSave={handleSaveItem}
          onDelete={requestDeleteItem}
          onClose={() => setItemModal(null)}
        />
      )}

      {outfitModal && (
        <OutfitModal
          outfit={outfitModal.outfit}
          items={visibleItems}
          onSave={handleSaveOutfit}
          onDelete={requestDeleteOutfit}
          onClose={() => setOutfitModal(null)}
        />
      )}

      {tripModal && (
        <TripModal
          trip={tripModal.trip}
          onSave={handleSaveTrip}
          onDelete={requestDeleteTrip}
          onClose={() => setTripModal(null)}
        />
      )}

      {pickerTrip && (
        <PackPickerModal
          trip={pickerTrip}
          items={visibleItems}
          outfits={visibleOutfits}
          onSave={handleSavePickedTripItems}
          onClose={() => setPickerTrip(null)}
        />
      )}

      {wearModal && (
        <WearOutfitModal
          outfit={wearModal.outfit}
          pieces={wearModal.pieces}
          onConfirm={handleConfirmWearOutfit}
          onClose={() => setWearModal(null)}
        />
      )}

      {confirmState && (
        <ConfirmModal
          title={confirmState.title}
          message={confirmState.message}
          confirmLabel={confirmState.confirmLabel}
          onConfirm={confirmState.onConfirm}
          onClose={() => setConfirmState(null)}
        />
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
