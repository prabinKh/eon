import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { format, isToday, isYesterday } from "date-fns";
import { Ban, Check, CheckCheck, ChevronDown, Copy, CornerUpLeft, Loader2, Pencil, Send, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { apiErrorText } from "@/api/dealerService";
import type { ChatProduct, ChatQuote } from "@/types/dealers";
import { ProductChatCard } from "./ProductChatCard";

export type ChatItem = {
  id: string;
  mine: boolean;
  senderName?: string;
  /** Small label after the name, e.g. "Sales" */
  senderLabel?: string;
  text: string;
  createdAt: string;
  editedAt?: string | null;
  deleted?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  editUntil?: string | null;
  replyTo?: ChatQuote | null;
  product?: (Partial<ChatProduct> & { name: string }) | null;
  /** Shown above the text, e.g. the enquiry subject */
  header?: ReactNode;
  /** Shown under the text, e.g. attachments */
  extra?: ReactNode;
  /** false = this message cannot be quoted */
  canReply?: boolean;
};

type Props = {
  items: ChatItem[];
  loading?: boolean;
  emptyHint?: string;
  onSend: (text: string, replyTo: ChatItem | null) => Promise<unknown>;
  onEdit?: (item: ChatItem, text: string) => Promise<unknown>;
  onDelete?: (item: ChatItem) => Promise<unknown>;
  /** Hide the composer (e.g. nobody can answer here) and show this note instead */
  readOnlyNote?: string;
  placeholder?: string;
  /** Extra controls left of the text box (attach button) */
  composerStart?: ReactNode;
  /** Shown above the text box (selected files) */
  composerTop?: ReactNode;
  /** Allow sending with no text (e.g. files only) */
  canSendEmpty?: boolean;
  footerNote?: ReactNode;
};

const dayLabel = (d: Date) => (isToday(d) ? "Today" : isYesterday(d) ? "Yesterday" : format(d, "d MMMM yyyy"));

const minutesLeft = (until?: string | null) => {
  if (!until) return 0;
  return Math.max(0, Math.ceil((new Date(until).getTime() - Date.now()) / 60000));
};

/** WhatsApp-style chat: bubbles, day separators, reply with quote, edit and delete within the time limit */
export function WhatsAppChat({
  items, loading, emptyHint, onSend, onEdit, onDelete, readOnlyNote, placeholder = "Type a message",
  composerStart, composerTop, canSendEmpty = false, footerNote,
}: Props) {
  const [text, setText] = useState("");
  const [replyTo, setReplyTo] = useState<ChatItem | null>(null);
  const [editing, setEditing] = useState<ChatItem | null>(null);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const stickToBottom = useRef(true);

  // Keep the newest message in view, unless the reader scrolled up
  const lastKey = items.length ? `${items[items.length - 1].id}:${items.length}` : "";
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight;
  }, [lastKey, loading]);

  // Auto-grow the text box
  useEffect(() => {
    const el = input.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [text]);

  // Close the message menu on outside click
  useEffect(() => {
    if (!menuFor) return;
    const close = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest("[data-chat-menu]")) setMenuFor(null);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menuFor]);

  const startReply = (item: ChatItem) => {
    setEditing(null);
    setReplyTo(item);
    setMenuFor(null);
    input.current?.focus();
  };
  const startEdit = (item: ChatItem) => {
    if (minutesLeft(item.editUntil) <= 0 && item.editUntil) {
      toast.error("The time to edit this message has passed.");
      return;
    }
    setReplyTo(null);
    setEditing(item);
    setText(item.text);
    setMenuFor(null);
    setTimeout(() => input.current?.focus(), 0);
  };
  const cancelComposerMode = () => {
    if (editing) setText("");
    setEditing(null);
    setReplyTo(null);
  };

  const remove = async (item: ChatItem) => {
    setMenuFor(null);
    if (!onDelete || !window.confirm("Delete this message for everyone?")) return;
    try {
      await onDelete(item);
    } catch (e) {
      toast.error(apiErrorText(e, "Message could not be deleted."));
    }
  };

  const submit = async () => {
    const value = text.trim();
    if (busy || (!value && !(canSendEmpty && !editing))) return;
    setBusy(true);
    stickToBottom.current = true;
    try {
      if (editing && onEdit) {
        if (value !== editing.text) await onEdit(editing, value);
      } else {
        await onSend(value, replyTo);
      }
      setText("");
      setEditing(null);
      setReplyTo(null);
    } catch (e) {
      toast.error(apiErrorText(e, editing ? "Message could not be edited." : "Message could not be sent."));
    } finally {
      setBusy(false);
    }
  };

  const jumpTo = (id: string) => {
    const el = scroller.current?.querySelector<HTMLElement>(`[data-msg="${CSS.escape(id)}"]`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    setFlash(id);
    setTimeout(() => setFlash(null), 1400);
  };

  let lastDay = "";

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div
        ref={scroller}
        onScroll={(e) => {
          const el = e.currentTarget;
          stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
        className="min-h-0 flex-1 overflow-y-auto bg-[#efeae2] px-3 py-3 sm:px-6"
        style={{
          backgroundImage: "radial-gradient(rgba(0,0,0,0.045) 1px, transparent 1px)",
          backgroundSize: "18px 18px",
        }}
      >
        {loading ? (
          <div className="flex h-full items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-slate-500" /></div>
        ) : items.length === 0 ? (
          <p className="mx-auto mt-10 max-w-xs rounded-lg bg-[#fff8c5] px-3 py-2 text-center text-xs text-slate-700 shadow-sm">
            {emptyHint || "No messages yet."}
          </p>
        ) : (
          items.map((m) => {
            const when = new Date(m.createdAt);
            const day = dayLabel(when);
            const showDay = day !== lastDay;
            lastDay = day;
            const menuOpen = menuFor === m.id;
            const hasActions = !m.deleted;
            return (
              <div key={m.id}>
                {showDay && (
                  <div className="my-3 flex justify-center">
                    <span className="rounded-lg bg-white/90 px-3 py-1 text-[11px] font-medium text-slate-600 shadow-sm">{day}</span>
                  </div>
                )}
                <div className={`mb-1.5 flex ${m.mine ? "justify-end" : "justify-start"}`} data-msg={m.id}>
                  <div
                    className={`group relative max-w-[85%] rounded-lg px-2.5 pb-1.5 pt-1.5 text-[14px] text-slate-900 shadow-[0_1px_0.5px_rgba(0,0,0,0.13)] transition-colors sm:max-w-[70%] ${
                      m.mine ? "rounded-tr-none bg-[#d9fdd3]" : "rounded-tl-none bg-white"
                    } ${flash === m.id ? "ring-2 ring-amber-400" : ""}`}
                  >
                    {/* Bubble tail */}
                    <span
                      aria-hidden
                      className={`absolute top-0 h-3 w-3 ${m.mine ? "-right-1.5 bg-[#d9fdd3]" : "-left-1.5 bg-white"}`}
                      style={{ clipPath: m.mine ? "polygon(0 0, 100% 0, 0 100%)" : "polygon(0 0, 100% 0, 100% 100%)" }}
                    />

                    {/* Message menu */}
                    {hasActions && (
                      <div data-chat-menu className="absolute right-1 top-1 z-10">
                        <button
                          type="button"
                          aria-label="Message options"
                          onClick={() => setMenuFor(menuOpen ? null : m.id)}
                          className={`rounded-full p-0.5 text-slate-500 transition-opacity hover:bg-black/5 ${
                            menuOpen ? "opacity-100" : "opacity-60 md:opacity-0 md:group-hover:opacity-100"
                          } ${m.mine ? "bg-[#d9fdd3]" : "bg-white"}`}
                        >
                          <ChevronDown className="h-4 w-4" />
                        </button>
                        {menuOpen && (
                          <div className={`absolute top-6 w-44 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 text-sm shadow-xl ${m.mine ? "right-0" : "left-0"}`}>
                            {m.canReply !== false && !readOnlyNote && (
                              <MenuItem icon={<CornerUpLeft className="h-4 w-4" />} label="Reply" onClick={() => startReply(m)} />
                            )}
                            {m.text && (
                              <MenuItem icon={<Copy className="h-4 w-4" />} label="Copy" onClick={() => {
                                navigator.clipboard?.writeText(m.text).then(() => toast.success("Copied"));
                                setMenuFor(null);
                              }} />
                            )}
                            {m.canEdit && onEdit && m.text !== undefined && (
                              <MenuItem
                                icon={<Pencil className="h-4 w-4" />}
                                label="Edit"
                                hint={m.editUntil ? `${minutesLeft(m.editUntil)} min left` : undefined}
                                onClick={() => startEdit(m)}
                              />
                            )}
                            {m.canDelete && onDelete && (
                              <MenuItem danger icon={<Trash2 className="h-4 w-4" />} label="Delete" onClick={() => remove(m)} />
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {!m.mine && m.senderName && (
                      <p className="pr-6 text-[12.5px] font-semibold text-[#027eb5]">
                        {m.senderName}
                        {m.senderLabel && <span className="ml-1.5 font-normal text-slate-500">{m.senderLabel}</span>}
                      </p>
                    )}

                    {m.deleted ? (
                      <p className="flex items-center gap-1.5 pr-14 italic text-slate-500">
                        <Ban className="h-3.5 w-3.5" /> This message was deleted
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {m.header}
                        {m.replyTo && (
                          <button
                            type="button"
                            onClick={() => jumpTo(m.replyTo!.id)}
                            className={`block w-full overflow-hidden rounded-md border-l-4 border-[#06cf9c] px-2 py-1 text-left ${m.mine ? "bg-[#cfe9c7]" : "bg-slate-100"}`}
                          >
                            <span className="block text-[12px] font-semibold text-[#06a884]">{m.replyTo.sender_name}</span>
                            <span className={`line-clamp-2 text-[12.5px] ${m.replyTo.is_deleted ? "italic text-slate-500" : "text-slate-600"}`}>
                              {m.replyTo.text}
                            </span>
                          </button>
                        )}
                        {m.product && <ProductChatCard product={m.product} />}
                        {m.extra}
                        {m.text && (
                          <p className="whitespace-pre-wrap break-words pr-6 leading-[1.4]">
                            {m.text}
                            {/* room for the time stamp */}
                            <span className="inline-block w-16" />
                          </p>
                        )}
                      </div>
                    )}

                    <span className={`flex items-center gap-1 text-[11px] leading-none text-slate-500 ${
                      m.text || m.deleted ? "float-right -mt-3.5 ml-2" : "mt-1 justify-end"
                    }`}>
                      {m.editedAt && !m.deleted && <span className="italic">Edited</span>}
                      {format(when, "h:mm a")}
                      {m.mine && !m.deleted && <CheckCheck className="h-3.5 w-3.5 text-[#53bdeb]" />}
                    </span>
                    <span className="clear-both block" />
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {readOnlyNote ? (
        <p className="border-t border-slate-200 bg-[#f0f2f5] px-4 py-3 text-center text-xs text-slate-500">{readOnlyNote}</p>
      ) : (
        <div className="border-t border-slate-200 bg-[#f0f2f5] px-2 py-2 sm:px-3">
          {(replyTo || editing) && (
            <div className="mb-2 flex items-start gap-2 rounded-lg bg-white px-3 py-2 shadow-sm">
              <div className="min-w-0 flex-1 border-l-4 border-[#06cf9c] pl-2">
                <p className="text-[12px] font-semibold text-[#06a884]">
                  {editing ? "Edit message" : replyTo!.mine ? "Replying to yourself" : `Replying to ${replyTo!.senderName || "message"}`}
                </p>
                <p className="line-clamp-2 text-[12.5px] text-slate-600">
                  {editing ? editing.text : replyTo!.text || (replyTo!.product ? `Product: ${replyTo!.product.name}` : "Attachment")}
                </p>
              </div>
              <button type="button" aria-label="Cancel" onClick={cancelComposerMode} className="rounded-full p-1 text-slate-500 hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
          {!editing && composerTop}
          <div className="flex items-end gap-2">
            {!editing && composerStart}
            <textarea
              ref={input}
              value={text}
              rows={1}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submit();
                } else if (e.key === "Escape") {
                  cancelComposerMode();
                }
              }}
              placeholder={editing ? "Edit your message" : placeholder}
              className="max-h-36 min-h-[42px] flex-1 resize-none rounded-lg border-0 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#06cf9c]/40"
            />
            <button
              type="button"
              aria-label={editing ? "Save edit" : "Send"}
              disabled={busy || (!text.trim() && !(canSendEmpty && !editing))}
              onClick={submit}
              className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-[#00a884] text-white shadow-sm transition-colors hover:bg-[#008f6f] disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : editing ? <Check className="h-5 w-5" /> : <Send className="h-4 w-4" />}
            </button>
          </div>
          {footerNote && <p className="mt-1.5 px-1 text-[11px] text-slate-500">{footerNote}</p>}
        </div>
      )}
    </div>
  );
}

function MenuItem({ icon, label, hint, danger, onClick }: { icon: ReactNode; label: string; hint?: string; danger?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-slate-100 ${danger ? "text-rose-600" : "text-slate-700"}`}
    >
      {icon}
      <span className="flex-1">{label}</span>
      {hint && <span className="text-[10px] text-slate-400">{hint}</span>}
    </button>
  );
}
