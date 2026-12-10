/** Shapes returned by /api/dealers/ (see backend/dealers/serializers.py) */
export type TeamRole = "sales" | "support";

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

export interface DealerMessage {
  id: string;
  dealer: string;
  sender_name: string;
  sender_role: "dealer" | "sales" | "admin" | string;
  text: string;
  attachments: DealerAttachment[];
  is_mine: boolean;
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

export interface QueryReply {
  id: string;
  author_name: string;
  from_customer: boolean;
  text: string;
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
  replies: QueryReply[];
  created_at: string;
  updated_at: string;
}

export type PortalInfo =
  | { kind: "guest" | "customer" }
  | { kind: "admin"; unread: number; new_queries: number }
  | { kind: "sales"; unread: number }
  | { kind: "support"; new_queries: number }
  | { kind: "dealer"; dealer_id: string; unread: number; sales_person_name: string | null };
