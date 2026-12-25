import React, { useState } from 'react';
import { Check, Heart, Trash2, X } from 'lucide-react';
import { CARE_STAGE_MAP, OCCASIONS } from '../lib/constants.js';

export default function OutfitModal({ outfit, items, onSave, onDelete, onClose }) {
  const isEditing = Boolean(outfit?.id);
  const [name, setName] = useState(outfit?.name || '');
  const [occasion, setOccasion] = useState(outfit?.occasion || 'casual');
  const [selectedIds, setSelectedIds] = useState(
    () => (outfit?.itemIds || []).filter((id) => items.some((item) => item.id === id))
  );
  const [favorite, setFavorite] = useState(Boolean(outfit?.favorite));
  const [notes, setNotes] = useState(outfit?.notes || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const toggleItem = (id) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((itemId) => itemId !== id);
      if (prev.length >= 12) return prev;
      return [...prev, id];
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Give your outfit a name.');
      return;
    }
    if (selectedIds.length === 0) {
      setError('Pick at least one item for this outfit.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await onSave({
        name: name.trim().slice(0, 80),
        occasion,
        itemIds: selectedIds,
        favorite,
        notes: notes.trim().slice(0, 400),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save outfit.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <form className="modal-sheet" onSubmit={handleSubmit} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">{isEditing ? 'Edit Outfit' : 'New Outfit'}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {error && (
            <div className="alert-banner" style={{ width: '100%', margin: 0 }} role="alert">
              <span>{error}</span>
            </div>
          )}

          <div className="field">
            <label className="field-label" htmlFor="outfit-name">
              Outfit name
            </label>
            <input
              id="outfit-name"
              className="input"
              maxLength={80}
              placeholder="e.g., Monday Studio Look"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="field-grid-2">
            <div className="field">
              <label className="field-label" htmlFor="outfit-occasion">
                Occasion
              </label>
              <select
                id="outfit-occasion"
                className="select"
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
              >
                {OCCASIONS.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <span className="field-label">Favorite</span>
              <button
                type="button"
                className={`btn btn-sm ${favorite ? 'btn-danger' : 'btn-secondary'}`}
                onClick={() => setFavorite((prev) => !prev)}
                style={{ justifyContent: 'flex-start', height: 41 }}
              >
                <Heart size={15} fill={favorite ? 'currentColor' : 'none'} />
                {favorite ? 'Favorited' : 'Favorite outfit'}
              </button>
            </div>
          </div>

          <div className="field">
            <span className="field-label">
              Choose pieces ({selectedIds.length}/12 selected)
            </span>
            {items.length === 0 ? (
              <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-muted)' }}>
                Add some clothes to your closet first to combine them into outfits.
              </p>
            ) : (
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
                            style={{
                              backgroundColor: piece.colorHex || '#d8c8b0',
                              display: 'grid',
                              placeItems: 'center',
                            }}
                          />
                        )}
                        <span
                          className={`outfit-collage-dot`}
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
            )}
          </div>

          <div className="field">
            <label className="field-label" htmlFor="outfit-notes">
              Notes
            </label>
            <textarea
              id="outfit-notes"
              className="textarea"
              maxLength={400}
              placeholder="Weather or styling notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>

        <div className="modal-footer">
          {isEditing && onDelete ? (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => onDelete(outfit)}
              disabled={saving}
            >
              <Trash2 size={15} /> Delete
            </button>
          ) : (
            <span />
          )}
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <span className="spinner" /> : isEditing ? 'Save Outfit' : 'Create Outfit'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
