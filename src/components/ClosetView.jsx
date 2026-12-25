import React, { useMemo, useState } from 'react';
import {
  Box,
  Heart,
  LayoutGrid,
  Plus,
  RotateCcw,
  Search,
  Shirt,
  Sparkles,
  X,
} from 'lucide-react';
import WardrobeRack3D from './WardrobeRack3D.jsx';
import {
  CARE_STAGES,
  CARE_STAGE_MAP,
  CATEGORIES,
  SORT_OPTIONS,
} from '../lib/constants.js';
import { formatLastWorn, toMillis } from '../lib/imageUtils.js';

export default function ClosetView({
  items,
  isPreview,
  onAddItem,
  onEditItem,
  onToggleFavorite,
  onCycleCare,
  onQuickWear,
  onSeedSamples,
}) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('least-worn');
  const [viewMode, setViewMode] = useState('3d');

  const counts = useMemo(() => {
    const c = { all: items.length, favorites: 0, dirty: 0, washed: 0, dried: 0, ironed: 0 };
    for (const item of items) {
      if (item.favorite) c.favorites += 1;
      if (c[item.careStatus] !== undefined) c[item.careStatus] += 1;
    }
    return c;
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (statusFilter === 'favorites' && !item.favorite) return false;
      if (
        statusFilter !== 'all' &&
        statusFilter !== 'favorites' &&
        item.careStatus !== statusFilter
      ) {
        return false;
      }
      if (q) {
        const hay = `${item.name} ${item.color} ${item.category} ${item.occasion} ${item.season} ${item.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      switch (sortBy) {
        case 'least-worn': {
          const diff = Number(a.wearCount || 0) - Number(b.wearCount || 0);
          if (diff !== 0) return diff;
          return (toMillis(a.lastWornAt) || 0) - (toMillis(b.lastWornAt) || 0);
        }
        case 'longest-unused': {
          return (toMillis(a.lastWornAt) || 0) - (toMillis(b.lastWornAt) || 0);
        }
        case 'most-worn':
          return Number(b.wearCount || 0) - Number(a.wearCount || 0);
        case 'name':
          return (a.name || '').localeCompare(b.name || '');
        case 'newest':
        default:
          return (toMillis(b.createdAt) || 0) - (toMillis(a.createdAt) || 0);
      }
    });
    return sorted;
  }, [items, search, category, statusFilter, sortBy]);

  return (
    <section>
      <div className="section-header">
        <div>
          <h1 className="section-title">Your Closet</h1>
          <p className="section-subtitle">
            {counts.ironed} ready to wear · {counts.dirty + counts.washed + counts.dried} in care
          </p>
        </div>
        <div className="view-toggle" role="group" aria-label="Closet view mode">
          <button
            type="button"
            className={`view-toggle-btn ${viewMode === '3d' ? 'active' : ''}`}
            onClick={() => setViewMode('3d')}
            aria-pressed={viewMode === '3d'}
          >
            <Box size={14} /> 3D Rack
          </button>
          <button
            type="button"
            className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
            onClick={() => setViewMode('grid')}
            aria-pressed={viewMode === 'grid'}
          >
            <LayoutGrid size={14} /> Grid
          </button>
        </div>
      </div>

      {/* Status summary quick filters */}
      <div className="summary-strip" role="tablist" aria-label="Status overview">
        <button
          type="button"
          className={`summary-stat ${statusFilter === 'all' ? 'active' : ''}`}
          onClick={() => setStatusFilter('all')}
        >
          <strong>{counts.all}</strong> All
        </button>
        {CARE_STAGES.slice().reverse().map((stage) => (
          <button
            key={stage.id}
            type="button"
            className={`summary-stat ${statusFilter === stage.id ? 'active' : ''}`}
            onClick={() => setStatusFilter((prev) => (prev === stage.id ? 'all' : stage.id))}
          >
            <span className={`status-dot ${stage.id}`} />
            <strong>{counts[stage.id]}</strong> {stage.label}
          </button>
        ))}
        <button
          type="button"
          className={`summary-stat ${statusFilter === 'favorites' ? 'active' : ''}`}
          onClick={() =>
            setStatusFilter((prev) => (prev === 'favorites' ? 'all' : 'favorites'))
          }
        >
          <Heart
            size={12}
            color="var(--fav)"
            fill={statusFilter === 'favorites' ? 'var(--fav)' : 'none'}
          />
          <strong>{counts.favorites}</strong> Favorites
        </button>
      </div>

      {/* Search & Sort */}
      <div className="toolbar">
        <div className="search-wrap">
          <Search className="search-icon" size={16} />
          <input
            type="search"
            className="search-input"
            placeholder="Search name, color, occasion..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search clothes"
          />
          {search && (
            <button
              type="button"
              className="search-clear"
              onClick={() => setSearch('')}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>
        <select
          className="sort-select"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          aria-label="Sort clothes"
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Categories */}
      <div className="chip-row" aria-label="Filter by category">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`chip ${category === c.id ? 'active' : ''}`}
            onClick={() => setCategory(c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Empty states */}
      {items.length === 0 ? (
        <div className="empty-state" style={{ marginTop: 14 }}>
          <div className="empty-icon">
            <Shirt size={24} />
          </div>
          <h2 className="empty-title">Your closet is ready for its first piece</h2>
          <p className="empty-copy">
            Snap a photo of a shirt, jeans, or sneakers to track laundry status, favorites, and how often you wear it.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 4 }}>
            <button type="button" className="btn btn-primary" onClick={onAddItem}>
              <Plus size={16} /> Add First Piece
            </button>
            {!isPreview && onSeedSamples && (
              <button type="button" className="btn btn-secondary" onClick={onSeedSamples}>
                <Sparkles size={15} /> Try 6 Example Pieces
              </button>
            )}
          </div>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="empty-state" style={{ marginTop: 14 }}>
          <div className="empty-icon">
            <Search size={22} />
          </div>
          <h2 className="empty-title">No matching pieces</h2>
          <p className="empty-copy">Try clearing your search or switching status and category filters.</p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setSearch('');
              setCategory('all');
              setStatusFilter('all');
            }}
          >
            <RotateCcw size={14} /> Reset filters
          </button>
        </div>
      ) : viewMode === '3d' ? (
        <WardrobeRack3D
          items={filteredItems}
          onEditItem={onEditItem}
          onToggleFavorite={onToggleFavorite}
          onCycleCare={onCycleCare}
          onQuickWear={onQuickWear}
        />
      ) : (
        <div className="garment-grid">
          {filteredItems.map((item) => {
            const stage = CARE_STAGE_MAP[item.careStatus] || CARE_STAGE_MAP.ironed;
            return (
              <article key={item.id} className="garment-card">
                <div className="garment-media" onClick={() => onEditItem(item)}>
                  {item.photoDataUrl ? (
                    <img src={item.photoDataUrl} alt={item.name} loading="lazy" />
                  ) : (
                    <div className="garment-placeholder">
                      <span
                        className="swatch-disc"
                        style={{ backgroundColor: item.colorHex || '#d8c8b0' }}
                      />
                      <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-secondary)' }}>
                        {item.color}
                      </span>
                    </div>
                  )}
                  <span className="card-wear-badge" title={`Worn ${item.wearCount || 0} times`}>
                    {item.wearCount || 0}× worn
                  </span>
                  <button
                    type="button"
                    className={`card-fav-btn ${item.favorite ? 'is-fav' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(item);
                    }}
                    aria-label={item.favorite ? 'Remove from favorites' : 'Add to favorites'}
                  >
                    <Heart size={16} fill={item.favorite ? 'currentColor' : 'none'} />
                  </button>
                </div>

                <div className="garment-body">
                  <h2 className="garment-name" onClick={() => onEditItem(item)}>
                    {item.name}
                  </h2>
                  <div className="garment-meta">
                    <span style={{ textTransform: 'capitalize' }}>{item.color}</span>
                    <span>{formatLastWorn(item.lastWornAt)}</span>
                  </div>
                  <div className="card-actions">
                    <button
                      type="button"
                      className={`care-pill ${stage.id}`}
                      title="Tap to advance care status"
                      onClick={() => onCycleCare(item)}
                    >
                      <span className={`status-dot ${stage.id}`} />
                      {stage.shortLabel}
                    </button>
                    <button
                      type="button"
                      className="wear-quick-btn"
                      title="Log +1 wear today"
                      onClick={() => onQuickWear(item)}
                    >
                      +1 wear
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
