import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCheck, Sparkles } from 'lucide-react';
import { CARE_STAGES, CARE_STAGE_MAP } from '../lib/constants.js';
import { formatLastWorn } from '../lib/imageUtils.js';

export default function LaundryView({
  items,
  onSetCareStatus,
  onBulkAdvance,
  onEditItem,
}) {
  const [activeStage, setActiveStage] = useState('dirty');

  const grouped = useMemo(() => {
    const map = { dirty: [], washed: [], dried: [], ironed: [] };
    for (const item of items) {
      const key = map[item.careStatus] ? item.careStatus : 'ironed';
      map[key].push(item);
    }
    return map;
  }, [items]);

  const stageMeta = CARE_STAGE_MAP[activeStage] || CARE_STAGE_MAP.dirty;
  const stageItems = grouped[activeStage] || [];

  return (
    <section>
      <div className="section-header">
        <div>
          <h1 className="section-title">Care &amp; Laundry</h1>
          <p className="section-subtitle">
            Move pieces smoothly from Dirty → Washed → Dried → Ironed
          </p>
        </div>
      </div>

      {/* 4-Stage Pipeline Counters */}
      <div className="stage-tabs" role="tablist" aria-label="Laundry pipeline stages">
        {CARE_STAGES.map((stage) => (
          <button
            key={stage.id}
            type="button"
            role="tab"
            aria-selected={activeStage === stage.id}
            className={`stage-tab ${stage.id} ${activeStage === stage.id ? 'active' : ''}`}
            onClick={() => setActiveStage(stage.id)}
          >
            <span className="stage-tab-count">{grouped[stage.id].length}</span>
            <span className="stage-tab-label">{stage.label}</span>
          </button>
        ))}
      </div>

      {/* Active Stage Summary & Bulk Move */}
      <div className="stage-header-bar">
        <div>
          <div style={{ fontWeight: 700, fontSize: 15 }}>
            {stageMeta.label} ({stageItems.length})
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
            {stageMeta.description}
          </div>
        </div>
        {stageMeta.next && stageItems.length > 0 && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onBulkAdvance(stageItems, stageMeta.next)}
          >
            <CheckCheck size={15} /> {stageMeta.bulkLabel}
          </button>
        )}
      </div>

      {stageItems.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <Sparkles size={22} />
          </div>
          <h2 className="empty-title">Nothing in {stageMeta.label}</h2>
          <p className="empty-copy">
            {activeStage === 'dirty'
              ? 'All caught up! Nothing is waiting for the washing machine.'
              : activeStage === 'ironed'
              ? 'Move washed and dried clothes here once they are crisp and ready to wear.'
              : `No clothes are currently marked as ${stageMeta.label.toLowerCase()}.`}
          </p>
        </div>
      ) : (
        <div className="laundry-list">
          {stageItems.map((item) => (
            <div key={item.id} className="laundry-row">
              {item.photoDataUrl ? (
                <img
                  className="laundry-thumb"
                  src={item.photoDataUrl}
                  alt={item.name}
                  onClick={() => onEditItem(item)}
                />
              ) : (
                <div
                  className="laundry-thumb"
                  style={{ backgroundColor: item.colorHex || '#d8c8b0' }}
                  onClick={() => onEditItem(item)}
                />
              )}

              <div className="laundry-info" onClick={() => onEditItem(item)} style={{ cursor: 'pointer' }}>
                <h2 className="laundry-name">{item.name}</h2>
                <div className="laundry-meta">
                  {item.color} · Worn {item.wearCount || 0}× · {formatLastWorn(item.lastWornAt)}
                </div>
              </div>

              <div className="laundry-actions">
                {stageMeta.prev && (
                  <button
                    type="button"
                    className="icon-btn"
                    title={`Move back to ${CARE_STAGE_MAP[stageMeta.prev].label}`}
                    onClick={() => onSetCareStatus(item, stageMeta.prev)}
                    aria-label={`Move back to ${CARE_STAGE_MAP[stageMeta.prev].label}`}
                  >
                    <ArrowLeft size={16} />
                  </button>
                )}
                {stageMeta.next ? (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onSetCareStatus(item, stageMeta.next)}
                  >
                    {stageMeta.nextLabel} <ArrowRight size={14} />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onSetCareStatus(item, 'dirty')}
                  >
                    Mark Dirty
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
