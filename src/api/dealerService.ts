import axiosInstance from "./axiosConfig";
import type {
  CustomerQuery, Dealer, DealerMessage, PortalInfo, QueryStatus, StockResponse, TeamMember, TeamRole,
} from "@/types/dealers";

export type NewTeamMember = { name: string; email: string; phone?: string; role: TeamRole; password: string };
export type DealerInput = Partial<Omit<Dealer, "id">> & { password?: string };
export type NewQuery = {
  name: string; email: string; phone?: string; enquiry_type?: string; subject?: string; message: string;
  product_name?: string; page_url?: string;
};

export const dealerService = {
  me: async () => (await axiosInstance.get<PortalInfo>("/dealers/me/")).data,
  myDealer: async () => (await axiosInstance.get<Dealer>("/dealers/my-dealer/")).data,

  // Team (main admin)
  team: async (role?: TeamRole) => (await axiosInstance.get<TeamMember[]>("/dealers/team/", { params: { role } })).data,
  createTeamMember: async (data: NewTeamMember) => (await axiosInstance.post<TeamMember>("/dealers/team/", data)).data,
  updateTeamMember: async (id: string, data: Partial<NewTeamMember> & { is_active?: boolean }) =>
    (await axiosInstance.patch<TeamMember>(`/dealers/team/${id}/`, data)).data,
  deleteTeamMember: async (id: string) => axiosInstance.delete(`/dealers/team/${id}/`),

  // Dealers
  dealers: async (params?: { q?: string; sales_person?: string; unassigned?: boolean }) =>
    (await axiosInstance.get<Dealer[]>("/dealers/dealers/", {
      params: { ...params, unassigned: params?.unassigned ? "true" : undefined },
    })).data,
  createDealer: async (data: DealerInput) => (await axiosInstance.post<Dealer>("/dealers/dealers/", data)).data,
  updateDealer: async (id: string, data: DealerInput) => (await axiosInstance.patch<Dealer>(`/dealers/dealers/${id}/`, data)).data,
  deleteDealer: async (id: string) => axiosInstance.delete(`/dealers/dealers/${id}/`),

  // Conversation
  messages: async (dealerId: string) =>
    (await axiosInstance.get<DealerMessage[]>(`/dealers/dealers/${dealerId}/messages/`)).data,
  sendMessage: async (dealerId: string, text: string, files: File[]) => {
    const form = new FormData();
    form.append("text", text);
    files.forEach((file) => form.append("files", file));
    return (await axiosInstance.post<DealerMessage>(`/dealers/dealers/${dealerId}/messages/`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    })).data;
  },
  markRead: async (dealerId: string) => axiosInstance.post(`/dealers/dealers/${dealerId}/read/`),
  /** Attachments are private, so they are fetched with the login token and shown as a local blob */
  fileBlob: async (url: string) => (await axiosInstance.get<Blob>(url.replace(/^\/api/, ""), { responseType: "blob" })).data,

  // Stock
  stock: async (params: { q?: string; status?: string; page?: number }) =>
    (await axiosInstance.get<StockResponse>("/dealers/stock/", { params })).data,

  // Customer enquiries
  sendQuery: async (data: NewQuery) => (await axiosInstance.post<CustomerQuery>("/dealers/queries/", data)).data,
  queries: async (params?: { status?: QueryStatus; q?: string; email?: string; type?: string }) =>
    (await axiosInstance.get<CustomerQuery[]>("/dealers/queries/", { params })).data,
  replyToQuery: async (id: string, text: string) =>
    (await axiosInstance.post<CustomerQuery>(`/dealers/queries/${id}/reply/`, { text })).data,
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
