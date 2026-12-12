"use client";
import { useEffect, useRef, useState } from "react";
import { Button } from "./ui";

const W = 450, H = 600; // 3:4 passport/ID ratio

/** Crops a photo to a passport-style 3:4 frame on a white background. */
export function PhotoCropper({ file, onCancel, onDone }: { file: File; onCancel: () => void; onDone: (b: Blob) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [img, setImg] = useState<ImageBitmap>();
  const [zoom, setZoom] = useState(1.1);
  const [x, setX] = useState(0);
  const [y, setY] = useState(-0.1);
  const [bright, setBright] = useState(1.05);

  useEffect(() => { createImageBitmap(file).then(setImg); }, [file]);
  useEffect(() => {
    if (!img || !canvas.current) return;
    const ctx = canvas.current.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);
    const base = Math.max(W / img.width, H / img.height) * zoom;
    const w = img.width * base, h = img.height * base;
    const maxX = Math.max(0, (w - W) / 2), maxY = Math.max(0, (h - H) / 2);
    ctx.filter = `brightness(${bright}) contrast(1.05)`;
    ctx.drawImage(img, (W - w) / 2 - x * maxX, (H - h) / 2 - y * maxY, w, h);
    ctx.filter = "none";
  }, [img, zoom, x, y, bright]);

  const save = () => canvas.current?.toBlob((b) => b && onDone(b), "image/webp", 0.82);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4">
      <div className="grid w-full max-w-2xl gap-6 rounded-3xl bg-white p-6 sm:grid-cols-[240px_1fr]">
        <div className="relative mx-auto">
          <canvas ref={canvas} width={W} height={H} className="h-[320px] w-[240px] rounded-xl ring-1 ring-slate-300" />
          {/* face guide */}
          <div className="pointer-events-none absolute left-1/2 top-[14%] h-[52%] w-[56%] -translate-x-1/2 rounded-[50%] border-2 border-dashed border-amber-400/80" />
        </div>
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-bold">Make it an ID-style photo</h2>
            <p className="text-sm text-slate-500">Fit your face inside the oval. Passport size (3:4), white background.</p>
          </div>
          <Slider label="Zoom" min={1} max={3} step={0.01} v={zoom} set={setZoom} />
          <Slider label="Left / right" min={-1} max={1} step={0.01} v={x} set={setX} />
          <Slider label="Up / down" min={-1} max={1} step={0.01} v={y} set={setY} />
          <Slider label="Brightness" min={0.8} max={1.4} step={0.01} v={bright} set={setBright} />
          <ul className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
            <li>✓ Plain light wall behind you</li>
            <li>✓ Formal shirt, face straight to camera</li>
            <li>✓ Good daylight, no caps or sunglasses</li>
          </ul>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onCancel}>Cancel</Button>
            <Button onClick={save} disabled={!img}>Use this photo</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Slider({ label, min, max, step, v, set }: { label: string; min: number; max: number; step: number; v: number; set: (n: number) => void }) {
  return (
    <div>
      <p className="text-xs font-semibold text-slate-600">{label}</p>
      <input type="range" min={min} max={max} step={step} value={v} onChange={(e) => set(Number(e.target.value))} className="w-full border-0 p-0 accent-amber-500" />
    </div>
  );
}
