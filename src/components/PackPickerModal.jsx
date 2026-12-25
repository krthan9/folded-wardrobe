import React, { useState } from 'react';
import { Check, Layers, X } from 'lucide-react';
import { CARE_STAGE_MAP } from '../lib/constants.js';

export default function PackPickerModal({ trip, items, outfits, onSave, onClose }) {
  const [selectedIds, setSelectedIds] = useState(
    () => (trip?.itemIds || []).filter((id) => items.some((i) => i.id === id))
  );
  const [saving, setSaving] = useState(false);

  const toggleItem = (id) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((itemId) => itemId !== id);
      if (prev.length >= 80) return prev;
      return [...prev, id];
    });
  };

  const addOutfit = (outfit) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const id of outfit.itemIds || []) {
        if (next.size < 80 && items.some((i) => i.id === id)) {
          next.add(id);
        }
      }
      return Array.from(next);
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(selectedIds);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Pack for {trip.name}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">
          {outfits.length > 0 && (
            <div className="field">
              <span className="field-label">Quick add an entire outfit</span>
              <div className="chip-row">
                {outfits.map((outfit) => (
                  <button
                    key={outfit.id}
                    type="button"
                    className="chip"
                    onClick={() => addOutfit(outfit)}
                  >
                    <Layers size={13} /> + {outfit.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="field">
            <span className="field-label">
              Select garments ({selectedIds.length} in bag)
            </span>
            <div className="picker-grid">
              {items.map((piece) => {
                const selected = selectedIds.includes(piece.id);
                const stage = CARE_STAGE_MAP[piece.careStatus] || CARE_STAGE_MAP.ironed;
                return (
                  <button
                    key={piece.id}
                    type="button"
                    className={`picker-tile ${selected ? 'selected' : ''}`}
                    onClick={() => toggleItem(piece.id)}
                  >
                    <div style={{ position: 'relative' }}>
                      {piece.photoDataUrl ? (
                        <img
                          className="picker-tile-img"
                          src={piece.photoDataUrl}
                          alt={piece.name}
                        />
                      ) : (
                        <div
                          className="picker-tile-img"
                          style={{ backgroundColor: piece.colorHex || '#d8c8b0' }}
                        />
                      )}
                      <span
                        className="outfit-collage-dot"
                        title={stage.label}
                        style={{ background: `var(--${stage.tone}-dot)` }}
                      />
                      {selected && (
                        <span className="picker-check">
                          <Check size={13} strokeWidth={3} />
                        </span>
                      )}
                    </div>
                    <div className="picker-tile-label">{piece.name}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <div className="modal-footer" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? <span className="spinner" /> : `Update Bag (${selectedIds.length})`}
          </button>
        </div>
      </div>
    </div>
  );
}
