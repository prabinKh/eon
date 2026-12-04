import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  Save, 
  Upload, 
  Plus, 
  Trash2, 
  Sparkles, 
  Building2, 
  ShieldCheck, 
  Wrench, 
  Layers, 
  TrendingUp, 
  Eye, 
  RefreshCw,
  Package,
  ArrowLeft,
  ArrowRight,
  FileEdit,
  X,
  Landmark
} from "lucide-react";
import { homeContentService, DEFAULT_LEGACY_SECTION, type HomePageContent, type LegacySectionConfig, type FeatureItem, type WhyItem, type ServiceItem, type CounterItem, type ProductItem, type ProductDetailPage, type ServiceNavPage } from "@/api/homeContentService";
import { uploadService } from "@/api/uploadService";
import { toast } from "sonner";
import { Link, useSearchParams } from "react-router-dom";
import { DetailPageBuilderFields } from "./components/DetailPageBuilderFields";
import { buildDefaultDetailPage, buildDefaultServiceCenterCardPage, buildDefaultServiceNavPage, DEFAULT_SERVICE_NAV_PAGES, toSolutionSlug } from "@/lib/solutionPageDefaults";
import { MEDIA_ACCEPT, MediaAsset } from "@/components/MediaAsset";

export const HomePageSettings = () => {
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get("tab");
  const validTabs = ["about", "legacy", "why", "services", "catalog", "products", "counters"] as const;
  const resolvedTab = validTabs.includes(initialTab as (typeof validTabs)[number])
    ? (initialTab as (typeof validTabs)[number])
    : "about";
  const [activeTab, setActiveTab] = useState<"about" | "legacy" | "why" | "services" | "catalog" | "products" | "counters">(resolvedTab);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingSecondary, setUploadingSecondary] = useState(false);
  const [uploadingLegacy, setUploadingLegacy] = useState(false);
  const [uploadingCardIdx, setUploadingCardIdx] = useState<number | null>(null);
  const [editingDetailCardIdx, setEditingDetailCardIdx] = useState<number | null>(null);
  const [editingServiceNavIdx, setEditingServiceNavIdx] = useState<number | null>(null);
  const [editingServiceCardIdx, setEditingServiceCardIdx] = useState<number | null>(null);

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam && validTabs.includes(tabParam as (typeof validTabs)[number])) {
      setActiveTab(tabParam as (typeof validTabs)[number]);
    }
  }, [searchParams]);

  const [formData, setFormData] = useState<HomePageContent>({
    about_badge: "BRAND FOUNDATION",
    about_title: "EON technology pvt. ltd.",
    about_subtitle: "Technology Distribution for Nepal’s Business Ecosystem",
    about_description: "EON Technology is a dedicated B2B technology distribution partner connecting world-class global technology brands with Nepal’s dealers, system integrators, and business customers. We make hardware access, technical specifications, and channel support easier through one trusted partner across IT • Security • Networking • Audio.",
    about_image: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80",
    about_secondary_image: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80",
    about_features: [
      { title: "100% Genuine Guaranteed", desc: "Official manufacturer warranties and direct distribution" },
      { title: "Authorized Service Center", desc: "Certified technicians, original spare parts, and fast turnaround" }
    ],
    about_cta_text: "Become an EON Channel Partner",
    about_cta_link: "/solutions",
    about_secondary_cta_text: "Contact EON Technology",
    about_secondary_cta_link: "/service-center",
    legacy_section: DEFAULT_LEGACY_SECTION,

    why_badge: "ENTERPRISE EXCELLENCE",
    why_title: "Why Nepal’s Technology Channel Chooses",
    why_subtitle: "EON Technology Pvt. Ltd.",
    why_description: "Engineered for uncompromising reliability, official distribution warranties, fast RMA processing, and certified engineer support.",
    why_items: [
      { title: "Official Brand Warranties", desc: "100% genuine hardware with verified manufacturer backing and direct RMA pathways.", tag: "Authorized", icon: "ShieldCheck" },
      { title: "Scalable Infrastructure", desc: "Turnkey enterprise servers, SAN storage, optical networking, and 4K surveillance.", tag: "Enterprise", icon: "Cpu" },
      { title: "Certified Component RMA Center", desc: "Official in-house component maintenance facility ensuring minimum downtime.", tag: "Service Hub", icon: "Wrench" },
      { title: "Dedicated B2B Channel Support", desc: "Pre-sales engineering consultations, solution architecture, and prompt quotation.", tag: "Partner First", icon: "Users" }
    ],
    why_assurance_text: "Every system distributed by Eon Technology Pvt. Ltd. carries manufacturer serial traceability and verified warranty.",
    why_cta_text: "Learn About Authorized Warranty",
    why_cta_link: "/service-center",

    services_badge: "AUTHORIZED TECHNICAL SERVICES",
    services_title: "Component Maintenance & Technical Support",
    services_description: "Certified component-level diagnosis, hardware warranty RMA processing, enterprise surveillance SLAs, and rapid turnaround.",
    services_cta_text: "Book A Service Request",
    services_cta_link: "/service-center",
    services_items: [
      { title: "Component-Level Micro Repair", desc: "Precision BGA chip rework, motherboard capacitor diagnostics, and power rail restoration.", turnaround: "24-48h Priority", icon: "Wrench", cta_text: "View Service Center", link: "/service-center" },
      { title: "Enterprise Surveillance SLA", desc: "On-site NVR/XVR maintenance, camera calibration, optical cleaning, and firmware compliance.", turnaround: "Same-Day Dispatch", icon: "ShieldCheck", cta_text: "View Service Center", link: "/service-center" },
      { title: "Structured Cabling & Fiber Splicing", desc: "OTDR testing, core-alignment fusion splicing, and structured rack cabling certification.", turnaround: "Scheduled Deployment", icon: "Network", cta_text: "View Service Center", link: "/service-center" },
      { title: "Official Warranty & RMA Processing", desc: "Direct manufacturer RMA claim fulfillment, instant DOA replacements, and status tracking.", turnaround: "Rapid Exchange", icon: "CheckCircle2", cta_text: "View Service Center", link: "/service-center" }
    ],
    services_nav_pages: DEFAULT_SERVICE_NAV_PAGES,

    products_badge: "PRODUCTS",
    products_title: "Powering Possibilities With Complete IT Solutions",
    products_description: "EON Technology offers a wide range of products from mobile to computing products, servers, storage, networking, security, surveillance, GIS, databases, video conferencing etc.",
    products_cta_text: "View More",
    products_cta_link: "/solutions",
    products_items: [
      {
        id: "storage",
        title: "Storage",
        desc: "High-speed NVMe SSDs, enterprise HDDs, NAS storage, and external backup drives.",
        image: "https://images.unsplash.com/photo-1597852074816-d933c7d2b988?auto=format&fit=crop&w=800&q=80",
        link: "/category/storage"
      },
      {
        id: "computer-accessories",
        title: "Computer Accessories",
        desc: "Keyboards, mice, USB-C hubs, docking stations, cables, and workstation peripherals.",
        image: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80",
        link: "/category/computer-accessories"
      },
      {
        id: "laptop",
        title: "Laptop",
        desc: "Business ultrabooks, creator workstations, and high-performance portable laptops.",
        image: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=800&q=80",
        link: "/category/laptop"
      },
      {
        id: "gaming",
        title: "Gaming",
        desc: "Esports gaming rigs, RGB chassis, mechanical keyboards, headsets, and liquid cooling.",
        image: "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=800&q=80",
        link: "/category/gaming"
      },
      {
        id: "network",
        title: "Network",
        desc: "Enterprise switches, PoE backbones, Wi-Fi routers, fiber optics, and structured cabling.",
        image: "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=800&q=80",
        link: "/category/network"
      },
      {
        id: "surveillance",
        title: "Surveillance",
        desc: "AI 4K CCTV cameras, NVR/XVR recorders, perimeter security, and smart monitoring.",
        image: "https://images.unsplash.com/photo-1557597774-9d273605dfa9?auto=format&fit=crop&w=800&q=80",
        link: "/category/surveillance"
      },
      {
        id: "monitor",
        title: "Monitor",
        desc: "4K UHD, high-refresh gaming, and commercial display monitors for every workspace.",
        image: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=800&q=80",
        link: "/category/monitor"
      }
    ],

    catalog_badge: "OFFICIAL PRODUCT CATALOG",
    catalog_title: "Genuine Hardware & Products Portfolio",
    catalog_description: "Explore official manufacturer warranty products across Dahua, CP Plus, Ant Esports, Intex, and Bestor directly available for Nepal's IT channel.",
    catalog_cta_text: "Explore Full Catalog",
    catalog_cta_link: "/category/all",

    counters: [
      { value: "18", suffix: "+", label: "Years Channel Leadership", desc: "Dedicated B2B tech distribution in Nepal" },
      { value: "500", suffix: "+", label: "Active Dealer Network", desc: "Trusted partners across all provinces" },
      { value: "4300", suffix: "+", label: "Genuine SKU Catalog", desc: "IT, security, networking and audio" },
      { value: "99.8", suffix: "%", label: "SLA Turnaround Rate", desc: "Fast RMA fulfillment and support" }
    ]
  });

  useEffect(() => {
    loadContent();
  }, []);

  const loadContent = async () => {
    try {
      setLoading(true);
      const data = await homeContentService.getAdmin();
      if (data) {
        setFormData(prev => ({
          ...prev,
          ...data,
          catalog_badge: data.catalog_badge || prev.catalog_badge,
          catalog_title: data.catalog_title || prev.catalog_title,
          catalog_description: data.catalog_description || prev.catalog_description,
          catalog_cta_text: data.catalog_cta_text || prev.catalog_cta_text,
          catalog_cta_link: data.catalog_cta_link || prev.catalog_cta_link,
          about_features: (data.about_features && data.about_features.length > 0) ? data.about_features : prev.about_features,
          why_title: data.why_title ?? prev.why_title,
          why_subtitle: data.why_subtitle ?? prev.why_subtitle,
          why_description: data.why_description ?? prev.why_description,
          why_items: Array.isArray(data.why_items) ? data.why_items : prev.why_items,
          why_assurance_text: data.why_assurance_text ?? prev.why_assurance_text,
          why_cta_text: data.why_cta_text ?? prev.why_cta_text,
          why_cta_link: data.why_cta_link ?? prev.why_cta_link,
          services_badge: data.services_badge ?? prev.services_badge,
          services_title: data.services_title ?? prev.services_title,
          services_description: data.services_description ?? prev.services_description,
          services_cta_text: data.services_cta_text ?? prev.services_cta_text,
          services_cta_link: data.services_cta_link ?? prev.services_cta_link,
          services_items: Array.isArray(data.services_items) ? data.services_items : prev.services_items,
          services_nav_pages: Array.isArray(data.services_nav_pages) ? data.services_nav_pages : prev.services_nav_pages,
          products_items: Array.isArray(data.products_items) ? data.products_items : prev.products_items,
          counters: (data.counters && data.counters.length > 0) ? data.counters : prev.counters,
          legacy_section:
            data.legacy_section && Object.keys(data.legacy_section).length > 0
              ? { ...DEFAULT_LEGACY_SECTION, ...data.legacy_section }
              : prev.legacy_section,
        }));
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to load home page content");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      await homeContentService.update(formData);
      await queryClient.invalidateQueries({ queryKey: ["home-content"] });
      window.dispatchEvent(new CustomEvent("home-content-updated"));
      toast.success("Home page & About page content updated successfully!");
    } catch (err) {
      console.error(err);
      toast.error("Failed to save changes");
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploading(true);
      const url = await uploadService.uploadImage(file, `home/about_${Date.now()}`);
      setFormData(prev => ({ ...prev, about_image: url }));
      toast.success("Primary image uploaded successfully");
    } catch (err) {
      toast.error("Failed to upload image");
    } finally {
      setUploading(false);
    }
  };

  const handleSecondaryImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingSecondary(true);
      const url = await uploadService.uploadImage(file, `home/about_secondary_${Date.now()}`);
      setFormData(prev => ({ ...prev, about_secondary_image: url }));
      toast.success("Secondary image uploaded successfully");
    } catch (err) {
      toast.error("Failed to upload secondary image");
    } finally {
      setUploadingSecondary(false);
    }
  };

  const updateLegacyField = <K extends keyof LegacySectionConfig>(
    field: K,
    value: LegacySectionConfig[K]
  ) => {
    setFormData(prev => ({
      ...prev,
      legacy_section: {
        ...(prev.legacy_section || DEFAULT_LEGACY_SECTION),
        [field]: value,
      },
    }));
  };

  const handleLegacyMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingLegacy(true);
      const url = await uploadService.uploadImage(file, `home/legacy_${Date.now()}`);
      updateLegacyField("background_image", url);
      toast.success("Legacy section media uploaded");
    } catch {
      toast.error("Failed to upload media");
    } finally {
      setUploadingLegacy(false);
      e.target.value = "";
    }
  };

  // Feature item helpers
  const handleAddFeature = () => {
    setFormData(prev => ({
      ...prev,
      about_features: [...prev.about_features, { title: "New Feature", desc: "Feature description" }]
    }));
  };

  const handleUpdateFeature = (index: number, field: "title" | "desc", value: string) => {
    setFormData(prev => {
      const updated = [...prev.about_features];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, about_features: updated };
    });
  };

  const handleRemoveFeature = (index: number) => {
    setFormData(prev => ({
      ...prev,
      about_features: prev.about_features.filter((_, i) => i !== index)
    }));
  };

  // Why Item helpers
  const handleAddWhyItem = () => {
    setFormData(prev => ({
      ...prev,
      why_items: [...prev.why_items, { title: "Pillar Title", desc: "Pillar description", tag: "Highlight", icon: "ShieldCheck" }]
    }));
  };

  const handleUpdateWhyItem = (index: number, field: keyof WhyItem, value: string) => {
    setFormData(prev => {
      const updated = [...prev.why_items];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, why_items: updated };
    });
  };

  const handleRemoveWhyItem = (index: number) => {
    setFormData(prev => ({
      ...prev,
      why_items: prev.why_items.filter((_, i) => i !== index)
    }));
  };

  // Services Item helpers
  const handleAddServiceItem = () => {
    const num = (formData.services_items || []).length + 1;
    const defaultTitle = `Service Card ${num}`;
    const slug = `${toSolutionSlug(defaultTitle)}-${Date.now()}`;
    setFormData(prev => ({
      ...prev,
      services_items: [
        ...prev.services_items,
        {
          id: slug,
          slug,
          title: defaultTitle,
          desc: "Describe diagnostic workflow, RMA coverage, and repair capabilities.",
          turnaround: "24-48h",
          icon: "Wrench",
          cta_text: "View Service Details",
          link: `/service-center/${slug}`,
          detail_page: buildDefaultServiceCenterCardPage(defaultTitle),
        }
      ]
    }));
  };

  const handleUpdateServiceItem = (index: number, field: keyof ServiceItem, value: string) => {
    setFormData(prev => {
      const updated = [...prev.services_items];
      const current = updated[index];
      if (!current) return prev;
      const next: ServiceItem = { ...current, [field]: value };
      if (field === "title") {
        const oldAutoSlug = toSolutionSlug(current.title || "");
        const currentSlug = current.slug || oldAutoSlug;
        if (!current.slug || currentSlug === oldAutoSlug) {
          const newSlug = toSolutionSlug(value);
          next.slug = newSlug;
          if (!current.link || current.link === "/service-center" || current.link === `/service-center/${oldAutoSlug}`) {
            next.link = `/service-center/${newSlug}`;
          }
        }
      }
      updated[index] = next;
      return { ...prev, services_items: updated };
    });
  };

  const handleUpdateServiceCardDetailPage = (index: number, detailPage: Required<ProductDetailPage>) => {
    setFormData(prev => {
      const updated = [...prev.services_items];
      if (!updated[index]) return prev;
      updated[index] = {
        ...updated[index],
        detail_page: detailPage,
      };
      return { ...prev, services_items: updated };
    });
  };

  const handleRemoveServiceItem = (index: number) => {
    setFormData(prev => ({
      ...prev,
      services_items: prev.services_items.filter((_, i) => i !== index)
    }));
  };

  // Navbar Services Dropdown Page helpers
  const handleAddServiceNavPage = () => {
    const count = (formData.services_nav_pages || []).length + 1;
    const newPage = buildDefaultServiceNavPage(`New Service Page ${count}`);
    setFormData(prev => ({
      ...prev,
      services_nav_pages: [...(prev.services_nav_pages || []), newPage]
    }));
  };

  const handleUpdateServiceNavField = (
    index: number,
    field: "title" | "slug",
    value: string
  ) => {
    setFormData(prev => {
      const updated = [...(prev.services_nav_pages || [])];
      if (!updated[index]) return prev;
      const oldAutoSlug = toSolutionSlug(updated[index].title || "");
      const next: ServiceNavPage = { ...updated[index], [field]: value };
      if (field === "title" && (!updated[index].slug || updated[index].slug === oldAutoSlug)) {
        next.slug = toSolutionSlug(value);
      }
      updated[index] = next;
      return { ...prev, services_nav_pages: updated };
    });
  };

  const handleUpdateServiceNavDetailPage = (
    index: number,
    detailPage: Required<ProductDetailPage>
  ) => {
    setFormData(prev => {
      const updated = [...(prev.services_nav_pages || [])];
      if (!updated[index]) return prev;
      updated[index] = {
        ...updated[index],
        ...detailPage,
      };
      return { ...prev, services_nav_pages: updated };
    });
  };

  const handleRemoveServiceNavPage = (index: number) => {
    setFormData(prev => ({
      ...prev,
      services_nav_pages: (prev.services_nav_pages || []).filter((_, i) => i !== index)
    }));
  };

  // Products items helpers
  const handleAddProductItem = () => {
    const uniqueId = `solution-${Date.now()}`;
    const defaultTitle = "New Solution";
    setFormData(prev => ({
      ...prev,
      products_items: [
        ...(prev.products_items || []),
        {
          id: uniqueId,
          title: defaultTitle,
          desc: "Description of the product solution.",
          image: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=600&q=80",
          link: `/solutions/${uniqueId}`,
          detail_page: buildDefaultDetailPage(defaultTitle, "Description of the product solution.")
        }
      ]
    }));
  };

  const handleUpdateCardDetailPage = (index: number, detailPage: Required<ProductDetailPage>) => {
    setFormData(prev => {
      const updated = [...(prev.products_items || [])];
      if (!updated[index]) return prev;
      updated[index] = {
        ...updated[index],
        detail_page: detailPage,
      };
      return { ...prev, products_items: updated };
    });
  };

  const persistProductItems = async (
    nextItems: ProductItem[],
    prevItems: ProductItem[],
    successMessage: string
  ) => {
    try {
      setSaving(true);
      await homeContentService.update({ products_items: nextItems });
      await queryClient.invalidateQueries({ queryKey: ["home-content"] });
      window.dispatchEvent(new CustomEvent("home-content-updated"));
      toast.success(successMessage);
    } catch (err) {
      console.error(err);
      setFormData(prev => ({ ...prev, products_items: prevItems }));
      toast.error("Failed to save deletion on server; changes reverted");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateProductItem = (index: number, field: keyof ProductItem, value: string) => {
    setFormData(prev => {
      const updated = [...(prev.products_items || [])];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, products_items: updated };
    });
  };

  const handleRemoveProductItem = async (index: number) => {
    const prevItems = formData.products_items || [];
    const nextItems = prevItems.filter((_, i) => i !== index);
    setFormData(prev => ({
      ...prev,
      products_items: nextItems
    }));
    if (editingDetailCardIdx === index) {
      setEditingDetailCardIdx(null);
    } else if (editingDetailCardIdx !== null && editingDetailCardIdx > index) {
      setEditingDetailCardIdx(editingDetailCardIdx - 1);
    }
    await persistProductItems(nextItems, prevItems, "Solution card deleted and saved!");
  };

  const handleMoveProductItem = (index: number, direction: -1 | 1) => {
    setFormData(prev => {
      const list = [...(prev.products_items || [])];
      const target = index + direction;
      if (target < 0 || target >= list.length) return prev;
      [list[index], list[target]] = [list[target], list[index]];
      return { ...prev, products_items: list };
    });
  };

  const handleProductCardImageUpload = async (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingCardIdx(index);
      const url = await uploadService.uploadImage(file, `home/solutions_${Date.now()}`);
      handleUpdateProductItem(index, "image", url);
      toast.success("Card image uploaded");
    } catch {
      toast.error("Failed to upload card image");
    } finally {
      setUploadingCardIdx(null);
      e.target.value = "";
    }
  };

  // Counter helpers
  const handleAddCounter = () => {
    setFormData(prev => ({
      ...prev,
      counters: [...prev.counters, { value: "100", suffix: "+", label: "Metric Label", desc: "Sub description" }]
    }));
  };

  const handleUpdateCounter = (index: number, field: keyof CounterItem, value: string) => {
    setFormData(prev => {
      const updated = [...prev.counters];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, counters: updated };
    });
  };

  const handleRemoveCounter = (index: number) => {
    setFormData(prev => ({
      ...prev,
      counters: prev.counters.filter((_, i) => i !== index)
    }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <RefreshCw className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
            Home & About Page Content Editor
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Easily edit the About page, Brand Foundation, Why Choose Us, Products showcase, and Services sections displayed on your website.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/about"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent hover:bg-accent/80 border border-border text-xs font-bold transition-colors"
          >
            <Eye size={14} />
            <span>Preview Page</span>
          </Link>

          <button
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs uppercase tracking-wider transition-all shadow-md hover:shadow-lg disabled:opacity-50"
          >
            {saving ? <RefreshCw className="animate-spin" size={14} /> : <Save size={14} />}
            <span>{saving ? "Saving..." : "Save Changes"}</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-2">
        <button
          onClick={() => setActiveTab("about")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all ${
            activeTab === "about"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:bg-accent hover:text-foreground"
          }`}
        >
          <Building2 size={16} />
          <span>Brand Foundation / About</span>
        </button>

        <button
          onClick={() => setActiveTab("legacy")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all ${
            activeTab === "legacy"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:bg-accent hover:text-foreground"
          }`}
        >
          <Landmark size={16} />
          <span>Legacy / Organization</span>
        </button>

        <button
          onClick={() => setActiveTab("why")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all ${
            activeTab === "why"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:bg-accent hover:text-foreground"
          }`}
        >
          <ShieldCheck size={16} />
          <span>Why Choose Us</span>
        </button>

        <button
          onClick={() => setActiveTab("services")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all ${
            activeTab === "services"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:bg-accent hover:text-foreground"
          }`}
        >
          <Wrench size={16} />
          <span>Authorized Services</span>
        </button>

        <button
          onClick={() => setActiveTab("catalog")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all ${
            activeTab === "catalog"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:bg-accent hover:text-foreground"
          }`}
        >
          <Package size={16} />
          <span>Hardware Catalog</span>
        </button>

        <button
          onClick={() => setActiveTab("products")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all ${
            activeTab === "products"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:bg-accent hover:text-foreground"
          }`}
        >
          <Layers size={16} />
          <span>Enterprise IT Solutions</span>
        </button>

        <button
          onClick={() => setActiveTab("counters")}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all ${
            activeTab === "counters"
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:bg-accent hover:text-foreground"
          }`}
        >
          <TrendingUp size={16} />
          <span>Impact Counters</span>
        </button>
      </div>

      {/* Tab 1: Brand Foundation / About */}
      {activeTab === "about" && (
        <div className="bg-card rounded-2xl border border-border p-6 space-y-6 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Section Pre-Title / Badge
              </label>
              <input
                type="text"
                value={formData.about_badge}
                onChange={e => setFormData({ ...formData, about_badge: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-accent/40 border border-border text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="e.g. BRAND FOUNDATION"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Subtitle
              </label>
              <input
                type="text"
                value={formData.about_subtitle}
                onChange={e => setFormData({ ...formData, about_subtitle: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-accent/40 border border-border text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="Subtitle"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Main Heading Title
            </label>
            <input
              type="text"
              value={formData.about_title}
              onChange={e => setFormData({ ...formData, about_title: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-accent/40 border border-border text-sm font-bold focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="Main Title"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Description / Narrative (Markdown or Plain Text)
            </label>
            <textarea
              rows={4}
              value={formData.about_description}
              onChange={e => setFormData({ ...formData, about_description: e.target.value })}
              className="w-full px-4 py-3 rounded-xl bg-accent/40 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="Describe your corporate mission, authorized brands, and presence..."
            />
          </div>

          {/* Two About Media Slots & Previews (Image or Video) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Media 1 (Primary Background Image or Video)
              </label>
              <div className="flex flex-col sm:flex-row items-center gap-2">
                <input
                  type="text"
                  value={formData.about_image}
                  onChange={e => setFormData({ ...formData, about_image: e.target.value })}
                  className="flex-1 w-full px-4 py-2.5 rounded-xl bg-accent/40 border border-border text-sm"
                  placeholder="Primary Image or Video URL"
                />
                <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent hover:bg-accent/80 border border-border text-xs font-bold cursor-pointer shrink-0">
                  <Upload size={14} />
                  <span>{uploading ? "Uploading..." : "Upload Media 1"}</span>
                  <input
                    type="file"
                    accept={MEDIA_ACCEPT}
                    onChange={handleImageUpload}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>
              </div>
              {formData.about_image && (
                <div className="mt-2 w-48 h-28 rounded-xl overflow-hidden border border-border">
                  <MediaAsset src={formData.about_image} alt="Primary preview" className="w-full h-full object-cover" />
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Media 2 (Overlapping Foreground Image or Video)
              </label>
              <div className="flex flex-col sm:flex-row items-center gap-2">
                <input
                  type="text"
                  value={formData.about_secondary_image || ""}
                  onChange={e => setFormData({ ...formData, about_secondary_image: e.target.value })}
                  className="flex-1 w-full px-4 py-2.5 rounded-xl bg-accent/40 border border-border text-sm"
                  placeholder="Secondary Image or Video URL"
                />
                <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent hover:bg-accent/80 border border-border text-xs font-bold cursor-pointer shrink-0">
                  <Upload size={14} />
                  <span>{uploadingSecondary ? "Uploading..." : "Upload Media 2"}</span>
                  <input
                    type="file"
                    accept={MEDIA_ACCEPT}
                    onChange={handleSecondaryImageUpload}
                    disabled={uploadingSecondary}
                    className="hidden"
                  />
                </label>
              </div>
              {formData.about_secondary_image && (
                <div className="mt-2 w-48 h-28 rounded-xl overflow-hidden border border-border">
                  <MediaAsset src={formData.about_secondary_image} alt="Secondary preview" className="w-full h-full object-cover" />
                </div>
              )}
            </div>
          </div>

          {/* Features Points */}
          <div className="space-y-3 pt-4 border-t border-border">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Key Bullet Points / Badges
              </label>
              <button
                type="button"
                onClick={handleAddFeature}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
              >
                <Plus size={14} />
                <span>Add Point</span>
              </button>
            </div>

            <div className="space-y-3">
              {formData.about_features.map((feat, idx) => (
                <div key={idx} className="flex items-center gap-3 p-3 rounded-xl bg-accent/30 border border-border">
                  <input
                    type="text"
                    value={feat.title}
                    onChange={e => handleUpdateFeature(idx, "title", e.target.value)}
                    placeholder="Feature title"
                    className="w-1/3 px-3 py-1.5 rounded-lg bg-background border border-border text-xs font-bold"
                  />
                  <input
                    type="text"
                    value={feat.desc}
                    onChange={e => handleUpdateFeature(idx, "desc", e.target.value)}
                    placeholder="Feature detail"
                    className="flex-1 px-3 py-1.5 rounded-lg bg-background border border-border text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveFeature(idx)}
                    className="text-destructive hover:bg-destructive/10 p-1.5 rounded-lg transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* CTAs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-border">
            <div className="space-y-2">
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                Primary CTA Button
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={formData.about_cta_text}
                  onChange={e => setFormData({ ...formData, about_cta_text: e.target.value })}
                  placeholder="Button text"
                  className="w-1/2 px-3 py-2 rounded-xl bg-accent/40 border border-border text-xs font-bold"
                />
                <input
                  type="text"
                  value={formData.about_cta_link}
                  onChange={e => setFormData({ ...formData, about_cta_link: e.target.value })}
                  placeholder="Link URL"
                  className="w-1/2 px-3 py-2 rounded-xl bg-accent/40 border border-border text-xs"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                Secondary CTA Button
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={formData.about_secondary_cta_text}
                  onChange={e => setFormData({ ...formData, about_secondary_cta_text: e.target.value })}
                  placeholder="Button text"
                  className="w-1/2 px-3 py-2 rounded-xl bg-accent/40 border border-border text-xs font-bold"
                />
                <input
                  type="text"
                  value={formData.about_secondary_cta_link}
                  onChange={e => setFormData({ ...formData, about_secondary_cta_link: e.target.value })}
                  placeholder="Link URL"
                  className="w-1/2 px-3 py-2 rounded-xl bg-accent/40 border border-border text-xs"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 1b: Legacy / Organization Banner (Below Brand Foundation) */}
      {activeTab === "legacy" && (() => {
        const legacy = formData.legacy_section || DEFAULT_LEGACY_SECTION;
        return (
          <div className="bg-card rounded-2xl border border-border p-6 space-y-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-border">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">
                  Century Legacy Banner (Shown Below Brand Foundation)
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Customize the Golchha Organization / Legacy full-width section below Brand Foundation on the Home page.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-accent/50 border border-border text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={legacy.enabled !== false}
                  onChange={e => updateLegacyField("enabled", e.target.checked)}
                  className="rounded border-border"
                />
                <span>Show on Home Page</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Pill Badge Text
                </label>
                <input
                  type="text"
                  value={legacy.badge}
                  onChange={e => updateLegacyField("badge", e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-accent/40 border border-border text-sm font-semibold"
                  placeholder="e.g. Golchha Organization"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Subtitle / Trust Tagline
                </label>
                <input
                  type="text"
                  value={legacy.subtitle}
                  onChange={e => updateLegacyField("subtitle", e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-accent/40 border border-border text-sm font-semibold"
                  placeholder="e.g. 100 Years of Trust"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Main Heading Title
              </label>
              <input
                type="text"
                value={legacy.title}
                onChange={e => updateLegacyField("title", e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-accent/40 border border-border text-sm font-bold"
                placeholder="e.g. Carrying A Century Old Legacy"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Narrative Description
              </label>
              <textarea
                rows={4}
                value={legacy.description}
                onChange={e => updateLegacyField("description", e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-accent/40 border border-border text-sm leading-relaxed"
                placeholder="Write the organization heritage story..."
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-border">
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Button Text
                </label>
                <input
                  type="text"
                  value={legacy.cta_text}
                  onChange={e => updateLegacyField("cta_text", e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-accent/40 border border-border text-sm font-bold"
                  placeholder="e.g. Learn More"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Button Link / Route
                </label>
                <input
                  type="text"
                  value={legacy.cta_link}
                  onChange={e => updateLegacyField("cta_link", e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-accent/40 border border-border text-sm"
                  placeholder="e.g. /about"
                />
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-border">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Background Image or Video
              </label>
              <div className="flex flex-col sm:flex-row items-center gap-2">
                <input
                  type="text"
                  value={legacy.background_image}
                  onChange={e => updateLegacyField("background_image", e.target.value)}
                  className="flex-1 w-full px-4 py-2.5 rounded-xl bg-accent/40 border border-border text-sm"
                  placeholder="/legacy-campus.jpg or uploaded image/video URL"
                />
                <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold cursor-pointer shrink-0">
                  <Upload size={14} />
                  <span>{uploadingLegacy ? "Uploading..." : "Upload Media"}</span>
                  <input
                    type="file"
                    accept={MEDIA_ACCEPT}
                    onChange={handleLegacyMediaUpload}
                    disabled={uploadingLegacy}
                    className="hidden"
                  />
                </label>
              </div>
              {legacy.background_image && (
                <div className="mt-2 relative w-full max-w-md h-44 rounded-2xl overflow-hidden border border-border bg-slate-950">
                  <MediaAsset
                    src={legacy.background_image}
                    fallbackSrc="/legacy-campus.jpg"
                    alt="Legacy banner preview"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent pointer-events-none flex items-end p-4">
                    <span className="text-white text-xs font-bold">{legacy.title || "Preview"}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* Tab 2: Why Choose Us */}
      {activeTab === "why" && (
        <div className="bg-card rounded-2xl border border-border p-6 space-y-6 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Heading Line 1 (Single Line)
              </label>
              <input
                type="text"
                value={formData.why_title}
                onChange={e => setFormData({ ...formData, why_title: e.target.value })}
                placeholder="Why Nepal’s Technology Channel Chooses"
                className="w-full px-4 py-2.5 rounded-xl bg-accent/40 border border-border text-sm font-bold"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Heading Line 2 (Under Line 1)
              </label>
              <input
                type="text"
                value={formData.why_subtitle || ""}
                onChange={e => setFormData({ ...formData, why_subtitle: e.target.value })}
                placeholder="EON Technology Pvt. Ltd."
                className="w-full px-4 py-2.5 rounded-xl bg-accent/40 border border-border text-sm font-bold"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Section Description
            </label>
            <textarea
              rows={2}
              value={formData.why_description}
              onChange={e => setFormData({ ...formData, why_description: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-accent/40 border border-border text-sm"
            />
          </div>

          {/* Why Items Cards */}
          <div className="space-y-4 pt-4 border-t border-border">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">
                Pillars & Advantages ({formData.why_items.length})
              </h3>
              <button
                type="button"
                onClick={handleAddWhyItem}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-primary-foreground bg-primary hover:bg-primary/90 px-3 py-1.5 rounded-lg shadow-sm"
              >
                <Plus size={14} />
                <span>Add Advantage</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {formData.why_items.map((item, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-accent/30 border border-border space-y-3 relative">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase text-primary">Card #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveWhyItem(idx)}
                      title="Delete Card"
                      className="inline-flex items-center gap-1 text-destructive hover:bg-destructive/10 px-2 py-1 rounded-lg text-xs font-semibold"
                    >
                      <Trash2 size={14} />
                      <span>Delete</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={item.title}
                      onChange={e => handleUpdateWhyItem(idx, "title", e.target.value)}
                      placeholder="Card Title"
                      className="w-full px-3 py-1.5 rounded-lg bg-background border border-border text-xs font-bold sm:col-span-1"
                    />
                    <input
                      type="text"
                      value={item.tag}
                      onChange={e => handleUpdateWhyItem(idx, "tag", e.target.value)}
                      placeholder="Tag (e.g. Authorized)"
                      className="w-full px-3 py-1.5 rounded-lg bg-background border border-border text-xs font-semibold"
                    />
                    <select
                      value={item.icon || "ShieldCheck"}
                      onChange={e => handleUpdateWhyItem(idx, "icon", e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg bg-background border border-border text-xs font-semibold"
                    >
                      <option value="ShieldCheck">ShieldCheck</option>
                      <option value="Cpu">Cpu</option>
                      <option value="Wrench">Wrench</option>
                      <option value="Users">Users</option>
                      <option value="Clock">Clock</option>
                      <option value="Target">Target</option>
                      <option value="Settings">Settings</option>
                      <option value="Globe2">Globe2</option>
                      <option value="CheckCircle2">CheckCircle2</option>
                    </select>
                  </div>

                  <textarea
                    rows={2}
                    value={item.desc}
                    onChange={e => handleUpdateWhyItem(idx, "desc", e.target.value)}
                    placeholder="Description narrative"
                    className="w-full px-3 py-2 rounded-lg bg-background border border-border text-xs"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Bottom Assurance Bar & CTA Button */}
          <div className="space-y-4 pt-4 border-t border-border">
            <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">
              Bottom Assurance Bar & Button
            </h3>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Assurance Note Text
              </label>
              <input
                type="text"
                value={formData.why_assurance_text || ""}
                onChange={e => setFormData({ ...formData, why_assurance_text: e.target.value })}
                placeholder="Every system distributed by Eon Technology Pvt. Ltd. carries manufacturer serial traceability and verified warranty."
                className="w-full px-4 py-2.5 rounded-xl bg-accent/40 border border-border text-sm"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Button Label
                </label>
                <input
                  type="text"
                  value={formData.why_cta_text || ""}
                  onChange={e => setFormData({ ...formData, why_cta_text: e.target.value })}
                  placeholder="Learn About Authorized Warranty"
                  className="w-full px-4 py-2.5 rounded-xl bg-accent/40 border border-border text-sm font-bold"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Button Link
                </label>
                <input
                  type="text"
                  value={formData.why_cta_link || ""}
                  onChange={e => setFormData({ ...formData, why_cta_link: e.target.value })}
                  placeholder="/service-center"
                  className="w-full px-4 py-2.5 rounded-xl bg-accent/40 border border-border text-sm"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Authorized Services */}
      {activeTab === "services" && (
        <div className="bg-card rounded-2xl border border-border p-6 space-y-6 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Badge Pre-Title
              </label>
              <input
                type="text"
                value={formData.services_badge}
                onChange={e => setFormData({ ...formData, services_badge: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-accent/40 border border-border text-sm font-semibold"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Section Heading
              </label>
              <input
                type="text"
                value={formData.services_title}
                onChange={e => setFormData({ ...formData, services_title: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-accent/40 border border-border text-sm font-bold"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Services Description
            </label>
            <textarea
              rows={2}
              value={formData.services_description}
              onChange={e => setFormData({ ...formData, services_description: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-accent/40 border border-border text-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Left Card Button Label
              </label>
              <input
                type="text"
                value={formData.services_cta_text || ""}
                onChange={e => setFormData({ ...formData, services_cta_text: e.target.value })}
                placeholder="Book A Service Request"
                className="w-full px-4 py-2.5 rounded-xl bg-accent/40 border border-border text-sm font-bold"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Left Card Button Link
              </label>
              <input
                type="text"
                value={formData.services_cta_link || ""}
                onChange={e => setFormData({ ...formData, services_cta_link: e.target.value })}
                placeholder="/service-center"
                className="w-full px-4 py-2.5 rounded-xl bg-accent/40 border border-border text-sm"
              />
            </div>
          </div>

          {/* Navbar Services Dropdown Pages */}
          <div className="space-y-4 pb-6 border-b border-border">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Navbar "Services ▾" Dropdown Pages ({(formData.services_nav_pages || []).length})
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Every item listed here appears inside the top navigation <strong>Services</strong> dropdown and opens a rich detail page with hero banner, overview &amp; alternating sections.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddServiceNavPage}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 rounded-xl shadow-sm"
              >
                <Plus size={14} />
                <span>Add Dropdown Service Page</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(formData.services_nav_pages || []).map((navSvc, idx) => (
                <div
                  key={navSvc.id || idx}
                  className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase text-emerald-700 dark:text-emerald-400">
                      Dropdown Page #{idx + 1}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <a
                        href={`/services/${navSvc.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-accent hover:bg-accent/80 text-foreground text-[11px] font-bold"
                      >
                        <Eye size={12} />
                        <span>View</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleRemoveServiceNavPage(idx)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-destructive hover:bg-destructive/10 text-[11px] font-bold"
                        title="Delete service page"
                      >
                        <Trash2 size={13} />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        Menu Title
                      </label>
                      <input
                        type="text"
                        value={navSvc.title}
                        onChange={e => handleUpdateServiceNavField(idx, "title", e.target.value)}
                        placeholder="e.g. Value Added Distribution"
                        className="w-full px-3 py-1.5 rounded-lg bg-background border border-border text-xs font-bold"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        URL Slug (/services/...)
                      </label>
                      <input
                        type="text"
                        value={navSvc.slug}
                        onChange={e => handleUpdateServiceNavField(idx, "slug", toSolutionSlug(e.target.value))}
                        placeholder="value-added-distribution"
                        className="w-full px-3 py-1.5 rounded-lg bg-background border border-border text-xs font-mono"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-border/60">
                    <span className="text-[11px] text-muted-foreground font-medium">
                      {(navSvc.detail_sections || []).length} detail rows configured
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingServiceNavIdx(idx)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs"
                    >
                      <FileEdit size={13} />
                      <span>Edit Page Content &amp; Images</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Service Cards */}
          <div className="space-y-4 pt-4 border-t border-border">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">
                  Service Center Cards &amp; Individual Pages ({formData.services_items.length})
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Every card created here displays on the Homepage &amp; Service Center and opens its own dedicated page at <code className="font-mono">/service-center/&lt;slug&gt;</code>.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddServiceItem}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-primary-foreground bg-primary hover:bg-primary/90 px-3 py-1.5 rounded-lg shadow-sm"
              >
                <Plus size={14} />
                <span>Add Service Card</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {formData.services_items.map((svc, idx) => {
                const cardSlug = toSolutionSlug(svc.slug || svc.id || svc.title);
                const cardLink =
                  svc.link && svc.link.trim() && svc.link.trim() !== "/service-center"
                    ? svc.link
                    : `/service-center/${cardSlug}`;

                return (
                <div key={idx} className="p-4 rounded-xl bg-accent/30 border border-border space-y-3 relative">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-black uppercase text-primary">Service #{idx + 1}</span>
                      <p className="text-[10px] font-mono text-muted-foreground">{cardLink}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <a
                        href={cardLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-accent hover:bg-accent/80 text-foreground text-[11px] font-bold"
                      >
                        <Eye size={12} />
                        <span>View</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleRemoveServiceItem(idx)}
                        title="Delete Service Card"
                        className="inline-flex items-center gap-1 text-destructive hover:bg-destructive/10 px-2 py-1 rounded-lg text-xs font-semibold"
                      >
                        <Trash2 size={14} />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={svc.title}
                      onChange={e => handleUpdateServiceItem(idx, "title", e.target.value)}
                      placeholder="Service title"
                      className="w-full px-3 py-1.5 rounded-lg bg-background border border-border text-xs font-bold"
                    />
                    <select
                      value={svc.icon || "Wrench"}
                      onChange={e => handleUpdateServiceItem(idx, "icon", e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg bg-background border border-border text-xs font-semibold"
                    >
                      <option value="Wrench">Wrench</option>
                      <option value="ShieldCheck">ShieldCheck</option>
                      <option value="Network">Network</option>
                      <option value="CheckCircle2">CheckCircle2</option>
                      <option value="Truck">Truck</option>
                      <option value="Store">Store</option>
                      <option value="Cpu">Cpu</option>
                      <option value="Settings">Settings</option>
                      <option value="Clock">Clock</option>
                    </select>
                  </div>

                  <textarea
                    rows={2}
                    value={svc.desc}
                    onChange={e => handleUpdateServiceItem(idx, "desc", e.target.value)}
                    placeholder="Service description"
                    className="w-full px-3 py-2 rounded-lg bg-background border border-border text-xs"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={svc.turnaround || ""}
                      onChange={e => handleUpdateServiceItem(idx, "turnaround", e.target.value)}
                      placeholder="Turnaround (e.g. 24-48h)"
                      className="w-full px-3 py-1.5 rounded-lg bg-background border border-border text-xs"
                    />
                    <input
                      type="text"
                      value={svc.cta_text || ""}
                      onChange={e => handleUpdateServiceItem(idx, "cta_text", e.target.value)}
                      placeholder="Link label (e.g. View Service Details)"
                      className="w-full px-3 py-1.5 rounded-lg bg-background border border-border text-xs font-semibold"
                    />
                    <input
                      type="text"
                      value={svc.link || cardLink}
                      onChange={e => handleUpdateServiceItem(idx, "link", e.target.value)}
                      placeholder={`/service-center/${cardSlug}`}
                      className="w-full px-3 py-1.5 rounded-lg bg-background border border-border text-xs font-mono"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-border/60">
                    <span className="text-[11px] text-muted-foreground">
                      {(svc.detail_page?.detail_sections || []).length} detail rows configured
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingServiceCardIdx(idx)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs"
                    >
                      <FileEdit size={13} />
                      <span>Edit Individual Card Page</span>
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tab: Hardware Products Catalog */}
      {activeTab === "catalog" && (
        <div className="bg-card rounded-2xl border border-border p-6 space-y-6 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Section Pre-Title / Badge
              </label>
              <input
                type="text"
                value={formData.catalog_badge}
                onChange={e => setFormData({ ...formData, catalog_badge: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-accent/40 border border-border text-sm font-semibold"
                placeholder="e.g. OFFICIAL PRODUCT CATALOG"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Main Heading Title
              </label>
              <input
                type="text"
                value={formData.catalog_title}
                onChange={e => setFormData({ ...formData, catalog_title: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-accent/40 border border-border text-sm font-bold"
                placeholder="e.g. Genuine Hardware & Products Portfolio"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Description
            </label>
            <textarea
              rows={3}
              value={formData.catalog_description}
              onChange={e => setFormData({ ...formData, catalog_description: e.target.value })}
              className="w-full px-4 py-3 rounded-xl bg-accent/40 border border-border text-sm"
              placeholder="Description narrative for hardware catalog"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-border">
            <div className="space-y-2">
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                CTA Button Text
              </label>
              <input
                type="text"
                value={formData.catalog_cta_text}
                onChange={e => setFormData({ ...formData, catalog_cta_text: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-accent/40 border border-border text-xs font-bold"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                CTA Button Link
              </label>
              <input
                type="text"
                value={formData.catalog_cta_link}
                onChange={e => setFormData({ ...formData, catalog_cta_link: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-accent/40 border border-border text-xs"
              />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-between">
            <div className="text-xs text-muted-foreground">
              Individual hardware products, pricing, stock, categories, and brands are managed directly in the <strong className="text-foreground">Products Database</strong>.
            </div>
            <Link
              to="/admin/products"
              className="px-3.5 py-1.5 rounded-lg bg-primary text-primary-foreground font-bold text-xs uppercase tracking-wider shrink-0"
            >
              Manage Products
            </Link>
          </div>
        </div>
      )}

      {/* Tab 4: Products & Solutions */}
      {activeTab === "products" && (
        <div className="bg-card rounded-2xl border border-border p-6 space-y-6 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Section Pre-Title / Badge
              </label>
              <input
                type="text"
                value={formData.products_badge}
                onChange={e => setFormData({ ...formData, products_badge: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-accent/40 border border-border text-sm font-semibold"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Main Heading Title
              </label>
              <input
                type="text"
                value={formData.products_title}
                onChange={e => setFormData({ ...formData, products_title: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-accent/40 border border-border text-sm font-bold"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Description
            </label>
            <textarea
              rows={3}
              value={formData.products_description}
              onChange={e => setFormData({ ...formData, products_description: e.target.value })}
              className="w-full px-4 py-3 rounded-xl bg-accent/40 border border-border text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-border">
            <div className="space-y-2">
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                Action Button Text
              </label>
              <input
                type="text"
                value={formData.products_cta_text}
                onChange={e => setFormData({ ...formData, products_cta_text: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-accent/40 border border-border text-xs font-bold"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                Action Button Link
              </label>
              <input
                type="text"
                value={formData.products_cta_link}
                onChange={e => setFormData({ ...formData, products_cta_link: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-accent/40 border border-border text-xs"
              />
            </div>
          </div>

          {/* Solution Cards List */}
          <div className="space-y-4 pt-4 border-t border-border">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">
                  Product Solution Cards ({(formData.products_items || []).length})
                </h3>
                <p className="text-xs text-muted-foreground">
                  Add, edit, reorder, upload images, or delete cards displayed on the home page showcase. Click Save Changes when done.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleAddProductItem}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs uppercase tracking-wider"
                >
                  <Plus size={14} />
                  <span>Add Card</span>
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider disabled:opacity-50"
                >
                  <Save size={14} />
                  <span>{saving ? "Saving..." : "Save Cards"}</span>
                </button>
              </div>
            </div>

            {(formData.products_items || []).length === 0 ? (
              <div className="p-8 rounded-xl border border-dashed border-border text-center text-xs text-muted-foreground space-y-2">
                <p>No solution cards configured yet.</p>
                <button
                  type="button"
                  onClick={handleAddProductItem}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground font-bold text-xs"
                >
                  <Plus size={14} />
                  <span>Add First Card</span>
                </button>
              </div>
            ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {(formData.products_items || []).map((item, idx) => (
                <div key={item.id || idx} className="p-4 rounded-xl bg-accent/30 border border-border space-y-3 relative flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black uppercase text-primary">Card #{idx + 1}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleMoveProductItem(idx, -1)}
                          disabled={idx === 0}
                          className="p-1 rounded-lg hover:bg-accent disabled:opacity-30 text-muted-foreground"
                          title="Move earlier"
                        >
                          <ArrowLeft size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveProductItem(idx, 1)}
                          disabled={idx === (formData.products_items || []).length - 1}
                          className="p-1 rounded-lg hover:bg-accent disabled:opacity-30 text-muted-foreground"
                          title="Move later"
                        >
                          <ArrowRight size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveProductItem(idx)}
                          className="text-destructive hover:bg-destructive/10 p-1 rounded-lg"
                          title="Delete card"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    {/* Media Preview (Image or Video), URL & Upload */}
                    <div className="space-y-1.5">
                      <div className="aspect-[16/10] w-full rounded-lg overflow-hidden bg-muted border border-border/80">
                        <MediaAsset
                          src={item.image}
                          alt={item.title}
                          className="w-full h-full object-cover"
                          fallbackSrc="https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=600&q=80"
                        />
                      </div>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={item.image}
                          onChange={e => handleUpdateProductItem(idx, "image", e.target.value)}
                          placeholder="Image or Video URL"
                          className="flex-1 min-w-0 px-3 py-1.5 rounded-lg bg-background border border-border text-xs"
                        />
                        <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-background hover:bg-accent border border-border text-[11px] font-bold cursor-pointer shrink-0">
                          <Upload size={12} />
                          <span>{uploadingCardIdx === idx ? "..." : "Upload"}</span>
                          <input
                            type="file"
                            accept={MEDIA_ACCEPT}
                            className="hidden"
                            disabled={uploadingCardIdx === idx}
                            onChange={(e) => handleProductCardImageUpload(idx, e)}
                          />
                        </label>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-muted-foreground">Title</label>
                      <input
                        type="text"
                        value={item.title}
                        onChange={e => handleUpdateProductItem(idx, "title", e.target.value)}
                        placeholder="e.g. Enterprise IT Solutions"
                        className="w-full px-3 py-1.5 rounded-lg bg-background border border-border text-xs font-bold text-primary"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-muted-foreground">Description</label>
                      <textarea
                        rows={2}
                        value={item.desc}
                        onChange={e => handleUpdateProductItem(idx, "desc", e.target.value)}
                        placeholder="Short card summary"
                        className="w-full px-3 py-1.5 rounded-lg bg-background border border-border text-xs leading-relaxed"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase text-muted-foreground">Link / Route</label>
                      <input
                        type="text"
                        value={item.link}
                        onChange={e => handleUpdateProductItem(idx, "link", e.target.value)}
                        placeholder={`e.g. /solutions/${toSolutionSlug(item.title || "solution")}`}
                        className="w-full px-3 py-1.5 rounded-lg bg-background border border-border text-xs"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setEditingDetailCardIdx(idx)}
                    className="mt-3 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors"
                  >
                    <FileEdit size={13} />
                    <span>Edit Full Detail Page</span>
                  </button>
                </div>
              ))}
            </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 5: Impact Counters */}
      {activeTab === "counters" && (
        <div className="bg-card rounded-2xl border border-border p-6 space-y-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">
                Live Numbers & Impact Statistics ({formData.counters.length})
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                These numbers animate automatically when viewers scroll into the section.
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddCounter}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
            >
              <Plus size={14} />
              <span>Add Counter</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {formData.counters.map((counter, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-accent/30 border border-border space-y-3 relative">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase text-primary">Stat #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveCounter(idx)}
                    className="text-destructive hover:bg-destructive/10 p-1 rounded-lg"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <input
                      type="text"
                      value={counter.value}
                      onChange={e => handleUpdateCounter(idx, "value", e.target.value)}
                      placeholder="Value (e.g. 18)"
                      className="w-full px-3 py-1.5 rounded-lg bg-background border border-border text-xs font-bold"
                    />
                  </div>
                  <div>
                    <input
                      type="text"
                      value={counter.suffix}
                      onChange={e => handleUpdateCounter(idx, "suffix", e.target.value)}
                      placeholder="Suffix (+, %)"
                      className="w-full px-3 py-1.5 rounded-lg bg-background border border-border text-xs font-bold"
                    />
                  </div>
                </div>

                <input
                  type="text"
                  value={counter.label}
                  onChange={e => handleUpdateCounter(idx, "label", e.target.value)}
                  placeholder="Label (e.g. Years Channel Leadership)"
                  className="w-full px-3 py-1.5 rounded-lg bg-background border border-border text-xs font-semibold"
                />

                <input
                  type="text"
                  value={counter.desc}
                  onChange={e => handleUpdateCounter(idx, "desc", e.target.value)}
                  placeholder="Sub description"
                  className="w-full px-3 py-1.5 rounded-lg bg-background border border-border text-xs text-muted-foreground"
                />
              </div>
            ))}
          </div>
        </div>
      )}
      {/* Card Detail Page Modal Editor */}
      {editingDetailCardIdx !== null && (formData.products_items || [])[editingDetailCardIdx] && (() => {
        const activeCard = (formData.products_items || [])[editingDetailCardIdx];
        const fallbackDefaults = buildDefaultDetailPage(
          activeCard.title,
          activeCard.desc,
          activeCard.image
        );
        const currentDetailPage: Required<ProductDetailPage> = {
          hero_image: activeCard.detail_page?.hero_image ?? fallbackDefaults.hero_image,
          breadcrumb_parent:
            activeCard.detail_page?.breadcrumb_parent ?? fallbackDefaults.breadcrumb_parent,
          overview_heading:
            activeCard.detail_page?.overview_heading ?? fallbackDefaults.overview_heading,
          overview_intro:
            activeCard.detail_page?.overview_intro ?? fallbackDefaults.overview_intro,
          overview_continuation:
            activeCard.detail_page?.overview_continuation ??
            fallbackDefaults.overview_continuation,
          detail_sections:
            Array.isArray(activeCard.detail_page?.detail_sections)
              ? activeCard.detail_page.detail_sections
              : fallbackDefaults.detail_sections,
        };

        return (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-card border border-border rounded-3xl p-6 sm:p-8 max-w-4xl w-full shadow-2xl space-y-6 my-8 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-border pb-4">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
                    Enterprise IT Solution Detail Page
                  </span>
                  <h3 className="text-lg font-black text-foreground">
                    {activeCard.title} — Page Content Builder
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingDetailCardIdx(null)}
                  className="w-8 h-8 rounded-full bg-accent flex items-center justify-center text-muted-foreground hover:text-foreground"
                >
                  <X size={16} />
                </button>
              </div>

              <DetailPageBuilderFields
                value={currentDetailPage}
                onChange={(updated) => handleUpdateCardDetailPage(editingDetailCardIdx, updated)}
                onSectionDeleted={async (updated) => {
                  const prevItems = formData.products_items || [];
                  const nextItems = prevItems.map((card, i) =>
                    i === editingDetailCardIdx ? { ...card, detail_page: updated } : card
                  );
                  await persistProductItems(
                    nextItems,
                    prevItems,
                    "Showcase row deleted and saved!"
                  );
                }}
                uploadPrefix={`home/solutions_detail_${toSolutionSlug(activeCard.title)}`}
              />

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                <button
                  type="button"
                  onClick={() => setEditingDetailCardIdx(null)}
                  className="px-4 py-2 rounded-xl bg-accent text-foreground text-xs font-bold"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={async () => {
                    await handleSave();
                    setEditingDetailCardIdx(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md disabled:opacity-50"
                >
                  <Save size={14} />
                  <span>{saving ? "Saving..." : "Save Detail Page"}</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Service Dropdown Detail Page Modal Builder */}
      {editingServiceNavIdx !== null &&
        formData.services_nav_pages?.[editingServiceNavIdx] && (() => {
          const activeNav = formData.services_nav_pages[editingServiceNavIdx];
          const fallbackNav = buildDefaultServiceNavPage(activeNav.title);
          const currentDetailPage: Required<ProductDetailPage> = {
            hero_image: activeNav.hero_image || fallbackNav.hero_image || "",
            breadcrumb_parent:
              activeNav.breadcrumb_parent || fallbackNav.breadcrumb_parent || "Our Expertise",
            overview_heading: activeNav.overview_heading ?? "",
            overview_intro: activeNav.overview_intro ?? "",
            overview_continuation: activeNav.overview_continuation ?? "",
            detail_sections: Array.isArray(activeNav.detail_sections)
              ? activeNav.detail_sections
              : fallbackNav.detail_sections || [],
          };

          return (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
              <div className="bg-card border border-border rounded-3xl p-6 sm:p-8 max-w-4xl w-full shadow-2xl space-y-6 my-8 max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between border-b border-border pb-4">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
                      Services Dropdown Page Builder
                    </span>
                    <h3 className="text-lg font-black text-foreground">
                      {activeNav.title} — Page Content &amp; Images
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingServiceNavIdx(null)}
                    className="w-8 h-8 rounded-full bg-accent flex items-center justify-center text-muted-foreground hover:text-foreground"
                  >
                    <X size={16} />
                  </button>
                </div>

                <DetailPageBuilderFields
                  value={currentDetailPage}
                  onChange={(updated) =>
                    handleUpdateServiceNavDetailPage(editingServiceNavIdx, updated)
                  }
                  uploadPrefix={`home/services_nav_${toSolutionSlug(activeNav.slug || activeNav.title)}`}
                  imageFirst
                />

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setEditingServiceNavIdx(null)}
                    className="px-4 py-2 rounded-xl bg-accent text-foreground text-xs font-bold"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={async () => {
                      await handleSave();
                      setEditingServiceNavIdx(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md disabled:opacity-50"
                  >
                    <Save size={14} />
                    <span>{saving ? "Saving..." : "Save Service Page"}</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

      {/* Individual Service Center Card Page Modal Builder */}
      {editingServiceCardIdx !== null &&
        formData.services_items?.[editingServiceCardIdx] && (() => {
          const activeCard = formData.services_items[editingServiceCardIdx];
          const defaults = buildDefaultServiceCenterCardPage(activeCard.title, activeCard.desc);
          const currentDetailPage: Required<ProductDetailPage> = {
            hero_image: activeCard.detail_page?.hero_image || defaults.hero_image,
            breadcrumb_parent:
              activeCard.detail_page?.breadcrumb_parent || defaults.breadcrumb_parent,
            overview_heading:
              activeCard.detail_page?.overview_heading || defaults.overview_heading,
            overview_intro:
              activeCard.detail_page?.overview_intro || defaults.overview_intro,
            overview_continuation:
              activeCard.detail_page?.overview_continuation || defaults.overview_continuation,
            detail_sections: Array.isArray(activeCard.detail_page?.detail_sections)
              ? activeCard.detail_page.detail_sections
              : defaults.detail_sections,
          };

          return (
            <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
              <div className="bg-card border border-border rounded-3xl p-6 sm:p-8 max-w-4xl w-full shadow-2xl space-y-6 my-8 max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between border-b border-border pb-4">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
                      Individual Service Center Card Page
                    </span>
                    <h3 className="text-lg font-black text-foreground">
                      {activeCard.title} — Page Content &amp; Images
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingServiceCardIdx(null)}
                    className="w-8 h-8 rounded-full bg-accent flex items-center justify-center text-muted-foreground hover:text-foreground"
                  >
                    <X size={16} />
                  </button>
                </div>

                <DetailPageBuilderFields
                  value={currentDetailPage}
                  onChange={(updated) =>
                    handleUpdateServiceCardDetailPage(editingServiceCardIdx, updated)
                  }
                  uploadPrefix={`home/service_center_${toSolutionSlug(activeCard.slug || activeCard.title)}`}
                />

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                  <button
                    type="button"
                    onClick={() => setEditingServiceCardIdx(null)}
                    className="px-4 py-2 rounded-xl bg-accent text-foreground text-xs font-bold"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={async () => {
                      await handleSave();
                      setEditingServiceCardIdx(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md disabled:opacity-50"
                  >
                    <Save size={14} />
                    <span>{saving ? "Saving..." : "Save Service Card Page"}</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
    </div>
  );
};

export default HomePageSettings;
