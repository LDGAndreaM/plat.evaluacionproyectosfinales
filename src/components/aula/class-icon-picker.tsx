"use client";

import { ImagePlus, Loader2, Search, Trash2 } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { ClassBadge } from "@/components/aula/stat-card";
import { Input } from "@/components/ui/form";
import { CLASS_IMAGES_BUCKET, ICON_GROUPS } from "@/lib/aula/class-icons";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type Mode = "initials" | "icon" | "photo";
const SIZE = 512;
const MAX_MB = 10;

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Recorta al centro en cuadrado y la reduce a 512 px (WEBP) para que cargue rápido. */
async function squareImage(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const side = Math.min(bmp.width, bmp.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.min(SIZE, side);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Tu navegador no pudo procesar la imagen.");
  ctx.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
  bmp.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("No se pudo convertir la imagen."))), "image/webp", 0.88),
  );
}

export function ClassIconPicker({
  name,
  color,
  defaultIcon,
  defaultImage,
}: {
  name: string;
  color: string;
  defaultIcon?: string | null;
  defaultImage?: string | null;
}) {
  const [mode, setMode] = useState<Mode>(defaultImage ? "photo" : defaultIcon ? "icon" : "initials");
  const [icon, setIcon] = useState(defaultIcon ?? "");
  const [image, setImage] = useState(defaultImage ?? "");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const groups = useMemo(() => {
    const q = norm(query.trim());
    if (!q) return ICON_GROUPS;
    return ICON_GROUPS.map((g) => ({ ...g, icons: g.icons.filter((i) => norm(`${i.label} ${i.tags}`).includes(q)) })).filter((g) => g.icons.length);
  }, [query]);

  async function upload(file: File | undefined) {
    setError(null);
    if (!file) return;
    if (!/^image\/(png|jpe?g|webp|gif|heic|heif)$/i.test(file.type)) return setError("Elige una imagen PNG, JPG o WEBP.");
    if (file.size > MAX_MB * 1024 * 1024) return setError(`La imagen debe pesar menos de ${MAX_MB} MB.`);
    setLoading(true);
    try {
      const blob = await squareImage(file);
      const supabase = createClient();
      const { data } = await supabase.auth.getClaims();
      const uid = data?.claims?.sub;
      if (!uid) throw new Error("Tu sesión expiró. Vuelve a iniciar sesión.");
      const path = `${uid}/${crypto.randomUUID()}.webp`;
      const { error: upErr } = await supabase.storage.from(CLASS_IMAGES_BUCKET).upload(path, blob, { contentType: "image/webp", cacheControl: "31536000" });
      if (upErr) throw new Error(upErr.message);
      setImage(supabase.storage.from(CLASS_IMAGES_BUCKET).getPublicUrl(path).data.publicUrl);
      setMode("photo");
    } catch (e) {
      setError((e as Error).message || "No se pudo subir la imagen.");
    } finally {
      setLoading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const shownIcon = mode === "icon" ? icon : null;
  const shownImage = mode === "photo" ? image : null;

  return (
    <div className="space-y-3">
      <input type="hidden" name="icon" value={mode === "icon" ? icon : ""} />
      <input type="hidden" name="image_url" value={mode === "photo" ? image : ""} />
      <div className="flex flex-wrap items-center gap-4">
        <ClassBadge color={color} name={name || "Grupo"} icon={shownIcon} image={shownImage} className="size-16 text-xl" />
        <div role="radiogroup" aria-label="Imagen del grupo" className="inline-flex rounded-xl bg-slate-100 p-1 text-sm">
          {(
            [
              ["initials", "Iniciales"],
              ["icon", "Ícono"],
              ["photo", "Foto"],
            ] as const
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={mode === m}
              onClick={() => {
                setMode(m);
                if (m === "icon" && !icon) setIcon(ICON_GROUPS[0].icons[0].key);
                if (m === "photo" && !image) fileRef.current?.click();
              }}
              className={cn("rounded-lg px-3 py-1.5 font-medium text-slate-600", mode === m && "bg-white text-violet-800 shadow-sm")}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => upload(e.target.files?.[0])} />

      {mode === "icon" && (
        <div className="rounded-xl border border-slate-200 p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input aria-label="Buscar ícono" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar: tipografía, código, foto…" className="pl-9" />
          </div>
          <div className="mt-3 max-h-72 space-y-3 overflow-y-auto pr-1">
            {groups.map((g) => (
              <div key={g.title}>
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">{g.title}</p>
                <div role="radiogroup" aria-label={g.title} className="grid grid-cols-6 gap-1.5 sm:grid-cols-9">
                  {g.icons.map(({ key, label, Icon }) => (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      aria-checked={icon === key}
                      aria-label={label}
                      title={label}
                      onClick={() => setIcon(key)}
                      className={cn(
                        "grid aspect-square place-items-center rounded-lg text-slate-600 hover:bg-slate-100",
                        icon === key && "ring-2 ring-offset-1",
                      )}
                      style={icon === key ? { background: `${color}1f`, color, ["--tw-ring-color" as string]: color } : undefined}
                    >
                      <Icon className="size-5" />
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {!groups.length && <p className="py-6 text-center text-sm text-slate-500">No hay íconos con “{query}”.</p>}
          </div>
        </div>
      )}

      {mode === "photo" && (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={loading}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            {loading ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}
            {loading ? "Subiendo…" : image ? "Cambiar foto" : "Subir foto"}
          </button>
          {image && !loading && (
            <button type="button" onClick={() => { setImage(""); setMode("initials"); }} className="inline-flex items-center gap-1 text-red-600 hover:underline">
              <Trash2 className="size-3.5" /> Quitar foto
            </button>
          )}
          <span className="text-xs text-slate-500">PNG, JPG o WEBP. Se recorta en cuadrado.</span>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
