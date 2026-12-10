import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, isToday } from "date-fns";
import { Loader2, Paperclip, Send, X } from "lucide-react";
import { toast } from "sonner";
import { apiErrorText, dealerService } from "@/api/dealerService";
import { Button } from "@/components/ui/button";
import type { DealerMessage } from "@/types/dealers";
import { Link } from "react-router-dom";
import { parseProductShare } from "./enquiry";
import { AttachmentView, formatBytes } from "./AttachmentView";

const ACCEPT = ".jpg,.jpeg,.png,.webp,.gif,.heic,.bmp,.pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.txt,.rtf,.odt,.ods,.zip,.rar,.7z,.mp4,.mov,.webm,.mp3,.wav,.m4a,.dwg,.dxf";
const MAX_FILE_MB = 25;

const ROLE_LABEL: Record<string, string> = { dealer: "Dealer", sales: "Sales", admin: "Admin" };

/**
 * Private conversation between a dealer and their sales person (the main admin can join).
 * Polls for new messages while open and clears the unread badge for whoever is reading.
 */
export function ConversationPanel({ dealerId, emptyHint, initialText = "" }: { dealerId: string; emptyHint?: string; initialText?: string }) {
  const queryClient = useQueryClient();
  const [text, setText] = useState(initialText);
  const [files, setFiles] = useState<File[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);
  const bottom = useRef<HTMLDivElement>(null);

  const { data: messages = [], isLoading } = useQuery({
    queryKey: ["dealer-messages", dealerId],
    queryFn: () => dealerService.messages(dealerId),
    refetchInterval: 4000,
    refetchIntervalInBackground: false,
  });

  // Mark as read whenever new messages arrive while the conversation is open
  const lastId = messages[messages.length - 1]?.id;
  useEffect(() => {
    if (!dealerId) return;
    dealerService.markRead(dealerId).then(() => {
      queryClient.invalidateQueries({ queryKey: ["dealers"] });
      queryClient.invalidateQueries({ queryKey: ["portal-me"] });
    }).catch(() => undefined);
    bottom.current?.scrollIntoView({ block: "end" });
  }, [dealerId, lastId, queryClient]);

  const send = useMutation({
    mutationFn: () => dealerService.sendMessage(dealerId, text.trim(), files),
    onSuccess: (message) => {
      queryClient.setQueryData<DealerMessage[]>(["dealer-messages", dealerId], (old = []) => [...old, message]);
      queryClient.invalidateQueries({ queryKey: ["dealers"] });
      setText("");
      setFiles([]);
    },
    onError: (error) => toast.error(apiErrorText(error, "Message could not be sent.")),
  });

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const picked = Array.from(list).filter((file) => {
      if (file.size > MAX_FILE_MB * 1024 * 1024) {
        toast.error(`"${file.name}" is larger than ${MAX_FILE_MB} MB.`);
        return false;
      }
      return true;
    });
    setFiles((prev) => [...prev, ...picked].slice(0, 10));
    if (fileInput.current) fileInput.current.value = "";
  };

  const canSend = (text.trim() || files.length > 0) && !send.isPending;
  const submit = () => canSend && send.mutate();

  return (
    <div
      className="flex h-full min-h-0 flex-col"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.preventDefault(); addFiles(e.dataTransfer.files); }}
    >
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-muted/30 p-4">
        {isLoading ? (
          <div className="flex h-full items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
        ) : messages.length === 0 ? (
          <p className="mx-auto mt-10 max-w-xs text-center text-sm text-muted-foreground">
            {emptyHint || "No messages yet. Say hello, or share a price list, photo or PDF."}
          </p>
        ) : (
          messages.map((m) => (
            <div key={m.id} className={`flex ${m.is_mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[80%] space-y-2 rounded-2xl px-3.5 py-2.5 shadow-sm ${
                m.is_mine ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm border border-border bg-card"
              }`}>
                {!m.is_mine && (
                  <p className="text-xs font-semibold text-primary">
                    {m.sender_name}
                    <span className="ml-1.5 font-normal text-muted-foreground">{ROLE_LABEL[m.sender_role] || ""}</span>
                  </p>
                )}
                {m.text && <MessageText text={m.text} mine={m.is_mine} />}
                {m.attachments.map((file) => <AttachmentView key={file.url} file={file} mine={m.is_mine} />)}
                <p className={`text-right text-[11px] ${m.is_mine ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                  {format(new Date(m.created_at), isToday(new Date(m.created_at)) ? "h:mm a" : "d MMM, h:mm a")}
                </p>
              </div>
            </div>
          ))
        )}
        <div ref={bottom} />
      </div>

      <div className="border-t border-border bg-card p-3">
        {files.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-2">
            {files.map((file, i) => (
              <span key={`${file.name}-${i}`} className="flex items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-1 text-xs">
                <span className="max-w-[160px] truncate">{file.name}</span>
                <span className="text-muted-foreground">{formatBytes(file.size)}</span>
                <button type="button" aria-label={`Remove ${file.name}`} onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}>
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}
        <div className="flex items-end gap-2">
          <input ref={fileInput} type="file" multiple accept={ACCEPT} className="hidden" onChange={(e) => addFiles(e.target.files)} />
          <Button type="button" variant="outline" size="icon" aria-label="Attach files" onClick={() => fileInput.current?.click()}>
            <Paperclip className="h-4 w-4" />
          </Button>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); }
            }}
            rows={1}
            placeholder="Write a message…  (Shift+Enter for a new line)"
            className="max-h-32 min-h-[40px] flex-1 resize-none rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <Button type="button" size="icon" aria-label="Send" disabled={!canSend} onClick={submit}>
            {send.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </Button>
        </div>
        <p className="mt-1.5 text-[11px] text-muted-foreground">Photos, PDF, Excel, Word, ZIP and more · up to {MAX_FILE_MB} MB each · drag & drop works too</p>
      </div>
    </div>
  );
}

/** Plain text, or a product card when the message is a shared product */
function MessageText({ text, mine }: { text: string; mine: boolean }) {
  const share = parseProductShare(text);
  if (!share) return <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{text}</p>;
  const inner = (
    <>
      {share.image ? (
        <img src={share.image} alt="" className="h-14 w-14 shrink-0 rounded-lg bg-white object-contain p-1" />
      ) : (
        <span className="h-14 w-14 shrink-0 rounded-lg bg-muted" />
      )}
      <span className="min-w-0">
        <span className={`block text-[11px] font-semibold uppercase tracking-wide ${mine ? "text-primary-foreground/75" : "text-muted-foreground"}`}>Product enquiry</span>
        <span className="line-clamp-2 text-sm font-semibold leading-snug">{share.name}</span>
        {share.url && <span className={`text-xs underline ${mine ? "text-primary-foreground/85" : "text-primary"}`}>View product</span>}
      </span>
    </>
  );
  const cardClass = `flex items-center gap-3 rounded-xl border p-2 ${mine ? "border-white/25 bg-white/10" : "border-border bg-muted/40"}`;
  return (
    <div className="space-y-2">
      {share.url ? (
        <Link to={share.url} className={cardClass}>{inner}</Link>
      ) : (
        <div className={cardClass}>{inner}</div>
      )}
      {share.note && <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{share.note}</p>}
    </div>
  );
}
