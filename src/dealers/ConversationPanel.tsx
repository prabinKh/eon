import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Paperclip, X } from "lucide-react";
import { toast } from "sonner";
import { dealerService } from "@/api/dealerService";
import type { DealerMessage } from "@/types/dealers";
import { parseProductShare } from "./enquiry";
import { AttachmentView, formatBytes } from "./AttachmentView";
import { WhatsAppChat, type ChatItem } from "./chat/WhatsAppChat";

const ACCEPT = ".jpg,.jpeg,.png,.webp,.gif,.heic,.bmp,.pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.txt,.rtf,.odt,.ods,.zip,.rar,.7z,.mp4,.mov,.webm,.mp3,.wav,.m4a,.dwg,.dxf";
const MAX_FILE_MB = 25;

const ROLE_LABEL: Record<string, string> = { dealer: "Dealer", sales: "Sales", admin: "Admin" };

/** Turn an API message into a chat bubble (older product shares were plain text) */
function toChatItem(m: DealerMessage): ChatItem {
  let text = m.text;
  let product: ChatItem["product"] = m.product;
  if (!product && text) {
    const share = parseProductShare(text);
    if (share) {
      product = { url: share.url, name: share.name, image: share.image };
      text = share.note;
    }
  }
  return {
    id: m.id,
    mine: m.is_mine,
    senderName: m.sender_name,
    senderLabel: ROLE_LABEL[m.sender_role] || "",
    text,
    createdAt: m.created_at,
    editedAt: m.edited_at,
    deleted: m.is_deleted,
    canEdit: m.can_edit && !!m.text,
    canDelete: m.can_edit,
    editUntil: m.edit_until,
    replyTo: m.reply_to,
    product,
    extra: m.attachments.length ? (
      <div className="space-y-1.5">{m.attachments.map((file) => <AttachmentView key={file.url} file={file} mine={false} />)}</div>
    ) : undefined,
  };
}

/**
 * Private WhatsApp-style conversation between a dealer and their sales person (the main admin can join).
 * Polls for new messages while open and clears the unread badge for whoever is reading.
 */
export function ConversationPanel({ dealerId, emptyHint }: { dealerId: string; emptyHint?: string; initialText?: string }) {
  const queryClient = useQueryClient();
  const [files, setFiles] = useState<File[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);
  const key = ["dealer-messages", dealerId];

  const { data: messages = [], isLoading } = useQuery({
    queryKey: key,
    queryFn: () => dealerService.messages(dealerId),
    refetchInterval: 4000,
    refetchIntervalInBackground: false,
  });
  const items = useMemo(() => messages.map(toChatItem), [messages]);

  // Mark as read whenever new messages arrive while the conversation is open
  const lastId = messages[messages.length - 1]?.id;
  useEffect(() => {
    if (!dealerId) return;
    dealerService.markRead(dealerId).then(() => {
      queryClient.invalidateQueries({ queryKey: ["dealers"] });
      queryClient.invalidateQueries({ queryKey: ["portal-me"] });
    }).catch(() => undefined);
  }, [dealerId, lastId, queryClient]);

  const replace = (updated: DealerMessage) =>
    queryClient.setQueryData<DealerMessage[]>(key, (old = []) => old.map((m) => (m.id === updated.id ? updated : m)));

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

  return (
    <div
      className="h-full min-h-0"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.preventDefault(); addFiles(e.dataTransfer.files); }}
    >
      <WhatsAppChat
        items={items}
        loading={isLoading}
        emptyHint={emptyHint || "No messages yet. Say hello, or share a price list, photo or PDF."}
        canSendEmpty={files.length > 0}
        onSend={async (text, replyTo) => {
          const message = await dealerService.sendMessage(dealerId, text, files, { replyTo: replyTo?.id });
          queryClient.setQueryData<DealerMessage[]>(key, (old = []) => [...old, message]);
          queryClient.invalidateQueries({ queryKey: ["dealers"] });
          setFiles([]);
        }}
        onEdit={async (item, text) => replace(await dealerService.editMessage(dealerId, item.id, text))}
        onDelete={async (item) => {
          replace(await dealerService.deleteMessage(dealerId, item.id));
          queryClient.invalidateQueries({ queryKey: ["dealers"] });
        }}
        composerStart={
          <>
            <input ref={fileInput} type="file" multiple accept={ACCEPT} className="hidden" onChange={(e) => addFiles(e.target.files)} />
            <button
              type="button"
              aria-label="Attach files"
              onClick={() => fileInput.current?.click()}
              className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full text-slate-600 hover:bg-black/5"
            >
              <Paperclip className="h-5 w-5" />
            </button>
          </>
        }
        composerTop={
          files.length > 0 ? (
            <div className="mb-2 flex flex-wrap gap-2">
              {files.map((file, i) => (
                <span key={`${file.name}-${i}`} className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs">
                  <span className="max-w-[160px] truncate">{file.name}</span>
                  <span className="text-slate-500">{formatBytes(file.size)}</span>
                  <button type="button" aria-label={`Remove ${file.name}`} onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}>
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}
            </div>
          ) : undefined
        }
        footerNote={`Photos, PDF, Excel, Word, ZIP · up to ${MAX_FILE_MB} MB each · you can edit or delete your message for 15 minutes`}
      />
    </div>
  );
}
