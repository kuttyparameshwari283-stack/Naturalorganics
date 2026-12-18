import { useRef, useState } from 'react';
import { Language } from '../data/store';

const UNIT_PRESETS = ['500g', '1kg', '2kg'] as const;

interface UnitWeightPickerProps {
  id: string;
  lang: Language;
  label: string;
  value: string;
  placeholder: string;
  onChange: (nextValue: string) => void;
  inputClassName?: string;
}

export function UnitWeightPicker({
  id,
  lang,
  label,
  value,
  placeholder,
  onChange,
  inputClassName,
}: UnitWeightPickerProps) {
  const [manualMode, setManualMode] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const normalizedValue = value.trim().toLowerCase();
  const matchedPreset =
    UNIT_PRESETS.find((preset) => preset.toLowerCase() === normalizedValue) ?? null;
  const isTypeActive = manualMode || (value.trim().length > 0 && !matchedPreset);

  const handleSelectPreset = (preset: (typeof UNIT_PRESETS)[number]) => {
    setManualMode(false);
    onChange(preset);
  };

  const handleSelectManual = () => {
    setManualMode(true);
    if (matchedPreset) {
      onChange('');
    }
    window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  };

  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-[#465347]">
        {label}
      </label>

      <div
        role="group"
        aria-label={label}
        className="mt-1 grid grid-cols-4 gap-1 rounded-lg border border-[#DCE2D4] bg-[#EFF2EA] p-0.5"
      >
        {UNIT_PRESETS.map((preset) => {
          const isSelected = !manualMode && matchedPreset === preset;
          return (
            <button
              key={preset}
              type="button"
              onClick={() => handleSelectPreset(preset)}
              className={`min-h-[32px] cursor-pointer rounded-md px-1.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                isSelected
                  ? 'bg-[#1A4D2E] text-white shadow-xs'
                  : 'text-[#4E5B50] hover:bg-white/70 hover:text-[#141A15]'
              }`}
            >
              {preset}
            </button>
          );
        })}
        <button
          type="button"
          onClick={handleSelectManual}
          className={`min-h-[32px] cursor-pointer rounded-md px-1.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
            isTypeActive
              ? 'bg-[#1A4D2E] text-white shadow-xs'
              : 'text-[#4E5B50] hover:bg-white/70 hover:text-[#141A15]'
          }`}
        >
          {lang === 'ta' ? 'உள்ளிடு' : 'Type'}
        </button>
      </div>

      <input
        ref={inputRef}
        id={id}
        type="text"
        required
        value={value}
        onChange={(e) => {
          const next = e.target.value;
          const isPreset = UNIT_PRESETS.some(
            (preset) => preset.toLowerCase() === next.trim().toLowerCase()
          );
          setManualMode(!isPreset);
          onChange(next);
        }}
        placeholder={
          lang === 'ta' ? `கைமுறையாக உள்ளிடவும் (${placeholder})` : `Or type manually (${placeholder})`
        }
        className={
          inputClassName ??
          'mt-1.5 w-full rounded-lg border border-[#DCE2D4] bg-[#F7F8F4] px-3 py-2 text-sm text-[#141A15] placeholder-[#7A877B] focus:border-[#1A4D2E] focus:bg-white focus:outline-none'
        }
      />
    </div>
  );
}
