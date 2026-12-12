import axiosInstance from "./axiosConfig";

export interface SearchHit {
  id: string;
  name: string;
  slug: string;
  brand: string;
  category: string;
  price: number;
  image: string;
  in_stock: boolean;
  /** Product name with the matched words wrapped in <mark> (Typesense only) */
  highlight: string | null;
}

export interface SearchResponse {
  /** "typesense" when the search server answered, "database" when it fell back */
  engine: "typesense" | "database" | "none";
  found: number;
  results: SearchHit[];
  took_ms: number | null;
  query: string;
}

export const searchService = {
  async search(q: string, options: { limit?: number; signal?: AbortSignal } = {}): Promise<SearchResponse> {
    const response = await axiosInstance.get<SearchResponse>("/store/search/", {
      params: { q, limit: options.limit ?? 8 },
      signal: options.signal,
    });
    return response.data;
  },
};
