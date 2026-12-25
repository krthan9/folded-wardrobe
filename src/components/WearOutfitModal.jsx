import React, { useState } from 'react';
import { Check, Sparkles, X } from 'lucide-react';
import { CARE_STAGE_MAP } from '../lib/constants.js';

export default function WearOutfitModal({ outfit, pieces, onConfirm, onClose }) {
  // Default shirts/tops/dresses to mark dirty after wearing; outerwear/shoes/jeans stay ready
  const [dirtyIds, setDirtyIds] = useState(() =>
    pieces
      .filter((p) => p.category === 'tops' || p.category === 'dresses')
      .map((p) => p.id)
  );
  const [saving, setSaving] = useState(false);

  const toggleDirty = (id) => {
    setDirtyIds((prev) =>
      prev.includes(id) ? prev.filter((itemId) => itemId !== id) : [...prev, id]
    );
  };

  const handleConfirm = async () => {
    setSaving(true);
    try {
      await onConfirm(dirtyIds);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-sheet" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Wear “{outfit.name}”</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-secondary)' }}>
            This logs <strong>+1 wear</strong> on this outfit (now{' '}
            <strong>{Number(outfit.wearCount || 0) + 1}×</strong>) and each piece inside it.
            Tap any pieces that should go straight to <strong>Dirty</strong> afterward:
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {pieces.map((piece) => {
              const markDirty = dirtyIds.includes(piece.id);
              const stage = CARE_STAGE_MAP[piece.careStatus] || CARE_STAGE_MAP.ironed;
              return (
                <button
                  key={piece.id}
                  type="button"
                  className="wear-item-row"
                  onClick={() => toggleDirty(piece.id)}
                  style={{ width: '100%', textAlign: 'left' }}
                >
                  {piece.photoDataUrl ? (
                    <img
                      className="wear-item-thumb"
                      src={piece.photoDataUrl}
                      alt={piece.name}
                    />
                  ) : (
                    <div
                      className="wear-item-thumb"
                      style={{ backgroundColor: piece.colorHex || '#d8c8b0' }}
                    />
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13.5 }}>{piece.name}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                      Worn {piece.wearCount || 0}× · Currently {stage.label}
                    </div>
                  </div>
                  <span className={`care-pill ${markDirty ? 'dirty' : 'ironed'}`}>
                    {markDirty ? (
                      <>
                        <Check size={12} /> Move to Dirty
                      </>
                    ) : (
                      'Keep as-is'
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="modal-footer" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={handleConfirm} disabled={saving}>
            {saving ? (
              <span className="spinner" />
            ) : (
              <>
                <Sparkles size={15} /> Log Wear Today
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
