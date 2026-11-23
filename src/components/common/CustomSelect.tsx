import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
}

interface CustomSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  label?: string;
}

export const CustomSelect: React.FC<CustomSelectProps> = ({
  value,
  onChange,
  options,
  placeholder = 'Select option',
  className = '',
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    function handler(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  // Smart positioning: flip above if near bottom
  const [dropUp, setDropUp] = useState(false);
  useEffect(() => {
    if (!open || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    setDropUp(spaceBelow < 220 && rect.top > 220);
  }, [open]);

  const handleSelect = (optValue: string) => {
    onChange(optValue);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen(!open)}
        className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border bg-white dark:bg-[#1C130E] text-left cursor-pointer select-none transition-all
          ${open
            ? 'border-[#8B6046] ring-2 ring-[#8B6046]/20 dark:ring-[#8B6046]/40 shadow-sm'
            : 'border-[#D4C3B3] dark:border-[#4A382E] hover:border-[#8B6046]'
          }
          ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        <span className={`flex-1 truncate text-sm ${!selected ? 'text-gray-400 dark:text-[#8A7B72]' : 'text-gray-800 dark:text-[#EDE3D9] font-medium'}`}>
          {selected ? selected.label : placeholder}
        </span>
        {open
          ? <ChevronUp className="w-4 h-4 text-gray-500 dark:text-[#B58A68] shrink-0" />
          : <ChevronDown className="w-4 h-4 text-gray-500 dark:text-[#B58A68] shrink-0" />
        }
      </button>

      {/* Dropdown Panel matching screenshot 2 */}
      {open && (
        <div
          ref={listRef}
          role="listbox"
          className={`absolute z-50 left-0 right-0 bg-white dark:bg-[#231914] border border-[#E2D6CB] dark:border-[#3D2D24] rounded-2xl shadow-2xl overflow-hidden py-1
            ${dropUp ? 'bottom-full mb-1.5' : 'top-full mt-1.5'}`}
          style={{ maxHeight: '240px', overflowY: 'auto' }}
        >
          {options.map((opt, i) => {
            const isActive = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isActive}
                onClick={() => handleSelect(opt.value)}
                className={`w-full text-left px-4 py-3 text-sm transition-colors block
                  ${isActive
                    ? 'bg-[#EDE3D9] dark:bg-[#2C201A] text-[#5B3828] dark:text-[#D4A373] font-semibold'
                    : 'text-[#2D241F] dark:text-[#EDE3D9] hover:bg-[#F8F5F1] dark:hover:bg-[#1C130E] hover:text-[#5B3828] dark:hover:text-[#D4A373]'
                  }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

