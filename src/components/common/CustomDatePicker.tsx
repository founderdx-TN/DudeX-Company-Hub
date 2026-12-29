import React, { useState, useRef, useEffect, useCallback } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';

interface CustomDatePickerProps {
  value: string; // YYYY-MM-DD
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  required?: boolean;
  label?: string;
  /** Earliest selectable date, inclusive, in YYYY-MM-DD format. */
  minDate?: string;
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const DAYS_OF_WEEK = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function parseDateStr(value: string): Date | null {
  if (!value) return null;
  const [y, m, d] = value.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function formatDisplay(value: string): string {
  if (!value) return '';
  const d = parseDateStr(value);
  if (!d) return value;
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${mm}/${dd}/${yyyy}`;
}

function toYYYYMMDD(y: number, m: number, d: number): string {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfWeek(year: number, month: number): number {
  return new Date(year, month, 1).getDay();
}

export const CustomDatePicker: React.FC<CustomDatePickerProps> = ({
  value,
  onChange,
  placeholder = 'Select date',
  className = '',
  required,
  minDate,
}) => {
  const today = new Date();
  const parsed = parseDateStr(value);

  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(parsed ? parsed.getFullYear() : today.getFullYear());
  const [viewMonth, setViewMonth] = useState(parsed ? parsed.getMonth() : today.getMonth());

  const containerRef = useRef<HTMLDivElement>(null);

  // Sync calendar view when value changes externally
  useEffect(() => {
    if (parsed) {
      setViewYear(parsed.getFullYear());
      setViewMonth(parsed.getMonth());
    }
  }, [value]);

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

  // Smart positioning: flip above if near bottom, and keep inside viewport horizontally
  const [dropUp, setDropUp] = useState(false);
  const [alignRight, setAlignRight] = useState(false);

  useEffect(() => {
    if (!open || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    setDropUp(spaceBelow < 340 && rect.top > 340);
    if (rect.left + 310 > window.innerWidth) {
      setAlignRight(true);
    } else {
      setAlignRight(false);
    }
  }, [open]);

  const minDateParsed = parseDateStr(minDate || '');
  const minMonthIndex = minDateParsed ? minDateParsed.getFullYear() * 12 + minDateParsed.getMonth() : null;
  const currentMonthIndex = viewYear * 12 + viewMonth;
  const canGoToPreviousMonth = minMonthIndex === null || currentMonthIndex > minMonthIndex;

  const prevMonth = useCallback(() => {
    if (!canGoToPreviousMonth) return;
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  }, [viewMonth, canGoToPreviousMonth]);

  const nextMonth = useCallback(() => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  }, [viewMonth]);

  const selectDay = (day: number) => {
    const selectedDate = toYYYYMMDD(viewYear, viewMonth, day);
    if (minDate && selectedDate < minDate) return;
    onChange(selectedDate);
    setOpen(false);
  };

  const handleToday = () => {
    const t = new Date();
    setViewYear(t.getFullYear());
    setViewMonth(t.getMonth());
    const todayValue = toYYYYMMDD(t.getFullYear(), t.getMonth(), t.getDate());
    if (minDate && todayValue < minDate) return;
    onChange(todayValue);
    setOpen(false);
  };

  const handleClear = () => {
    onChange('');
    setOpen(false);
  };

  // Build calendar grid
  const daysInMonth = getDaysInMonth(viewYear, viewMonth);
  const firstDay = getFirstDayOfWeek(viewYear, viewMonth);
  const daysInPrev = getDaysInMonth(viewYear, viewMonth === 0 ? 11 : viewMonth - 1);
  const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7;

  const isSelected = (day: number) => {
    if (!value) return false;
    return value === toYYYYMMDD(viewYear, viewMonth, day);
  };

  const isToday = (day: number) => {
    return (
      viewYear === today.getFullYear() &&
      viewMonth === today.getMonth() &&
      day === today.getDate()
    );
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* Input Trigger */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border bg-white dark:bg-[#1C130E] text-left cursor-pointer transition-all ${
          open
            ? 'border-[#c47917] ring-2 ring-[#c47917]/20 dark:ring-[#c47917]/40 shadow-sm'
            : 'border-[#D4C3B3] dark:border-[#4A382E] hover:border-[#B58A68]'
        } ${!value ? 'text-dudex-muted' : 'text-dudex-text dark:text-[#EDE3D9]'}`}
        aria-label="Open date picker"
      >
        <span className={`flex-1 truncate font-medium text-sm ${!value ? 'text-dudex-muted dark:text-[#8A7B72]' : ''}`}>
          {value ? formatDisplay(value) : placeholder}
        </span>
        <CalendarDays className="w-4 h-4 text-dudex-muted hover:text-[#c47917] shrink-0" />
      </button>

      {/* Calendar Popover */}
      {open && (
        <div
          className={`absolute z-50 bg-white dark:bg-[#231914] border border-[#E2D6CB] dark:border-[#3D2D24] rounded-2xl shadow-2xl overflow-hidden p-2
            ${dropUp ? 'bottom-full mb-1.5' : 'top-full mt-1.5'}
            ${alignRight ? 'right-0' : 'left-0'}`}
          style={{ width: '290px', maxWidth: 'calc(100vw - 1rem)' }}
        >
          {/* Month / Year Header with right-aligned arrows */}
          <div className="flex items-center justify-between px-3 pt-2 pb-3">
            <span className="font-bold text-base text-[#2D241F] dark:text-[#EDE3D9]">
              {MONTHS[viewMonth]} {viewYear}
            </span>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={prevMonth}
                disabled={!canGoToPreviousMonth}
                className="p-1 rounded-lg text-gray-500 hover:text-black hover:bg-gray-100 dark:hover:bg-[#2C201A] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={nextMonth}
                className="p-1 rounded-lg text-gray-500 hover:text-black hover:bg-gray-100 dark:hover:bg-[#2C201A] transition-colors"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Days of Week Header */}
          <div className="grid grid-cols-7 mb-1 text-center">
            {DAYS_OF_WEEK.map((d, i) => (
              <div key={i} className="text-xs font-semibold text-gray-500 dark:text-gray-400 py-1">
                {d}
              </div>
            ))}
          </div>

          {/* Date Grid */}
          <div className="grid grid-cols-7 gap-y-1 text-center mb-2">
            {Array.from({ length: totalCells }, (_, i) => {
              const dayNum = i - firstDay + 1;
              const isCurrentMonth = dayNum >= 1 && dayNum <= daysInMonth;
              const prevDay = daysInPrev - firstDay + i + 1;
              const nextDay = dayNum - daysInMonth;

              if (isCurrentMonth) {
                const sel = isSelected(dayNum);
                const tod = isToday(dayNum);
                const dayValue = toYYYYMMDD(viewYear, viewMonth, dayNum);
                const isBeforeMinDate = Boolean(minDate && dayValue < minDate);
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => !isBeforeMinDate && selectDay(dayNum)}
                    disabled={isBeforeMinDate}
                    aria-disabled={isBeforeMinDate}
                    className={`flex items-center justify-center text-sm h-8 w-8 mx-auto transition-all ${
                      isBeforeMinDate
                        ? 'text-gray-300 dark:text-gray-700 cursor-not-allowed line-through'
                        : sel
                        ? 'bg-[#c47917] text-white font-bold rounded-xl shadow-sm'
                        : tod
                          ? 'bg-[#EDE3D9] dark:bg-[#3D2D24] text-[#5B3828] dark:text-[#D4A373] font-bold rounded-xl'
                          : 'text-[#2D241F] dark:text-[#EDE3D9] hover:bg-[#F8F5F1] dark:hover:bg-[#2C201A] rounded-xl'
                    }`}
                  >
                    {dayNum}
                  </button>
                );
              } else if (i < firstDay) {
                return (
                  <div key={i} className="flex items-center justify-center text-sm h-8 w-8 mx-auto text-gray-300 dark:text-gray-600 font-medium">
                    {prevDay}
                  </div>
                );
              } else {
                return (
                  <div key={i} className="flex items-center justify-center text-sm h-8 w-8 mx-auto text-gray-300 dark:text-gray-600 font-medium">
                    {nextDay}
                  </div>
                );
              }
            })}
          </div>

          {/* Footer Actions matching screenshot 1 */}
          <div className="flex items-center justify-between px-3 pt-2 pb-1 border-t border-gray-100 dark:border-[#3D2D24]">
            <button
              type="button"
              onClick={handleClear}
              className="text-xs font-semibold text-[#c47917] hover:text-[#a05f0d] transition-colors"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={handleToday}
              disabled={Boolean(minDate && toYYYYMMDD(today.getFullYear(), today.getMonth(), today.getDate()) < minDate)}
              className="text-xs font-semibold text-[#c47917] hover:text-[#a05f0d] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-xs font-semibold text-gray-700 dark:text-gray-300 hover:text-black dark:hover:text-white transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};