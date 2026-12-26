import { Ban, Check } from 'lucide-react';
import { backgroundSrc } from '../reader/scenery';
import './ReadingBackgroundPicker.css';

/**
 * The grid of reading backgrounds, shared by the reader panel and the admin
 * preview. Hovering or focusing a card previews it through `onPreview`.
 */
export default function ReadingBackgroundPicker({
  backgrounds = [],
  selectedId = null,
  onSelect,
  onPreview,
  loading = false,
  error = '',
  note = '',
  saving = false,
}) {
  return (
    <div className="reading-bg">
      <div className="reading-bg__head">
        <p className="reading-bg__hint">An optional image behind your book. Your choice is remembered.</p>
        {saving ? <span className="reading-bg__saving" role="status">Saving…</span> : null}
      </div>

      {error ? <p className="reading-bg__error" role="alert">{error}</p> : null}

      <div className="reading-bg__grid" role="listbox" aria-label="Reading backgrounds">
        <button
          type="button"
          role="option"
          aria-selected={!selectedId}
          className={`reading-bg__card${!selectedId ? ' is-selected' : ''}`}
          onClick={() => onSelect(null)}
          onMouseEnter={() => onPreview?.(null)}
          onMouseLeave={() => onPreview?.(undefined)}
          onFocus={() => onPreview?.(null)}
          onBlur={() => onPreview?.(undefined)}
        >
          <span className="reading-bg__none" aria-hidden="true"><Ban size={20} /></span>
          <span className="reading-bg__meta">
            <strong>Default</strong>
            <small>No background</small>
          </span>
          {!selectedId ? <Check className="reading-bg__check" size={16} aria-hidden="true" /> : null}
        </button>

        {backgrounds.map((background) => (
          <button
            key={background.id}
            type="button"
            role="option"
            aria-selected={background.id === selectedId}
            className={`reading-bg__card${background.id === selectedId ? ' is-selected' : ''}`}
            onClick={() => onSelect(background)}
            onMouseEnter={() => onPreview?.(background)}
            onMouseLeave={() => onPreview?.(undefined)}
            onFocus={() => onPreview?.(background)}
            onBlur={() => onPreview?.(undefined)}
          >
            <img
              className="reading-bg__image"
              src={backgroundSrc(background, { small: true })}
              alt=""
              loading="lazy"
              decoding="async"
            />
            <span className="reading-bg__meta">
              <strong>{background.name}</strong>
              <small>{background.category}</small>
            </span>
            {background.id === selectedId ? <Check className="reading-bg__check" size={16} aria-hidden="true" /> : null}
          </button>
        ))}
      </div>

      {note ? <p className="reading-bg__hint" role="status">{note}</p> : null}
      {loading ? <p className="reading-bg__hint" role="status">Loading backgrounds…</p> : null}
      {!loading && !error && backgrounds.length === 0 ? (
        <p className="reading-bg__hint">No backgrounds have been published yet. The default look stays.</p>
      ) : null}
    </div>
  );
}
