import axiosInstance from "./axiosConfig";

export interface ContentPageSummary {
  title: string;
  url: string;
  cards: number;
}

export interface SiteContentSummary {
  has_content: boolean;
  updated_at?: string;
  about_title?: string;
  counters?: string[];
  corporate?: ContentPageSummary[];
  services?: ContentPageSummary[];
  solutions?: ContentPageSummary[];
  service_center?: ContentPageSummary[];
  store_locations?: string[];
  backups?: string[];
}

export interface SiteContentImportResult extends SiteContentSummary {
  backup: string;
  brands_updated: number;
  files_used: string[];
  files_ignored: number;
}

/** The files the import reads (from the folder's db_backup/ directory); everything else is skipped */
export const CONTENT_FILES = [
  { name: "12_homepage_content.json", label: "Page content", hint: "Home, corporate, services, solutions and service-center pages and their cards", required: true },
  { name: "09_store_locations.json", label: "Store locations", hint: "Address, phone and hours", required: false },
  { name: "03_footer_settings.json", label: "Footer", hint: "Footer text and social links", required: false },
  { name: "02_companies.json", label: "Company details", hint: "Address, logo and description", required: false },
  { name: "05_brands.json", label: "Brand logos", hint: "Logos matched by brand", required: false },
] as const;

export const siteContentService = {
  async summary(): Promise<SiteContentSummary> {
    const { data } = await axiosInstance.get("/admin/site-content/");
    return data;
  },

  async upload(files: File[]): Promise<SiteContentImportResult> {
    const form = new FormData();
    for (const file of files) form.append("files", file, file.name);
    const { data } = await axiosInstance.post("/admin/site-content/", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data;
  },
};
