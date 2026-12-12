/** Shapes returned by /api/dealers/ (see backend/dealers/serializers.py) */
export type TeamRole = "sales" | "support";
export type AccessRole = TeamRole | "dealer";

/** A website account found by /dealers/team/lookup/ */
export interface AccountMatch {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  role_label: string;
  is_active: boolean;
  created_at: string;
  last_login: string | null;
  /** Why this account cannot get the requested access; null when it can */
  blocked: string | null;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: TeamRole;
  is_active: boolean;
  dealer_count: number;
  created_at: string;
  last_login: string | null;
}

export interface Dealer {
  id: string;
  business_name: string;
  contact_name: string;
  email: string;
  phone: string;
  address: string;
  notes: string;
  is_active: boolean;
  sales_person: string | null;
  sales_person_name: string | null;
  sales_person_email: string | null;
  sales_person_phone: string | null;
  last_message: string;
  last_message_at: string | null;
  unread_for_dealer: number;
  unread_for_staff: number;
  created_at: string;
}

export interface DealerAttachment {
  name: string;
  size: number;
  content_type: string;
  is_image: boolean;
  url: string;
}

/** Product card attached to a chat message or enquiry */
export interface ChatProduct {
  id?: string;
  slug: string;
  url: string;
  name: string;
  image: string;
  brand: string;
  category: string;
  in_stock: boolean;
}

/** The message a reply quotes (WhatsApp style) */
export interface ChatQuote {
  id: string;
  sender_name: string;
  text: string;
  is_deleted: boolean;
}

export interface DealerMessage {
  id: string;
  dealer: string;
  sender_name: string;
  sender_role: "dealer" | "sales" | "admin" | string;
  text: string;
  attachments: DealerAttachment[];
  product: ChatProduct | null;
  reply_to: ChatQuote | null;
  is_mine: boolean;
  is_deleted: boolean;
  edited_at: string | null;
  /** Sender may still edit or delete it (within the time limit) */
  can_edit: boolean;
  edit_until: string | null;
  created_at: string;
}

export type StockStatus = "in" | "low" | "out";

export interface StockRow {
  id: string;
  name: string;
  slug: string;
  image: string | null;
  brand: string;
  category: string;
  price: number;
  stock: number;
  is_active: boolean;
  stock_status: StockStatus;
}

export interface StockResponse {
  totals: { total: number; in_stock: number; low_stock: number; out_of_stock: number };
  count: number;
  page: number;
  page_size: number;
  low_stock_threshold: number;
  results: StockRow[];
}

export type QueryStatus = "new" | "open" | "resolved";

export type SenderType = "guest" | "customer" | "dealer";

export interface QueryReply {
  id: string;
  author_name: string;
  from_customer: boolean;
  text: string;
  /** id is "enquiry" when the reply quotes the enquiry message itself */
  reply_to: ChatQuote | null;
  is_mine: boolean;
  is_deleted: boolean;
  edited_at: string | null;
  can_edit: boolean;
  edit_until: string | null;
  created_at: string;
}

export interface CustomerQuery {
  id: string;
  name: string;
  email: string;
  phone: string;
  enquiry_type: string;
  enquiry_type_label: string;
  subject: string;
  message: string;
  product_name: string;
  page_url: string;
  status: QueryStatus;
  assigned_to: string | null;
  assigned_to_name: string | null;
  has_account: boolean;
  /** guest = sent without logging in, customer = logged in, dealer = dealer login */
  sender_type: SenderType;
  replies: QueryReply[];
  product: ChatProduct | null;
  /** Sent by the logged-in viewer */
  is_mine: boolean;
  message_edited_at: string | null;
  can_edit_message: boolean;
  created_at: string;
  updated_at: string;
}

export type PortalInfo =
  | { kind: "guest" | "customer" }
  | { kind: "admin"; unread: number; new_queries: number }
  | { kind: "sales"; unread: number }
  | { kind: "support"; new_queries: number }
  | { kind: "dealer"; dealer_id: string; unread: number; sales_person_name: string | null };
