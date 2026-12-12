import { useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { dealerService } from "@/api/dealerService";
import type { CustomerQuery } from "@/types/dealers";
import { WhatsAppChat, type ChatItem } from "./WhatsAppChat";

/**
 * One enquiry as a WhatsApp-style chat. The enquiry itself is the first bubble (with its product card),
 * replies follow. viewer "customer" = the person who asked, "desk" = customer service / admin.
 */
export function EnquiryChat({ query, viewer }: { query: CustomerQuery; viewer: "customer" | "desk" }) {
  const queryClient = useQueryClient();
  const refresh = (updated: CustomerQuery) => {
    for (const key of [["my-queries"], ["customer-queries"]]) {
      queryClient.setQueriesData<CustomerQuery[]>({ queryKey: key }, (old) =>
        Array.isArray(old) ? old.map((q) => (q.id === updated.id ? updated : q)) : old,
      );
    }
    queryClient.invalidateQueries({ queryKey: ["portal-me"] });
  };

  const items = useMemo<ChatItem[]>(() => {
    const product = query.product || (query.product_name ? { name: query.product_name } : null);
    const first: ChatItem = {
      id: "enquiry",
      mine: viewer === "customer",
      senderName: query.name,
      senderLabel: viewer === "desk" ? (query.sender_type === "dealer" ? "Dealer" : query.sender_type === "guest" ? "Guest" : "Customer") : undefined,
      text: query.message,
      createdAt: query.created_at,
      editedAt: query.message_edited_at,
      canEdit: viewer === "customer" && query.can_edit_message,
      canDelete: false,
      product,
      header: (query.subject || query.enquiry_type_label) ? (
        <p className="pr-6 text-[12px] font-semibold text-slate-600">
          {query.enquiry_type_label && <span className="mr-1.5 rounded bg-black/5 px-1.5 py-0.5 text-[10.5px]">{query.enquiry_type_label}</span>}
          {query.subject}
        </p>
      ) : undefined,
    };
    const replies: ChatItem[] = query.replies.map((r) => ({
      id: r.id,
      mine: viewer === "customer" ? r.from_customer : !r.from_customer,
      senderName: r.from_customer ? query.name : r.author_name,
      senderLabel: r.from_customer ? undefined : viewer === "customer" ? "Customer service" : undefined,
      text: r.text,
      createdAt: r.created_at,
      editedAt: r.edited_at,
      deleted: r.is_deleted,
      canEdit: r.can_edit,
      canDelete: r.can_edit,
      editUntil: r.edit_until,
      replyTo: r.reply_to,
    }));
    return [first, ...replies];
  }, [query, viewer]);

  return (
    <WhatsAppChat
      items={items}
      onSend={async (text, replyTo) => refresh(await dealerService.replyToQuery(query.id, text, replyTo?.id))}
      onEdit={async (item, text) =>
        refresh(item.id === "enquiry"
          ? await dealerService.editQueryMessage(query.id, text)
          : await dealerService.editQueryReply(query.id, item.id, text))}
      onDelete={async (item) => refresh(await dealerService.deleteQueryReply(query.id, item.id))}
      placeholder={viewer === "desk" ? (query.has_account ? "Reply (shown in their account and emailed)" : "Reply (sent to their email)") : "Type a message"}
      footerNote="You can edit or delete your message for 15 minutes after sending."
    />
  );
}
