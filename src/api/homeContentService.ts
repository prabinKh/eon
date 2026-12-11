
import axiosInstance from "./axiosConfig";

export interface FeatureItem {
  title: string;
  desc: string;
}

export interface WhyItem {
  title: string;
  desc: string;
  tag: string;
  icon: string;
}

export interface ServiceItem {
  id?: string;
  slug?: string;
  title: string;
  desc: string;
  turnaround: string;
  icon: string;
  cta_text?: string;
  link?: string;
  detail_page?: ProductDetailPage;
}

export interface CounterItem {
  value: string;
  suffix: string;
  label: string;
  desc: string;
}

export interface ProductDetailBlock {
  heading: string;
  description: string;
  image: string;
  category_slug?: string;
  cta_text?: string;
  cta_link?: string;
}

export interface ProductDetailPage {
  hero_image?: string;
  breadcrumb_parent?: string;
  overview_heading?: string;
  overview_intro?: string;
  overview_continuation?: string;
  detail_sections?: ProductDetailBlock[];
}

export interface ServiceNavPage extends ProductDetailPage {
  id: string;
  title: string;
  slug: string;
}

export interface ProductItem {
  id?: string;
  title: string;
  desc: string;
  image: string;
  link: string;
  detail_page?: ProductDetailPage;
}

export interface CorporateCoreValue {
  title: string;
  desc: string;
}

export interface CorporateTimelineItem {
  year: string;
  text: string;
}

export interface CorporateAboutData {
  intro_title?: string;
  intro_tagline?: string;
  intro_subtitle?: string;
  intro_paragraphs?: string[];
  /** Intro band photos: front (top-right) and back (bottom-left) of the overlapping pair */
  intro_image?: string;
  intro_secondary_image?: string;
  vision_heading?: string;
  vision_text?: string;
  mission_heading?: string;
  mission_text?: string;
  core_values_heading?: string;
  core_values?: CorporateCoreValue[];
  history_heading?: string;
  history_paragraphs?: string[];
  history_image?: string;
  timeline_heading?: string;
  timeline_items?: CorporateTimelineItem[];
  who_we_are_heading?: string;
  who_we_are_paragraphs?: string[];
  who_we_are_image?: string;
}

export interface CorporatePostItem {
  id: string;
  title: string;
  excerpt?: string;
  content?: string;
  image: string;
  author: string;
  date: string;
  show_in_nav?: boolean;
}

export interface CorporatePartnerBrand {
  name: string;
  logo?: string;
}

export interface CorporatePartnerGroup {
  group_title: string;
  brands: CorporatePartnerBrand[];
}

export interface CorporateHighlightBand {
  heading: string;
  description: string;
  image: string;
}

export interface CorporateNavPage extends ProductDetailPage {
  id: string;
  title: string;
  slug: string;
  template: "about" | "cards_grid" | "detail";
  nav_indent?: boolean;
  grid_kicker?: string;
  grid_heading?: string;
  posts?: CorporatePostItem[];
  about_data?: CorporateAboutData;
  highlight_band?: CorporateHighlightBand;
  partner_heading?: string;
  partner_description?: string;
  partner_groups?: CorporatePartnerGroup[];
}

export interface ChannelPartnerBenefit {
  title: string;
  desc: string;
}

export interface ChannelPartnerPageConfig {
  hero_badge?: string;
  hero_title?: string;
  hero_description?: string;
  hero_cta_text?: string;
  solutions_heading?: string;
  solutions_subheading?: string;
  benefits?: ChannelPartnerBenefit[];
  form_badge?: string;
  form_heading?: string;
  form_description?: string;
}

export interface LegacySectionConfig {
  enabled?: boolean;
  badge: string;
  title: string;
  subtitle: string;
  description: string;
  cta_text: string;
  cta_link: string;
  background_image: string;
}

export const DEFAULT_LEGACY_SECTION: LegacySectionConfig = {
  enabled: true,
  badge: "Golchha Organization",
  title: "Carrying A Century Old Legacy",
  subtitle: "100 Years of Trust",
  description:
    "The Golchha Organization, one of the most prominent and successful business conglomerates in Nepal. It was founded in the 1930s by the late Ram Lal Golchha and has since played a significant role in shaping Nepal's economy and development. The organization has been instrumental in Nepal's economic development with investment in various sectors, including manufacturing, trading, banking, insurance, and hospitality.",
  cta_text: "Learn More",
  cta_link: "/about",
  background_image: "/legacy-campus.jpg",
};

export interface HomePageContent {
  id?: string;
  // About / Brand Foundation
  about_badge: string;
  about_title: string;
  about_subtitle: string;
  about_description: string;
  about_image: string;
  about_secondary_image?: string;
  about_features: FeatureItem[];
  about_cta_text: string;
  about_cta_link: string;
  about_secondary_cta_text: string;
  about_secondary_cta_link: string;
  legacy_section?: LegacySectionConfig;

  // Why Choose Us
  why_badge: string;
  why_title: string;
  why_subtitle?: string;
  why_description: string;
  why_items: WhyItem[];
  why_assurance_text?: string;
  why_cta_text?: string;
  why_cta_link?: string;

  // Authorized Technical Services
  services_badge: string;
  services_title: string;
  services_description: string;
  services_cta_text?: string;
  services_cta_link?: string;
  services_items: ServiceItem[];
  services_nav_pages?: ServiceNavPage[];
  corporate_nav_pages?: CorporateNavPage[];

  // Products & Solutions
  products_badge: string;
  products_title: string;
  products_description: string;
  products_cta_text: string;
  products_cta_link: string;
  products_items: ProductItem[];
  channel_partner_page?: ChannelPartnerPageConfig;

  // Featured Hardware Products Catalog
  catalog_badge: string;
  catalog_title: string;
  catalog_description: string;
  catalog_cta_text: string;
  catalog_cta_link: string;

  // Counters
  counters: CounterItem[];
  updated_at?: string;
}

export const homeContentService = {
  async get(): Promise<HomePageContent | null> {
    try {
      const response = await axiosInstance.get("/store/home-content/");
      return response.data as HomePageContent;
    } catch (error) {
      console.error("Error fetching home content:", error);
      return null;
    }
  },

  async getAdmin(): Promise<HomePageContent | null> {
    try {
      const response = await axiosInstance.get("/admin/home-content/");
      return response.data as HomePageContent;
    } catch (error) {
      console.error("Error fetching admin home content:", error);
      return null;
    }
  },

  async update(data: Partial<HomePageContent>): Promise<HomePageContent> {
    const response = await axiosInstance.put("/admin/home-content/", data);
    return response.data as HomePageContent;
  }
};
