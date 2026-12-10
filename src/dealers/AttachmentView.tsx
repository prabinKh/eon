import { useEffect, useState } from "react";
import { Download, FileText, Loader2 } from "lucide-react";
import { dealerService } from "@/api/dealerService";
import type { DealerAttachment } from "@/types/dealers";

export const formatBytes = (bytes: number) => {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

/** A private file in a dealer conversation: images show inline, other files download on click */
export function AttachmentView({ file, mine }: { file: DealerAttachment; mine: boolean }) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!file.is_image) return;
    let url: string | null = null;
    let cancelled = false;
    dealerService.fileBlob(file.url).then((blob) => {
      if (cancelled) return;
      url = URL.createObjectURL(blob);
      setBlobUrl(url);
    }).catch(() => undefined);
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [file.url, file.is_image]);

  const open = async () => {
    setBusy(true);
    try {
      const blob = await dealerService.fileBlob(file.url);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      if (file.content_type === "application/pdf") {
        link.target = "_blank";
        link.removeAttribute("download");
      }
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } finally {
      setBusy(false);
    }
  };

  if (file.is_image) {
    return (
      <button type="button" onClick={open} className="block overflow-hidden rounded-lg border border-border/60 bg-muted" title={file.name}>
        {blobUrl ? (
          <img src={blobUrl} alt={file.name} className="max-h-56 max-w-[240px] object-cover" />
        ) : (
          <span className="flex h-32 w-48 items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></span>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={open}
      className={`flex w-full max-w-[260px] items-center gap-3 rounded-lg border px-3 py-2 text-left transition-colors ${
        mine ? "border-white/30 bg-white/10 hover:bg-white/20" : "border-border bg-background hover:bg-muted"
      }`}
    >
      <FileText className="h-5 w-5 shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{file.name}</span>
        <span className={`block text-xs ${mine ? "text-white/70" : "text-muted-foreground"}`}>{formatBytes(file.size)}</span>
      </span>
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
    </button>
  );
}
