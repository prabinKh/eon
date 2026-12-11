import { useCallback, useEffect, useRef, useState } from "react";
import { Pipette } from "lucide-react";
import { hexToRgb, normalizeHex, rgbToHex } from "@/lib/theme";

/* ---------- HSV helpers (the picker square works in HSV) ---------- */

type Hsv = { h: number; s: number; v: number };

function hexToHsv(hex: string): Hsv {
  const [r, g, b] = hexToRgb(hex).map((n) => n / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: max ? d / max : 0, v: max };
}

function hsvToHex({ h, s, v }: Hsv): string {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  const [r, g, b] =
    h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Drag helper: calls onMove with the pointer position inside the element (0..1) */
function useDrag(onMove: (x: number, y: number) => void) {
  const ref = useRef<HTMLDivElement>(null);
  const move = useCallback(
    (e: PointerEvent | React.PointerEvent) => {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      onMove(clamp01((e.clientX - r.left) / r.width), clamp01((e.clientY - r.top) / r.height));
    },
    [onMove]
  );
  const onPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    move(e);
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  return { ref, onPointerDown };
}

export interface SwatchGroup {
  label: string;
  colors: string[];
}

interface ColorPickerProps {
  value: string;
  onChange: (hex: string) => void;
  swatchGroups?: SwatchGroup[];
}

type EyeDropperCtor = new () => { open: () => Promise<{ sRGBHex: string }> };

/** Saturation/brightness square, hue slider, eyedropper, hex input and swatches */
export function ColorPicker({ value, onChange, swatchGroups = [] }: ColorPickerProps) {
  const [hsv, setHsv] = useState<Hsv>(() => hexToHsv(normalizeHex(value) || "#000000"));
  // Latest HSV for the drag handlers (they live across renders while dragging)
  const hsvRef = useRef(hsv);
  hsvRef.current = hsv;
  const [hexText, setHexText] = useState((normalizeHex(value) || "#000000").slice(1));
  const lastEmitted = useRef(normalizeHex(value));

  // Follow outside changes (preset, reset) without fighting the user's own dragging
  useEffect(() => {
    const hex = normalizeHex(value);
    if (hex && hex !== lastEmitted.current) {
      lastEmitted.current = hex;
      setHsv((prev) => {
        const next = hexToHsv(hex);
        // keep the hue when the new color is grey (hue is undefined there)
        return next.s === 0 ? { ...next, h: prev.h } : next;
      });
      setHexText(hex.slice(1));
    }
  }, [value]);

  const emit = useCallback(
    (next: Hsv) => {
      hsvRef.current = next;
      setHsv(next);
      const hex = hsvToHex(next);
      setHexText(hex.slice(1));
      if (hex !== lastEmitted.current) {
        lastEmitted.current = hex;
        onChange(hex);
      }
    },
    [onChange]
  );

  const sv = useDrag(useCallback((x: number, y: number) => emit({ ...hsvRef.current, s: x, v: 1 - y }), [emit]));
  const hue = useDrag(useCallback((x: number) => emit({ ...hsvRef.current, h: Math.min(359.9, x * 360) }), [emit]));

  const setFromHex = (raw: string) => {
    const hex = normalizeHex(raw);
    if (!hex) {
      setHexText((lastEmitted.current || "#000000").slice(1));
      return;
    }
    emit(hexToHsv(hex));
  };

  const EyeDropper = (window as unknown as { EyeDropper?: EyeDropperCtor }).EyeDropper;
  const pickFromScreen = async () => {
    if (!EyeDropper) return;
    try {
      const { sRGBHex } = await new EyeDropper().open();
      setFromHex(sRGBHex);
    } catch {
      /* cancelled */
    }
  };

  const current = hsvToHex(hsv);
  const [r, g, b] = hexToRgb(current);
  const pureHue = hsvToHex({ h: hsv.h, s: 1, v: 1 });

  return (
    <div className="w-[264px] space-y-3 select-none">
      {/* Saturation (left→right) and brightness (top→bottom) */}
      <div
        ref={sv.ref}
        onPointerDown={sv.onPointerDown}
        className="relative h-44 w-full rounded-lg cursor-crosshair touch-none"
        style={{ background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, ${pureHue})` }}
        role="slider"
        aria-label="Saturation and brightness"
        aria-valuetext={current}
      >
        <span
          className="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.35)] pointer-events-none"
          style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, background: current }}
        />
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={pickFromScreen}
          disabled={!EyeDropper}
          title={EyeDropper ? "Pick a color from the screen" : "Eyedropper needs Chrome or Edge"}
          className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-40"
          aria-label="Pick a color from the screen"
        >
          <Pipette size={16} />
        </button>
        {/* Hue */}
        <div
          ref={hue.ref}
          onPointerDown={hue.onPointerDown}
          className="relative h-3.5 flex-1 rounded-full cursor-pointer touch-none"
          style={{ background: "linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)" }}
          role="slider"
          aria-label="Hue"
          aria-valuemin={0}
          aria-valuemax={360}
          aria-valuenow={Math.round(hsv.h)}
        >
          <span
            className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.35)] pointer-events-none"
            style={{ left: `${(hsv.h / 360) * 100}%`, background: pureHue }}
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className="px-2.5 py-1.5 rounded-lg border border-border text-xs font-semibold text-muted-foreground">Hex</span>
        <div className="flex flex-1 items-center rounded-lg border border-border bg-background px-2 focus-within:ring-2 focus-within:ring-primary/30">
          <span className="text-xs text-muted-foreground">#</span>
          <input
            value={hexText}
            onChange={(e) => setHexText(e.target.value.replace(/[^0-9a-f]/gi, "").slice(0, 6).toUpperCase())}
            onBlur={(e) => setFromHex(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                setFromHex(e.currentTarget.value);
              }
            }}
            className="w-full bg-transparent py-1.5 pl-1 text-xs font-mono font-semibold uppercase outline-none"
            aria-label="Hex color"
            maxLength={6}
          />
        </div>
        <span className="text-[10px] font-mono text-muted-foreground whitespace-nowrap" title="RGB">
          {r},{g},{b}
        </span>
      </div>

      {swatchGroups.map((group) =>
        group.colors.length ? (
          <div key={group.label} className="space-y-1.5 border-t border-border pt-2.5">
            <p className="text-[11px] font-semibold text-muted-foreground">{group.label}</p>
            <div className="grid grid-cols-9 gap-1.5">
              {group.colors.map((c) => (
                <button
                  key={`${group.label}-${c}`}
                  type="button"
                  onClick={() => setFromHex(c)}
                  title={c}
                  aria-label={`Use ${c}`}
                  className={`h-6 w-6 rounded-md border shadow-sm transition-transform hover:scale-110 ${
                    c.toUpperCase() === current ? "ring-2 ring-primary ring-offset-1" : "border-black/10"
                  }`}
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>
        ) : null
      )}
    </div>
  );
}
