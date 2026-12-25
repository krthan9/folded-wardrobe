import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Heart,
  Layers,
  Pencil,
  Plus,
  Sparkles,
} from 'lucide-react';
import { CARE_STAGE_MAP } from '../lib/constants.js';
import { formatLastWorn, toMillis } from '../lib/imageUtils.js';

export default function OutfitsView({
  outfits,
  items,
  onAddOutfit,
  onEditOutfit,
  onToggleFavorite,
  onWearOutfit,
}) {
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'ready' | 'favorites'
  const [sortBy, setSortBy] = useState('least-worn');

  const itemMap = useMemo(
    () => Object.fromEntries(items.map((i) => [i.id, i])),
    [items]
  );

  const enrichedOutfits = useMemo(() => {
    return outfits.map((outfit) => {
      const pieces = (outfit.itemIds || []).map((id) => itemMap[id]).filter(Boolean);
      const pendingPieces = pieces.filter((p) => p.careStatus !== 'ironed');
      const isReady = pieces.length > 0 && pendingPieces.length === 0;
      return {
        ...outfit,
        pieces,
        pendingPieces,
        isReady,
      };
    });
  }, [outfits, itemMap]);

  // Suggest least-worn ready outfit to prevent repeating favorites too often
  const rotationPick = useMemo(() => {
    const ready = enrichedOutfits.filter((o) => o.isReady);
    if (ready.length === 0) return null;
    return [...ready].sort((a, b) => {
      const countDiff = Number(a.wearCount || 0) - Number(b.wearCount || 0);
      if (countDiff !== 0) return countDiff;
      return (toMillis(a.lastWornAt) || 0) - (toMillis(b.lastWornAt) || 0);
    })[0];
  }, [enrichedOutfits]);

  const visibleOutfits = useMemo(() => {
    const filtered = enrichedOutfits.filter((o) => {
      if (filterMode === 'ready' && !o.isReady) return false;
      if (filterMode === 'favorites' && !o.favorite) return false;
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'most-worn') {
        return Number(b.wearCount || 0) - Number(a.wearCount || 0);
      }
      if (sortBy === 'longest-unused') {
        return (toMillis(a.lastWornAt) || 0) - (toMillis(b.lastWornAt) || 0);
      }
      const diff = Number(a.wearCount || 0) - Number(b.wearCount || 0);
      if (diff !== 0) return diff;
      return (toMillis(a.lastWornAt) || 0) - (toMillis(b.lastWornAt) || 0);
    });
  }, [enrichedOutfits, filterMode, sortBy]);

  return (
    <section>
      <div className="section-header">
        <div>
          <h1 className="section-title">Outfits</h1>
          <p className="section-subtitle">
            Track wear counts &amp; rotate looks so you don’t repeat favorites too often
          </p>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={onAddOutfit}>
          <Plus size={15} /> New Outfit
        </button>
      </div>

      {/* Rotation Suggestion */}
      {rotationPick && (
        <div className="suggestion-card">
          <div>
            <div className="suggestion-eyebrow">Least-worn ready pick</div>
            <h2 className="suggestion-title">{rotationPick.name}</h2>
            <div className="suggestion-sub">
              Worn {rotationPick.wearCount || 0}× · Last worn{' '}
              {formatLastWorn(rotationPick.lastWornAt)} · All {rotationPick.pieces.length} pieces ironed
            </div>
          </div>
          <button
            type="button"
            className="btn btn-light btn-sm"
            onClick={() => onWearOutfit(rotationPick, rotationPick.pieces)}
          >
            <Sparkles size={15} /> Wear Today
          </button>
        </div>
      )}

      {/* Filter & Sort */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 12 }}>
        <div className="chip-row" style={{ paddingBottom: 0 }}>
          <button
            type="button"
            className={`chip ${filterMode === 'all' ? 'active' : ''}`}
            onClick={() => setFilterMode('all')}
          >
            All ({enrichedOutfits.length})
          </button>
          <button
            type="button"
            className={`chip ${filterMode === 'ready' ? 'active' : ''}`}
            onClick={() => setFilterMode('ready')}
          >
            Ready Now
          </button>
          <button
            type="button"
            className={`chip fav-chip ${filterMode === 'favorites' ? 'active' : ''}`}
            onClick={() => setFilterMode('favorites')}
          >
            <Heart size={13} fill={filterMode === 'favorites' ? 'currentColor' : 'none'} />
            Favorites
          </button>
        </div>
        <select
          className="sort-select"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          aria-label="Sort outfits"
        >
          <option value="least-worn">Least worn</option>
          <option value="longest-unused">Longest unused</option>
          <option value="most-worn">Most worn</option>
        </select>
      </div>

      {visibleOutfits.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <Layers size={22} />
          </div>
          <h2 className="empty-title">
            {outfits.length === 0 ? 'Save your first outfit combo' : 'No outfits match this filter'}
          </h2>
          <p className="empty-copy">
            Combine tops, bottoms, outerwear, and shoes to track how many times you wear each look.
          </p>
          <button type="button" className="btn btn-primary btn-sm" onClick={onAddOutfit}>
            <Plus size={15} /> Create Outfit
          </button>
        </div>
      ) : (
        <div className="outfit-grid">
          {visibleOutfits.map((outfit) => {
            const collagePieces = outfit.pieces.slice(0, 4);
            const countClass = `count-${Math.min(4, Math.max(1, collagePieces.length))}`;
            return (
              <article key={outfit.id} className="outfit-card">
                <div
                  className={`outfit-collage ${countClass}`}
                  onClick={() => onEditOutfit(outfit)}
                >
                  {collagePieces.length === 0 ? (
                    <div
                      className="outfit-collage-tile"
                      style={{ display: 'grid', placeItems: 'center', color: 'var(--ink-muted)' }}
                    >
                      <Layers size={28} />
                    </div>
                  ) : (
                    collagePieces.map((piece) => {
                      const stage = CARE_STAGE_MAP[piece.careStatus] || CARE_STAGE_MAP.ironed;
                      return (
                        <div key={piece.id} className="outfit-collage-tile">
                          {piece.photoDataUrl ? (
                            <img src={piece.photoDataUrl} alt={piece.name} loading="lazy" />
                          ) : (
                            <div
                              style={{
                                width: '100%',
                                height: '100%',
                                backgroundColor: piece.colorHex || '#d8c8b0',
                              }}
                            />
                          )}
                          <span
                            className="outfit-collage-dot"
                            title={`${piece.name}: ${stage.label}`}
                            style={{ background: `var(--${stage.tone}-dot)` }}
                          />
                        </div>
                      );
                    })
                  )}
                  <button
                    type="button"
                    className={`card-fav-btn ${outfit.favorite ? 'is-fav' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(outfit);
                    }}
                    aria-label={outfit.favorite ? 'Unfavorite outfit' : 'Favorite outfit'}
                  >
                    <Heart size={16} fill={outfit.favorite ? 'currentColor' : 'none'} />
                  </button>
                </div>

                <div className="outfit-body">
                  <div className="outfit-top-row">
                    <div>
                      <h2 className="outfit-name">{outfit.name}</h2>
                      <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2, textTransform: 'capitalize' }}>
                        {outfit.occasion} · {outfit.pieces.length} pieces
                      </div>
                    </div>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => onEditOutfit(outfit)}
                      aria-label={`Edit ${outfit.name}`}
                    >
                      <Pencil size={15} />
                    </button>
                  </div>

                  <div className="outfit-badges">
                    <span className="meta-pill">
                      Worn <strong>{outfit.wearCount || 0}×</strong>
                    </span>
                    <span className="meta-pill">{formatLastWorn(outfit.lastWornAt)}</span>
                    {outfit.isReady ? (
                      <span className="care-pill ironed">
                        <CheckCircle2 size={12} /> All Ready
                      </span>
                    ) : (
                      <span className="care-pill dirty">
                        <AlertCircle size={12} /> {outfit.pendingPieces.length} needs care
                      </span>
                    )}
                  </div>

                  <div className="outfit-footer">
                    <span
                      style={{
                        fontSize: 12,
                        color: 'var(--ink-secondary)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {outfit.notes ||
                        outfit.pieces.map((p) => p.name).join(' · ') ||
                        'Tap edit to add pieces'}
                    </span>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => onWearOutfit(outfit, outfit.pieces)}
                      disabled={outfit.pieces.length === 0}
                    >
                      <Sparkles size={14} /> Wear Today
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
