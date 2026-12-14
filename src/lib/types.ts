/**
 * Shared TypeScript types for products, categories, and brands.
 * All data is fetched from the Django REST API — no static arrays here.
 */

export type CompanyGalleryImage = {
  id: number;
  image: string;
  created_at: string;
};

export type FooterSettings = {
  id: number;
  company_name: string;
  email: string;
  phone: string;
  opening_hours_weekday: string;
  opening_hours_weekend: string;
  show_store_locations: boolean;
  location_title: string;
  show_information: boolean;
  show_policies: boolean;
  show_customer_service: boolean;
  facebook_url?: string;
  twitter_url?: string;
  instagram_url?: string;
  linkedin_url?: string;
  youtube_url?: string;
  privacy_policy_content?: string;
  return_policy_content?: string;
  terms_content?: string;
};

export type StoreLocationData = {
  id: number;
  name: string;
  address: string;
  phone: string;
  is_active: boolean;
  order: number;
};

export type Company = {
  id: number;
  name: string;
  slug: string;
  category?: string;
  description?: string;
  logo?: string;
  banner?: string;
  email?: string;
  phone?: string;
  address?: string;
  website?: string;
  owner?: string;
  owner_name?: string;
  created_at?: string;
  updated_at?: string;
  gallery_images?: CompanyGalleryImage[];
  footer_settings?: FooterSettings;
  store_locations?: StoreLocationData[];
  products?: Product[];
  theme_color?: string;
  theme_color_secondary?: string;
  /** Site palette from Admin → Theme & Colors (CSS color variable → "#RRGGBB") */
  theme_palette?: import("./theme").ThemePalette;
  /** Page fonts and content-card colors (Admin → Services & Corporate Content) */
  site_style?: import("./siteStyle").SiteStyle;
};

export type Product = {
  id: string;
  company?: number;
  name: string;
  slug: string;
  category: string;
  categorySlug: string;
  category_name?: string;
  brand: string;
  brand_name?: string;
  brand_slug?: string;
  price: number;
  originalPrice?: number;
  discount?: number;
  image: string;
  specs: string[];
  description: string;
  details?: string;
  inStock: boolean;
  stock: number;
  stockCount: number;
  isEndStock?: boolean;
  outOfStockSince?: string | null;
  /** false = hidden from the website (admins still see it) */
  is_active?: boolean;
  isNew?: boolean;
  isOffer?: boolean;
  isBestSeller?: boolean;
  isPopular?: boolean;
  freeShipping?: boolean;
  isLimitedStock?: boolean;
  rating: number;
  reviews: number;
  detailedSpecs?: Record<string, string>;
  collections?: string[];
  keySpecifications?: string[];
  images?: string[];
  gallery?: string[];
  // Laptop specific
  laptopSeries?: string;
  displaySize?: string;
  processor?: string;
  ram?: string;
  storage?: string;
  graphicCard?: string;
  generation?: string;
  // Monitor specific
  screenSize?: string;
  refreshRate?: string;
  panelType?: string;
  // Mobile specific
  mobileProcessor?: string;
  mobileRam?: string;
  mobileStorage?: string;
  color?: string;
  colorHex?: string;
  colors?: { name: string; hex: string }[];
  model3D?: string;
  model3DFrames?: string[];
  videoUrl?: string;
  type?: string;
  features?: string[];
  category_path?: string;
  category_hierarchy?: { name: string; slug: string; full_path: string }[];
  datasheet_url?: string;
  datasheetUrl?: string;
  downloads?: { title?: string; name: string; url: string; type: string }[];
  created_at?: string;
};

export type CategorySection = {
  title: string;
  items: { name: string; slug: string }[];
};

export type Category = {
  id?: string;
  name: string;
  slug: string;
  icon?: string;
  parent?: string | null;
  parent_id?: string | null;
  parent_slug?: string | null;
  parent_name?: string | null;
  full_path?: string;
  depth?: number;
  children?: Category[];
  product_count?: number;
  description?: string;
  image?: string;
  is_active?: boolean;
  order?: number;
  subcategories?: { name: string; slug: string }[];
  brands?: string[];
  brand_list?: string[];
  related_brands?: string[];
  sections?: CategorySection[];
};

export type Brand = {
  name: string;
  slug?: string;
  logo?: string;
  description?: string;
  is_active?: boolean;
  product_count?: number;
};

export interface MegaMenuItem {
  title: string;
  href: string;
  columns: {
    type: 'brands' | 'categories' | 'products';
    title?: string;
    items: {
      name: string;
      href: string;
      image?: string;
      price?: number;
      badge?: string;
      type?: string;
      features?: string[];
    }[];
  }[];
  banner?: {
    text: string;
    buttonText: string;
    buttonHref: string;
    backgroundColor?: string;
    discount?: number;
  };
}
