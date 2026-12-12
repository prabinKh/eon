import axiosInstance from "./axiosConfig";
import type {
  AccessRole, AccountMatch, CustomerQuery, Dealer, DealerMessage, PortalInfo, QueryStatus, SenderType, StockResponse,
  TeamMember, TeamRole,
} from "@/types/dealers";

export type NewTeamMember = {
  name?: string; email?: string; phone?: string; role: TeamRole; password?: string;
  /** give access to this existing website account instead of creating a login */
  existing_user?: string;
};
export type DealerInput = Partial<Omit<Dealer, "id">> & { password?: string; existing_user?: string };
export type NewQuery = {
  name: string; email: string; phone?: string; enquiry_type?: string; subject?: string; message: string;
  product_name?: string; page_url?: string; product_slug?: string;
};

export const dealerService = {
  me: async () => (await axiosInstance.get<PortalInfo>("/dealers/me/")).data,
  myDealer: async () => (await axiosInstance.get<Dealer>("/dealers/my-dealer/")).data,

  // Team (main admin)
  team: async (role?: TeamRole) => (await axiosInstance.get<TeamMember[]>("/dealers/team/", { params: { role } })).data,
  createTeamMember: async (data: NewTeamMember) => (await axiosInstance.post<TeamMember>("/dealers/team/", data)).data,
  updateTeamMember: async (id: string, data: Partial<NewTeamMember> & { is_active?: boolean }) =>
    (await axiosInstance.patch<TeamMember>(`/dealers/team/${id}/`, data)).data,
  /** keepAccount: only take the access away; the person keeps a normal website login */
  deleteTeamMember: async (id: string, keepAccount = false) =>
    axiosInstance.delete(`/dealers/team/${id}/`, { params: keepAccount ? { keep_account: "true" } : undefined }),
  lookupAccounts: async (q: string, target: AccessRole) =>
    (await axiosInstance.get<AccountMatch[]>("/dealers/team/lookup/", { params: { q, for: target } })).data,

  // Dealers
  dealers: async (params?: { q?: string; sales_person?: string; unassigned?: boolean }) =>
    (await axiosInstance.get<Dealer[]>("/dealers/dealers/", {
      params: { ...params, unassigned: params?.unassigned ? "true" : undefined },
    })).data,
  createDealer: async (data: DealerInput) => (await axiosInstance.post<Dealer>("/dealers/dealers/", data)).data,
  updateDealer: async (id: string, data: DealerInput) => (await axiosInstance.patch<Dealer>(`/dealers/dealers/${id}/`, data)).data,
  deleteDealer: async (id: string, keepAccount = false) =>
    axiosInstance.delete(`/dealers/dealers/${id}/`, { params: keepAccount ? { keep_account: "true" } : undefined }),

  // Conversation
  messages: async (dealerId: string) =>
    (await axiosInstance.get<DealerMessage[]>(`/dealers/dealers/${dealerId}/messages/`)).data,
  sendMessage: async (dealerId: string, text: string, files: File[], options: { replyTo?: string | null; productSlug?: string } = {}) => {
    const form = new FormData();
    form.append("text", text);
    files.forEach((file) => form.append("files", file));
    if (options.replyTo) form.append("reply_to", options.replyTo);
    if (options.productSlug) form.append("product_slug", options.productSlug);
    return (await axiosInstance.post<DealerMessage>(`/dealers/dealers/${dealerId}/messages/`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    })).data;
  },
  editMessage: async (dealerId: string, messageId: string, text: string) =>
    (await axiosInstance.patch<DealerMessage>(`/dealers/dealers/${dealerId}/messages/${messageId}/`, { text })).data,
  deleteMessage: async (dealerId: string, messageId: string) =>
    (await axiosInstance.delete<DealerMessage>(`/dealers/dealers/${dealerId}/messages/${messageId}/`)).data,
  markRead: async (dealerId: string) => axiosInstance.post(`/dealers/dealers/${dealerId}/read/`),
  /** Attachments are private, so they are fetched with the login token and shown as a local blob */
  fileBlob: async (url: string) => (await axiosInstance.get<Blob>(url.replace(/^\/api/, ""), { responseType: "blob" })).data,

  // Stock
  stock: async (params: { q?: string; status?: string; page?: number }) =>
    (await axiosInstance.get<StockResponse>("/dealers/stock/", { params })).data,

  // Customer enquiries
  sendQuery: async (data: NewQuery) => (await axiosInstance.post<CustomerQuery>("/dealers/queries/", data)).data,
  queries: async (params?: { status?: QueryStatus; q?: string; email?: string; type?: string; sender?: SenderType }) =>
    (await axiosInstance.get<CustomerQuery[]>("/dealers/queries/", { params })).data,
  /** replyTo: a reply id, or "enquiry" to quote the enquiry message */
  replyToQuery: async (id: string, text: string, replyTo?: string | null) =>
    (await axiosInstance.post<CustomerQuery>(`/dealers/queries/${id}/reply/`, { text, reply_to: replyTo || undefined })).data,
  editQueryReply: async (id: string, replyId: string, text: string) =>
    (await axiosInstance.patch<CustomerQuery>(`/dealers/queries/${id}/replies/${replyId}/`, { text })).data,
  deleteQueryReply: async (id: string, replyId: string) =>
    (await axiosInstance.delete<CustomerQuery>(`/dealers/queries/${id}/replies/${replyId}/`)).data,
  editQueryMessage: async (id: string, message: string) =>
    (await axiosInstance.patch<CustomerQuery>(`/dealers/queries/${id}/message/`, { message })).data,
  setQueryStatus: async (id: string, status: QueryStatus) =>
    (await axiosInstance.patch<CustomerQuery>(`/dealers/queries/${id}/`, { status })).data,
};

/** Readable error text from an API failure */
export const apiErrorText = (error: unknown, fallback = "Something went wrong. Please try again.") => {
  const data = (error as { response?: { data?: unknown } })?.response?.data;
  if (data && typeof data === "object") {
    const first = Object.values(data as Record<string, unknown>)[0];
    if (typeof first === "string") return first;
    if (Array.isArray(first) && typeof first[0] === "string") return first[0];
  }
  return fallback;
};
