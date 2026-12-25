import React, { useRef, useState } from 'react';
import { Camera, Heart, ImagePlus, Minus, Plus, Shirt, Trash2, X } from 'lucide-react';
import {
  CARE_STAGES,
  COLOR_SWATCHES,
  ITEM_CATEGORIES,
  OCCASIONS,
  SEASONS,
} from '../lib/constants.js';
import { compressImageFile } from '../lib/imageUtils.js';

export default function ItemModal({ item, onSave, onDelete, onClose }) {
  const isEditing = Boolean(item?.id);
  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);

  const [name, setName] = useState(item?.name || '');
  const [category, setCategory] = useState(item?.category || 'tops');
  const [color, setColor] = useState(item?.color || 'Ivory');
  const [colorHex, setColorHex] = useState(item?.colorHex || '#F3EFE6');
  const [season, setSeason] = useState(item?.season || 'all');
  const [occasion, setOccasion] = useState(item?.occasion || 'casual');
  const [careStatus, setCareStatus] = useState(item?.careStatus || 'ironed');
  const [favorite, setFavorite] = useState(Boolean(item?.favorite));
  const [wearCount, setWearCount] = useState(Number(item?.wearCount || 0));
  const [photoDataUrl, setPhotoDataUrl] = useState(item?.photoDataUrl || '');
  const [notes, setNotes] = useState(item?.notes || '');
  const [compressing, setCompressing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleFilePick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setCompressing(true);
    try {
      const compressed = await compressImageFile(file);
      setPhotoDataUrl(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process image.');
    } finally {
      setCompressing(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Please enter a name for this item.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await onSave({
        name: trimmedName.slice(0, 80),
        category,
        color: color.trim().slice(0, 40) || 'Neutral',
        colorHex: /^#[0-9a-fA-F]{6}$/.test(colorHex) ? colorHex : '#D8C8B0',
        season,
        occasion,
        careStatus,
        favorite,
        wearCount: Math.max(0, Math.min(10000, Math.round(Number(wearCount) || 0))),
        photoDataUrl,
        notes: notes.trim().slice(0, 400),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save this piece.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <form
        className="modal-sheet"
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 className="modal-title">{isEditing ? 'Edit Piece' : 'Add to Closet'}</h2>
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

          {/* Photo capture / gallery upload */}
          <div className="photo-uploader">
            <div className="photo-preview-box">
              {compressing ? (
                <span className="spinner" />
              ) : photoDataUrl ? (
                <img src={photoDataUrl} alt="Garment preview" />
              ) : (
                <Shirt size={28} />
              )}
            </div>
            <div className="photo-upload-actions">
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                hidden
                onChange={handleFilePick}
              />
              <input
                ref={galleryInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={handleFilePick}
              />
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => cameraInputRef.current?.click()}
                disabled={compressing}
              >
                <Camera size={15} /> Take Photo
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => galleryInputRef.current?.click()}
                disabled={compressing}
              >
                <ImagePlus size={15} /> Choose from Gallery
              </button>
              {photoDataUrl && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ alignSelf: 'flex-start', padding: '3px 6px' }}
                  onClick={() => setPhotoDataUrl('')}
                >
                  Remove photo
                </button>
              )}
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="item-name">
              Item name
            </label>
            <input
              id="item-name"
              className="input"
              type="text"
              maxLength={80}
              placeholder="e.g., White Linen Shirt"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          {/* Care Status Lifecycle */}
          <div className="field">
            <span className="field-label">Current status</span>
            <div className="segmented-care">
              {CARE_STAGES.map((stage) => (
                <button
                  key={stage.id}
                  type="button"
                  className={`segmented-care-btn ${stage.id} ${
                    careStatus === stage.id ? 'active' : ''
                  }`}
                  onClick={() => setCareStatus(stage.id)}
                >
                  {stage.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field-grid-2">
            <div className="field">
              <label className="field-label" htmlFor="item-category">
                Category
              </label>
              <select
                id="item-category"
                className="select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {ITEM_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="item-occasion">
                Occasion
              </label>
              <select
                id="item-occasion"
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
          </div>

          <div className="field-grid-2">
            <div className="field">
              <label className="field-label" htmlFor="item-season">
                Season
              </label>
              <select
                id="item-season"
                className="select"
                value={season}
                onChange={(e) => setSeason(e.target.value)}
              >
                {SEASONS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="item-color">
                Color label
              </label>
              <input
                id="item-color"
                className="input"
                type="text"
                maxLength={40}
                value={color}
                onChange={(e) => setColor(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <span className="field-label">Quick color swatch</span>
            <div className="swatch-row">
              {COLOR_SWATCHES.map((swatch) => (
                <button
                  key={swatch.name}
                  type="button"
                  title={swatch.name}
                  aria-label={swatch.name}
                  className={`swatch-btn ${colorHex === swatch.hex ? 'active' : ''}`}
                  style={{ backgroundColor: swatch.hex }}
                  onClick={() => {
                    setColor(swatch.name);
                    setColorHex(swatch.hex);
                  }}
                />
              ))}
            </div>
          </div>

          <div className="field-grid-2">
            <div className="field">
              <span className="field-label">Times worn</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setWearCount((n) => Math.max(0, n - 1))}
                  aria-label="Decrease wear count"
                >
                  <Minus size={14} />
                </button>
                <span style={{ minWidth: 28, textAlign: 'center', fontWeight: 700 }}>
                  {wearCount}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setWearCount((n) => Math.min(10000, n + 1))}
                  aria-label="Increase wear count"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>
            <div className="field">
              <span className="field-label">Favorite</span>
              <button
                type="button"
                className={`btn btn-sm ${favorite ? 'btn-danger' : 'btn-secondary'}`}
                onClick={() => setFavorite((prev) => !prev)}
                style={{ justifyContent: 'flex-start' }}
              >
                <Heart size={15} fill={favorite ? 'currentColor' : 'none'} />
                {favorite ? 'Favorited' : 'Mark favorite'}
              </button>
            </div>
          </div>

          <div className="field">
            <label className="field-label" htmlFor="item-notes">
              Care or styling notes
            </label>
            <textarea
              id="item-notes"
              className="textarea"
              maxLength={400}
              placeholder="e.g., Cold wash only, steam before wearing..."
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
              onClick={() => onDelete(item)}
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
            <button type="submit" className="btn btn-primary" disabled={saving || compressing}>
              {saving ? <span className="spinner" /> : isEditing ? 'Save Changes' : 'Add Piece'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
