import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Luggage,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { CARE_STAGE_MAP } from '../lib/constants.js';
import { formatTripDates } from '../lib/imageUtils.js';

export default function PackingView({
  trips,
  items,
  onAddTrip,
  onEditTrip,
  onOpenPicker,
  onTogglePacked,
  onRemoveFromTrip,
  onQuickIron,
}) {
  const [activeTripId, setActiveTripId] = useState(trips[0]?.id || null);
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'unpacked' | 'needs-care'

  useEffect(() => {
    if (!trips.some((t) => t.id === activeTripId)) {
      setActiveTripId(trips[0]?.id || null);
    }
  }, [trips, activeTripId]);

  const itemMap = useMemo(
    () => Object.fromEntries(items.map((i) => [i.id, i])),
    [items]
  );

  const activeTrip = trips.find((t) => t.id === activeTripId) || null;

  const tripItems = useMemo(() => {
    if (!activeTrip) return [];
    const packedSet = new Set(activeTrip.packedItemIds || []);
    return (activeTrip.itemIds || [])
      .map((id) => itemMap[id])
      .filter(Boolean)
      .map((item) => ({ ...item, isPacked: packedSet.has(item.id) }));
  }, [activeTrip, itemMap]);

  const packedCount = tripItems.filter((i) => i.isPacked).length;
  const needsCareCount = tripItems.filter((i) => i.careStatus !== 'ironed').length;
  const progressPct =
    tripItems.length > 0 ? Math.round((packedCount / tripItems.length) * 100) : 0;

  const visibleItems = tripItems.filter((item) => {
    if (filterMode === 'unpacked' && item.isPacked) return false;
    if (filterMode === 'needs-care' && item.careStatus === 'ironed') return false;
    return true;
  });

  return (
    <section>
      <div className="section-header">
        <div>
          <h1 className="section-title">Packing Lists</h1>
          <p className="section-subtitle">
            Spot dirty or un-ironed pieces before they go in your suitcase
          </p>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={onAddTrip}>
          <Plus size={15} /> New Trip
        </button>
      </div>

      {trips.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <Luggage size={24} />
          </div>
          <h2 className="empty-title">No packing lists yet</h2>
          <p className="empty-copy">
            Plan a weekend getaway or work trip and see at a glance what’s ironed, washed, or still in the laundry.
          </p>
          <button type="button" className="btn btn-primary btn-sm" onClick={onAddTrip}>
            <Plus size={15} /> Create First Trip
          </button>
        </div>
      ) : (
        <>
          <div className="trip-strip" role="tablist" aria-label="Your trips">
            {trips.map((trip) => (
              <button
                key={trip.id}
                type="button"
                className={`trip-pill ${trip.id === activeTrip?.id ? 'active' : ''}`}
                onClick={() => setActiveTripId(trip.id)}
              >
                <span className="trip-pill-title">{trip.name}</span>
                <span className="trip-pill-meta">
                  {trip.destination || 'Trip'} · {(trip.itemIds || []).length} items
                </span>
              </button>
            ))}
          </div>

          {activeTrip && (
            <>
              <div className="trip-summary-card">
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                  <div>
                    <h2
                      style={{
                        margin: 0,
                        fontFamily: 'var(--font-display)',
                        fontSize: 22,
                        fontWeight: 500,
                      }}
                    >
                      {activeTrip.name}
                    </h2>
                    <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 2 }}>
                      {[
                        activeTrip.destination,
                        formatTripDates(activeTrip.startDate, activeTrip.endDate),
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'No dates set'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => onEditTrip(activeTrip)}
                      aria-label="Edit trip details"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onOpenPicker(activeTrip)}
                    >
                      <Plus size={14} /> Add Clothes
                    </button>
                  </div>
                </div>

                <div className="trip-progress-track">
                  <div className="trip-progress-fill" style={{ width: `${progressPct}%` }} />
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, fontSize: 12.5 }}>
                  <span style={{ fontWeight: 600 }}>
                    {packedCount} of {tripItems.length} packed ({progressPct}%)
                  </span>
                  {needsCareCount > 0 ? (
                    <span className="care-pill dirty">
                      <AlertTriangle size={12} /> {needsCareCount} need wash / iron
                    </span>
                  ) : tripItems.length > 0 ? (
                    <span className="care-pill ironed">All packed pieces ironed</span>
                  ) : null}
                </div>

                {activeTrip.notes && (
                  <p style={{ margin: '10px 0 0', fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                    {activeTrip.notes}
                  </p>
                )}
              </div>

              <div className="chip-row" style={{ marginBottom: 8 }}>
                <button
                  type="button"
                  className={`chip ${filterMode === 'all' ? 'active' : ''}`}
                  onClick={() => setFilterMode('all')}
                >
                  All ({tripItems.length})
                </button>
                <button
                  type="button"
                  className={`chip ${filterMode === 'unpacked' ? 'active' : ''}`}
                  onClick={() => setFilterMode('unpacked')}
                >
                  Unpacked ({tripItems.length - packedCount})
                </button>
                <button
                  type="button"
                  className={`chip ${filterMode === 'needs-care' ? 'active' : ''}`}
                  onClick={() => setFilterMode('needs-care')}
                >
                  Needs Care ({needsCareCount})
                </button>
              </div>

              {visibleItems.length === 0 ? (
                <div className="empty-state">
                  <p className="empty-copy">
                    {tripItems.length === 0
                      ? 'Tap “Add Clothes” to add individual pieces or entire outfits to this bag.'
                      : 'Nothing matches this filter right now.'}
                  </p>
                  {tripItems.length === 0 && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => onOpenPicker(activeTrip)}
                    >
                      <Plus size={14} /> Add Clothes or Outfit
                    </button>
                  )}
                </div>
              ) : (
                <div className="laundry-list">
                  {visibleItems.map((item) => {
                    const stage = CARE_STAGE_MAP[item.careStatus] || CARE_STAGE_MAP.ironed;
                    return (
                      <div key={item.id} className={`pack-row ${item.isPacked ? 'is-packed' : ''}`}>
                        <button
                          type="button"
                          className={`pack-check ${item.isPacked ? 'checked' : ''}`}
                          onClick={() => onTogglePacked(activeTrip, item.id, !item.isPacked)}
                          aria-label={item.isPacked ? 'Mark unpacked' : 'Mark packed'}
                        >
                          {item.isPacked && <Check size={14} strokeWidth={3} />}
                        </button>
                        {item.photoDataUrl ? (
                          <img
                            className="wear-item-thumb"
                            src={item.photoDataUrl}
                            alt={item.name}
                          />
                        ) : (
                          <div
                            className="wear-item-thumb"
                            style={{ backgroundColor: item.colorHex || '#d8c8b0' }}
                          />
                        )}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div
                            style={{
                              fontWeight: 600,
                              fontSize: 14,
                              textDecoration: item.isPacked ? 'line-through' : 'none',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {item.name}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3 }}>
                            <span className={`care-pill ${stage.id}`}>
                              <span className={`status-dot ${stage.id}`} />
                              {stage.label}
                            </span>
                            {item.careStatus !== 'ironed' && (
                              <button
                                type="button"
                                style={{
                                  fontSize: 11.5,
                                  fontWeight: 600,
                                  color: 'var(--accent)',
                                  textDecoration: 'underline',
                                }}
                                onClick={() => onQuickIron(item)}
                              >
                                Mark Ironed
                              </button>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="icon-btn"
                          title="Remove from trip"
                          aria-label={`Remove ${item.name} from trip`}
                          onClick={() => onRemoveFromTrip(activeTrip, item.id)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
