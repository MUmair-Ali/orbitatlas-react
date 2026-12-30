import { memo, useCallback, useEffect, useId, useRef, useState } from 'react';
import { HiOutlineChevronDown, HiOutlineCheck } from 'react-icons/hi2';
import './styles/AtlasSelect.css';

/**
 * Custom accessible editorial dropdown replacing raw browser <select>.
 * Supports keyboard navigation (ArrowUp/Down, Enter, Escape) and smooth transitions.
 */
const AtlasSelect = memo(({ label, value, options, onChange }) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const listboxId = useId();
  const labelId = useId();

  const selectedOption =
    options.find((opt) => opt.value === value) || options[0];

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        close();
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, close]);

  const handleSelect = (nextValue) => {
    onChange(nextValue);
    close();
  };

  const handleTriggerKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const idx = options.findIndex((o) => o.value === value);
      const delta = e.key === 'ArrowDown' ? 1 : -1;
      const next = options[(idx + delta + options.length) % options.length];
      if (next) onChange(next.value);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setOpen((prev) => !prev);
    }
  };

  return (
    <div ref={rootRef} className={`atlas-select ${open ? 'is-open' : ''}`}>
      {label && (
        <span id={labelId} className="atlas-select-label mono">
          {label}
        </span>
      )}
      <div className="atlas-select-wrap">
        <button
          type="button"
          className="atlas-select-trigger"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-labelledby={label ? `${labelId}` : undefined}
          aria-controls={listboxId}
          onClick={() => setOpen((prev) => !prev)}
          onKeyDown={handleTriggerKeyDown}
        >
          <span className="atlas-select-value">{selectedOption?.label}</span>
          <HiOutlineChevronDown
            className="atlas-select-chevron"
            aria-hidden="true"
          />
        </button>

        <ul
          id={listboxId}
          role="listbox"
          className="atlas-select-menu"
          aria-hidden={!open}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={isSelected}
              >
                <button
                  type="button"
                  tabIndex={open ? 0 : -1}
                  className={`atlas-select-option ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => handleSelect(opt.value)}
                >
                  <span>{opt.label}</span>
                  {isSelected && (
                    <HiOutlineCheck
                      className="atlas-select-check"
                      aria-hidden="true"
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
});

export default AtlasSelect;
