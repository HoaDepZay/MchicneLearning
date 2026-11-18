import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

export default function Dropdown({
  value,
  onChange,
  options = [],
  placeholder = "Chọn một mục...",
  className = "",
  size = "md",
  disabled = false
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  // Normalize options to [{ value, label }]
  const normalizedOptions = options.map(opt => {
    if (typeof opt === 'object' && opt !== null) {
      return {
        value: opt.value,
        label: opt.label !== undefined ? opt.label : String(opt.value),
        desc: opt.desc,
        disabled: opt.disabled
      };
    }
    return { value: opt, label: String(opt) };
  });

  const selectedOption = normalizedOptions.find(opt => String(opt.value) === String(value));

  // Click outside to close
  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleSelect = (val) => {
    onChange(val);
    setIsOpen(false);
  };

  const isSmall = size === 'sm';

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between text-left font-semibold transition cursor-pointer select-none border rounded-lg bg-white text-black ${
          isOpen 
            ? 'border-black ring-1 ring-black' 
            : 'border-neutral-300 hover:border-black'
        } ${
          isSmall 
            ? 'py-1.5 px-3 text-xs' 
            : 'py-2 px-3.5 text-xs'
        } ${disabled ? 'opacity-50 cursor-not-allowed bg-neutral-100' : ''}`}
      >
        <span className="truncate pr-2">
          {selectedOption ? selectedOption.label : <span className="text-neutral-400 font-normal">{placeholder}</span>}
        </span>
        <ChevronDown 
          className={`w-3.5 h-3.5 text-neutral-400 transition-transform duration-200 shrink-0 ${
            isOpen ? 'rotate-180 text-black' : ''
          }`} 
        />
      </button>

      {/* Floating Menu */}
      {isOpen && (
        <div 
          className="absolute z-50 mt-1 w-full min-w-[140px] bg-white border border-neutral-200 rounded-xl shadow-xl overflow-hidden py-1 max-h-60 overflow-y-auto animate-scaleUp"
          style={{ animationDuration: '150ms' }}
        >
          {normalizedOptions.map((opt) => {
            const isSelected = String(opt.value) === String(value);
            return (
              <button
                key={String(opt.value)}
                type="button"
                disabled={opt.disabled}
                onClick={() => !opt.disabled && handleSelect(opt.value)}
                className={`w-full flex items-center justify-between text-left px-3.5 py-2 text-xs transition cursor-pointer ${
                  opt.disabled 
                    ? 'opacity-40 cursor-not-allowed bg-neutral-50' 
                    : isSelected 
                      ? 'bg-black text-white font-bold' 
                      : 'text-neutral-800 hover:bg-neutral-100 hover:text-black font-medium'
                }`}
              >
                <div className="truncate pr-2">
                  <span className="block truncate">{opt.label}</span>
                  {opt.desc && (
                    <span className={`block text-[10px] mt-0.5 truncate ${isSelected ? 'text-neutral-300' : 'text-neutral-400'}`}>
                      {opt.desc}
                    </span>
                  )}
                </div>
                {isSelected && (
                  <Check className="w-3.5 h-3.5 text-white shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
