import { useEffect, useRef, useState } from "react";
import { Check, Palette } from "lucide-react";
import { COLOR_THEMES, type ColorTheme } from "../hooks/useTheme";

export default function ThemeSelector({ value, onChange }: {
  value: ColorTheme;
  onChange: (value: ColorTheme) => void;
}) {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div ref={container} className="relative">
      <button
        ref={trigger}
        type="button"
        aria-label={`Color theme: ${COLOR_THEMES.find(preset => preset.value === value)?.label}`}
        aria-expanded={open}
        aria-controls="color-theme-options"
        onClick={() => setOpen(previous => !previous)}
        className="h-9 w-9 grid place-items-center rounded-full border border-edge2 text-accent transition-colors duration-300 hover:border-accent hover:bg-surface2"
      >
        <Palette size={16} />
      </button>
      {open && (
        <fieldset id="color-theme-options" className="absolute right-0 top-12 w-44 rounded-2xl border border-edge2 bg-surface p-2 shadow-xl">
          <legend className="sr-only">Color theme</legend>
          {COLOR_THEMES.map(preset => (
            <label key={preset.value} className="flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-sm text-ink hover:bg-surface2 focus-within:ring-2 focus-within:ring-accent">
              <input
                type="radio"
                name="color-theme"
                value={preset.value}
                checked={value === preset.value}
                onChange={() => onChange(preset.value)}
                className="sr-only"
              />
              <span className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: preset.color }} aria-hidden="true" />
              <span className="flex-1">{preset.label}</span>
              {value === preset.value && <Check size={14} className="text-accent" aria-hidden="true" />}
            </label>
          ))}
        </fieldset>
      )}
    </div>
  );
}
