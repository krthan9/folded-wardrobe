import React, { useState } from 'react';
import { Trash2, X } from 'lucide-react';

export default function TripModal({ trip, onSave, onDelete, onClose }) {
  const isEditing = Boolean(trip?.id);
  const [name, setName] = useState(trip?.name || '');
  const [destination, setDestination] = useState(trip?.destination || '');
  const [startDate, setStartDate] = useState(trip?.startDate || '');
  const [endDate, setEndDate] = useState(trip?.endDate || '');
  const [notes, setNotes] = useState(trip?.notes || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Enter a name for your trip or packing list.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await onSave({
        name: name.trim().slice(0, 80),
        destination: destination.trim().slice(0, 80),
        startDate: startDate.slice(0, 20),
        endDate: endDate.slice(0, 20),
        notes: notes.trim().slice(0, 400),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save packing list.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <form className="modal-sheet" onSubmit={handleSubmit} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">{isEditing ? 'Edit Trip' : 'New Packing List'}</h2>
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
            <label className="field-label" htmlFor="trip-name">
              Trip name
            </label>
            <input
              id="trip-name"
              className="input"
              maxLength={80}
              placeholder="e.g., Weekend in Jaipur"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="trip-destination">
              Destination
            </label>
            <input
              id="trip-destination"
              className="input"
              maxLength={80}
              placeholder="e.g., Jaipur"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
            />
          </div>
          <div className="field-grid-2">
            <div className="field">
              <label className="field-label" htmlFor="trip-start">
                Start date
              </label>
              <input
                id="trip-start"
                className="input"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="trip-end">
                End date
              </label>
              <input
                id="trip-end"
                className="input"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="trip-notes">
              Notes
            </label>
            <textarea
              id="trip-notes"
              className="textarea"
              maxLength={400}
              placeholder="Weather, dress code, laundry reminders..."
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
              onClick={() => onDelete(trip)}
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
              {saving ? <span className="spinner" /> : isEditing ? 'Save Trip' : 'Create List'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
