import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { 
  Layers, 
  Plus, 
  Search, 
  Edit3, 
  Trash2, 
  ExternalLink, 
  Check, 
  X, 
  ShieldCheck, 
  Network, 
  Gamepad2, 
  Monitor, 
  Laptop, 
  Server, 
  Building2,
  RefreshCw,
  Eye,
  EyeOff,
  Save,
  Handshake,
  ChevronDown,
  MessageSquare
} from "lucide-react";
import { toast } from "sonner";
import { solutionService, type CompanySolution } from "@/api/solutionService";
import { DetailPageBuilderFields } from "./components/DetailPageBuilderFields";
import { buildDefaultDetailPage, DEFAULT_CHANNEL_PARTNER_CONFIG } from "@/lib/solutionPageDefaults";
import { homeContentService, type ChannelPartnerPageConfig, type ProductDetailPage } from "@/api/homeContentService";

const AVAILABLE_ICONS = [
  "ShieldCheck",
  "Network",
  "Gamepad2",
  "Monitor",
  "Laptop",
  "Server",
  "Layers",
  "Building2",
];

const PRESET_CATEGORIES = [
  "Surveillance & Security",
  "Network Infrastructure",
  "Gaming & Esports",
  "Smart Commercial",
  "Workstation Productivity",
  "Storage & Cloud Solutions",
];

export default function SolutionsManagement() {
  const queryClient = useQueryClient();
  const [solutions, setSolutions] = useState<CompanySolution[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [partnerSettingsOpen, setPartnerSettingsOpen] = useState(true);
  const [partnerConfig, setPartnerConfig] = useState<Required<ChannelPartnerPageConfig>>(
    DEFAULT_CHANNEL_PARTNER_CONFIG
  );
  const [savingPartnerConfig, setSavingPartnerConfig] = useState(false);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSolution, setEditingSolution] = useState<CompanySolution | null>(null);
  const [saving, setSaving] = useState(false);

  // Form Fields
  const [formData, setFormData] = useState<Partial<CompanySolution>>({
    title: "",
    category: "Surveillance & Security",
    tagline: "",
    summary: "",
    description: "",
    icon: "ShieldCheck",
    image: "",
    features: [],
    architecture_points: [],
    target_industries: [],
    contact_email: "solutions@eontechnology.com",
    contact_phone: "+977 1-4567890",
    order: 0,
    is_active: true,
  });

  // Delete State
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchSolutions = async () => {
    setLoading(true);
    try {
      const [data, homeData] = await Promise.all([
        solutionService.adminGetAll(),
        homeContentService.getAdmin().catch(() => null),
      ]);
      setSolutions(data);
      if (homeData?.channel_partner_page) {
        const raw = homeData.channel_partner_page;
        setPartnerConfig({
          hero_badge: raw.hero_badge || DEFAULT_CHANNEL_PARTNER_CONFIG.hero_badge,
          hero_title: raw.hero_title || DEFAULT_CHANNEL_PARTNER_CONFIG.hero_title,
          hero_description:
            raw.hero_description || DEFAULT_CHANNEL_PARTNER_CONFIG.hero_description,
          hero_cta_text:
            raw.hero_cta_text || DEFAULT_CHANNEL_PARTNER_CONFIG.hero_cta_text,
          solutions_heading:
            raw.solutions_heading || DEFAULT_CHANNEL_PARTNER_CONFIG.solutions_heading,
          solutions_subheading:
            raw.solutions_subheading || DEFAULT_CHANNEL_PARTNER_CONFIG.solutions_subheading,
          benefits:
            Array.isArray(raw.benefits) && raw.benefits.length > 0
              ? raw.benefits
              : DEFAULT_CHANNEL_PARTNER_CONFIG.benefits,
          form_badge: raw.form_badge || DEFAULT_CHANNEL_PARTNER_CONFIG.form_badge,
          form_heading: raw.form_heading || DEFAULT_CHANNEL_PARTNER_CONFIG.form_heading,
          form_description:
            raw.form_description || DEFAULT_CHANNEL_PARTNER_CONFIG.form_description,
        });
      }
    } catch (err) {
      toast.error("Failed to load solutions");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSavePartnerPage = async () => {
    try {
      setSavingPartnerConfig(true);
      await homeContentService.update({ channel_partner_page: partnerConfig });
      await queryClient.invalidateQueries({ queryKey: ["home-content"] });
      toast.success("Channel Partner & /solutions page settings saved!");
    } catch {
      toast.error("Failed to save Channel Partner page settings");
    } finally {
      setSavingPartnerConfig(false);
    }
  };

  useEffect(() => {
    fetchSolutions();
  }, []);

  const openCreateModal = () => {
    setEditingSolution(null);
    const defaultPage = buildDefaultDetailPage("New Company Solution");
    setFormData({
      title: "",
      category: "Enterprise, IT Solutions",
      tagline: "",
      summary: "",
      description: "",
      icon: "ShieldCheck",
      image: "https://images.unsplash.com/photo-1557597774-9d273605dfa9?auto=format&fit=crop&w=1200&q=80",
      hero_image: defaultPage.hero_image,
      breadcrumb_parent: defaultPage.breadcrumb_parent,
      overview_heading: defaultPage.overview_heading,
      overview_intro: defaultPage.overview_intro,
      overview_continuation: defaultPage.overview_continuation,
      detail_sections: defaultPage.detail_sections,
      features: [
        "24/7 High-Reliability Architecture",
        "Direct Eon Technology Warranty & SLA",
        "Tested for High-Density Enterprise Operations"
      ],
      architecture_points: [
        "Core Aggregation Switch",
        "End-Point Hardware Nodes",
        "Central Management Controller"
      ],
      target_industries: [
        "Commercial Facilities",
        "Corporate Offices"
      ],
      contact_email: "solutions@eontechnology.com",
      contact_phone: "+977 1-4567890",
      order: solutions.length + 1,
      is_active: true,
    });
    setModalOpen(true);
  };

  const openEditModal = (sol: CompanySolution) => {
    setEditingSolution(sol);
    const defaults = buildDefaultDetailPage(sol.title, sol.summary || sol.description, sol.image);
    setFormData({
      ...sol,
      hero_image: sol.hero_image || defaults.hero_image,
      breadcrumb_parent: sol.breadcrumb_parent || sol.category || defaults.breadcrumb_parent,
      overview_heading: sol.overview_heading || defaults.overview_heading,
      overview_intro: sol.overview_intro || sol.summary || defaults.overview_intro,
      overview_continuation: sol.overview_continuation || sol.description || defaults.overview_continuation,
      detail_sections: Array.isArray(sol.detail_sections) && sol.detail_sections.length > 0
        ? sol.detail_sections
        : defaults.detail_sections,
      features: sol.features || [],
      architecture_points: sol.architecture_points || [],
      target_industries: sol.target_industries || [],
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title?.trim()) {
      toast.error("Title is required");
      return;
    }

    setSaving(true);
    try {
      if (editingSolution) {
        await solutionService.adminUpdate(editingSolution.id, formData);
        toast.success("Solution updated successfully!");
      } else {
        await solutionService.adminCreate(formData);
        toast.success("Solution created successfully!");
      }
      setModalOpen(false);
      fetchSolutions();
      window.dispatchEvent(new CustomEvent("solutions-updated"));
    } catch (err) {
      toast.error("Failed to save solution");
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (sol: CompanySolution) => {
    try {
      await solutionService.adminUpdate(sol.id, { is_active: !sol.is_active });
      toast.success(`Solution marked as ${!sol.is_active ? "Active" : "Inactive"}`);
      setSolutions(prev => prev.map(s => s.id === sol.id ? { ...s, is_active: !s.is_active } : s));
      window.dispatchEvent(new CustomEvent("solutions-updated"));
    } catch (err) {
      toast.error("Failed to update status");
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    setDeleting(true);
    try {
      await solutionService.adminDelete(id);
      toast.success("Solution deleted successfully!");
      setDeleteConfirmId(null);
      setSolutions(prev => prev.filter(s => s.id !== id));
      window.dispatchEvent(new CustomEvent("solutions-updated"));
    } catch (err) {
      toast.error("Failed to delete solution");
      console.error(err);
    } finally {
      setDeleting(false);
    }
  };

  const filteredSolutions = useMemo(() => {
    return solutions.filter(sol => {
      const matchesSearch = !search.trim() || 
        sol.title.toLowerCase().includes(search.toLowerCase()) ||
        sol.category.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = categoryFilter === "all" || sol.category.toLowerCase() === categoryFilter.toLowerCase();
      return matchesSearch && matchesCategory;
    });
  }, [solutions, search, categoryFilter]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    solutions.forEach(s => s.category && set.add(s.category));
    return ["all", ...Array.from(set)];
  }, [solutions]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card p-6 rounded-2xl border border-border">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-primary/10 text-primary rounded-xl">
              <Layers size={22} />
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-foreground tracking-tight">
              Company Solutions Management
            </h1>
          </div>
          <p className="text-xs text-muted-foreground">
            Create, edit, manage, and delete hardware and architectural solutions presented to clients.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <a
            href="/solutions"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-border bg-accent/50 hover:bg-accent text-foreground text-xs font-bold transition-colors"
          >
            <Eye size={14} />
            <span>Preview /solutions</span>
          </a>
          <Link
            to="/admin/messages"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs font-bold transition-colors"
          >
            <MessageSquare size={14} />
            <span>Partner Applications</span>
          </Link>
          <Link
            to="/admin/home-settings?tab=products"
            className="px-3.5 py-2.5 rounded-xl border border-primary/30 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold transition-colors"
          >
            Enterprise IT Solutions
          </Link>
          <button
            onClick={fetchSolutions}
            className="p-2.5 rounded-xl border border-border bg-accent/40 hover:bg-accent text-foreground transition-colors"
            title="Refresh"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold shadow-md hover:bg-primary/90 transition-all"
          >
            <Plus size={16} />
            <span>Create Company Solution</span>
          </button>
        </div>
      </div>

      {/* Become an EON Channel Partner & /solutions Page Settings */}
      <div className="bg-card rounded-2xl border border-emerald-500/25 overflow-hidden shadow-sm">
        <button
          type="button"
          onClick={() => setPartnerSettingsOpen((v) => !v)}
          className="w-full px-6 py-4 flex items-center justify-between bg-emerald-500/5 hover:bg-emerald-500/10 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-emerald-600 text-white">
              <Handshake size={18} />
            </div>
            <div>
              <h2 className="text-sm font-black text-foreground">
                Become an EON Channel Partner &amp; "/solutions" Page Content
              </h2>
              <p className="text-[11px] text-muted-foreground">
                Edit the hero banner, Channel Partner benefits, Solutions heading, and onboarding form on /solutions.
              </p>
            </div>
          </div>
          <ChevronDown
            size={18}
            className={`text-muted-foreground transition-transform ${
              partnerSettingsOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {partnerSettingsOpen && (
          <div className="p-6 space-y-5 border-t border-border">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase text-muted-foreground">
                  Hero Pre-Title Badge
                </label>
                <input
                  type="text"
                  value={partnerConfig.hero_badge}
                  onChange={(e) =>
                    setPartnerConfig({ ...partnerConfig, hero_badge: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase text-muted-foreground">
                  Main Hero Heading
                </label>
                <input
                  type="text"
                  value={partnerConfig.hero_title}
                  onChange={(e) =>
                    setPartnerConfig({ ...partnerConfig, hero_title: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase text-muted-foreground">
                  Primary Button Text
                </label>
                <input
                  type="text"
                  value={partnerConfig.hero_cta_text}
                  onChange={(e) =>
                    setPartnerConfig({ ...partnerConfig, hero_cta_text: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase text-muted-foreground">
                Hero Description
              </label>
              <textarea
                rows={2}
                value={partnerConfig.hero_description}
                onChange={(e) =>
                  setPartnerConfig({ ...partnerConfig, hero_description: e.target.value })
                }
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase text-muted-foreground">
                  Solutions Grid Heading
                </label>
                <input
                  type="text"
                  value={partnerConfig.solutions_heading}
                  onChange={(e) =>
                    setPartnerConfig({ ...partnerConfig, solutions_heading: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase text-muted-foreground">
                  Partner Form Heading
                </label>
                <input
                  type="text"
                  value={partnerConfig.form_heading}
                  onChange={(e) =>
                    setPartnerConfig({ ...partnerConfig, form_heading: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                />
              </div>
            </div>

            {/* Channel Partner Benefits */}
            <div className="space-y-2.5 pt-2 border-t border-border">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-foreground">
                  Channel Partner Benefit Cards ({partnerConfig.benefits.length})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setPartnerConfig({
                      ...partnerConfig,
                      benefits: [
                        ...partnerConfig.benefits,
                        { title: "New Partner Advantage", desc: "Describe benefit for channel dealers." },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-accent hover:bg-accent/80 text-xs font-bold"
                >
                  <Plus size={12} />
                  <span>Add Benefit</span>
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {partnerConfig.benefits.map((b, bIdx) => (
                  <div
                    key={bIdx}
                    className="p-3 rounded-xl bg-accent/30 border border-border space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={b.title}
                        onChange={(e) => {
                          const next = [...partnerConfig.benefits];
                          next[bIdx] = { ...next[bIdx], title: e.target.value };
                          setPartnerConfig({ ...partnerConfig, benefits: next });
                        }}
                        className="flex-1 px-2.5 py-1 rounded-lg bg-background border border-border text-xs font-bold"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setPartnerConfig({
                            ...partnerConfig,
                            benefits: partnerConfig.benefits.filter((_, i) => i !== bIdx),
                          })
                        }
                        className="p-1 text-destructive hover:bg-destructive/10 rounded-lg"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={b.desc}
                      onChange={(e) => {
                        const next = [...partnerConfig.benefits];
                        next[bIdx] = { ...next[bIdx], desc: e.target.value };
                        setPartnerConfig({ ...partnerConfig, benefits: next });
                      }}
                      className="w-full px-2.5 py-1 rounded-lg bg-background border border-border text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                disabled={savingPartnerConfig}
                onClick={handleSavePartnerPage}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm disabled:opacity-50"
              >
                <Save size={14} />
                <span>
                  {savingPartnerConfig ? "Saving..." : "Save Channel Partner Page"}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search solutions by title, category..."
            className="w-full h-10 pl-10 pr-4 rounded-xl bg-card border border-border text-xs focus:border-primary outline-none"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="h-10 px-3 rounded-xl bg-card border border-border text-xs font-semibold text-foreground focus:border-primary outline-none"
        >
          {categories.map(c => (
            <option key={c} value={c}>
              {c === "all" ? "All Categories" : c}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-card rounded-2xl border border-border overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-12 text-center text-xs text-muted-foreground">
            <RefreshCw size={24} className="mx-auto animate-spin mb-3 text-primary" />
            Loading company solutions...
          </div>
        ) : filteredSolutions.length === 0 ? (
          <div className="p-12 text-center text-xs text-muted-foreground">
            <Layers size={36} className="mx-auto text-muted-foreground/40 mb-3" />
            No solutions found. Click "Add Solution" to create your first solution architecture.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-accent/40 text-muted-foreground font-black uppercase tracking-wider text-[10px] border-b border-border">
                <tr>
                  <th className="py-3.5 px-4">Solution</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4 text-center">Order</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredSolutions.map((sol) => (
                  <tr key={sol.id} className="hover:bg-accent/20 transition-colors">
                    {/* Solution Info */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={sol.image || "https://images.unsplash.com/photo-1557597774-9d273605dfa9?auto=format&fit=crop&w=200&q=80"}
                          alt={sol.title}
                          className="w-12 h-12 rounded-xl object-cover border border-border shrink-0 bg-accent"
                        />
                        <div className="min-w-0 max-w-sm">
                          <p className="font-bold text-foreground text-sm truncate">{sol.title}</p>
                          <p className="text-[11px] text-muted-foreground truncate">{sol.tagline || sol.summary}</p>
                        </div>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
                        {sol.category}
                      </span>
                    </td>

                    {/* Order */}
                    <td className="py-3.5 px-4 text-center font-mono font-bold text-muted-foreground">
                      {sol.order}
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => handleToggleActive(sol)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold transition-all ${
                          sol.is_active
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                            : "bg-muted text-muted-foreground border border-border"
                        }`}
                        title="Click to toggle visibility"
                      >
                        {sol.is_active ? <Eye size={12} /> : <EyeOff size={12} />}
                        <span>{sol.is_active ? "Active" : "Hidden"}</span>
                      </button>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          to={`/solutions/${sol.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="p-2 rounded-lg bg-accent/50 hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                          title="View on site"
                        >
                          <ExternalLink size={14} />
                        </Link>
                        <button
                          onClick={() => openEditModal(sol)}
                          className="p-2 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary transition-colors"
                          title="Edit Solution"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          onClick={() => setDeleteConfirmId(sol.id)}
                          className="p-2 rounded-lg bg-destructive/10 hover:bg-destructive/20 text-destructive transition-colors"
                          title="Delete Solution"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Create / Edit Solution */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150 overflow-y-auto">
          <div className="bg-card border border-border rounded-3xl p-6 sm:p-8 max-w-4xl w-full shadow-2xl space-y-6 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-primary/10 text-primary rounded-xl">
                  <Layers size={18} />
                </div>
                <h3 className="text-lg font-black text-foreground">
                  {editingSolution ? "Edit Company Solution Page" : "Create Company Solution Page"}
                </h3>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-full bg-accent flex items-center justify-center text-muted-foreground hover:text-foreground"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-5">
              {/* Title, Category & Card Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">Solution Title (Breadcrumb & Heading) *</label>
                  <input
                    type="text"
                    required
                    value={formData.title || ""}
                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="e.g. Storage"
                    className="w-full h-10 px-3 rounded-xl bg-accent border border-border text-xs focus:border-primary outline-none font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">Category *</label>
                  <input
                    type="text"
                    required
                    list="category-suggestions"
                    value={formData.category || ""}
                    onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                    placeholder="e.g. Enterprise, IT Solutions"
                    className="w-full h-10 px-3 rounded-xl bg-accent border border-border text-xs focus:border-primary outline-none"
                  />
                  <datalist id="category-suggestions">
                    {PRESET_CATEGORIES.map(c => <option key={c} value={c} />)}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">Card Cover Image URL</label>
                  <input
                    type="text"
                    value={formData.image || ""}
                    onChange={(e) => setFormData(prev => ({ ...prev, image: e.target.value }))}
                    placeholder="https://..."
                    className="w-full h-10 px-3 rounded-xl bg-accent border border-border text-xs focus:border-primary outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">Short Card Summary</label>
                  <textarea
  rows={3}
                    value={formData.summary || ""}
                    onChange={(e) => setFormData(prev => ({ ...prev, summary: e.target.value }))}
                    placeholder="Brief overview displayed on solution cards..."
                    className="resize-y leading-relaxed w-full min-h-[64px] px-3 rounded-xl bg-accent border border-border text-xs focus:border-primary outline-none"
                  />
                </div>
              </div>

              {/* Neoteric-Style Full Detail Page Builder */}
              <DetailPageBuilderFields
                value={{
                  hero_image: formData.hero_image || "",
                  breadcrumb_parent: formData.breadcrumb_parent || formData.category || "Enterprise, IT Solutions",
                  overview_heading: formData.overview_heading || "Overview",
                  overview_intro: formData.overview_intro || "",
                  overview_continuation: formData.overview_continuation || "",
                  detail_sections: Array.isArray(formData.detail_sections) ? formData.detail_sections : [],
                } satisfies Required<ProductDetailPage>}
                onChange={(updated) =>
                  setFormData((prev) => ({
                    ...prev,
                    hero_image: updated.hero_image,
                    breadcrumb_parent: updated.breadcrumb_parent,
                    overview_heading: updated.overview_heading,
                    overview_intro: updated.overview_intro,
                    overview_continuation: updated.overview_continuation,
                    detail_sections: updated.detail_sections,
                  }))
                }
                uploadPrefix="solutions/company"
              />

              {/* Order & Contact & Active */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-border pt-3">
                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">Display Order</label>
                  <input
                    type="number"
                    value={formData.order ?? 0}
                    onChange={(e) => setFormData(prev => ({ ...prev, order: parseInt(e.target.value) || 0 }))}
                    className="w-full h-10 px-3 rounded-xl bg-accent border border-border text-xs focus:border-primary outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">Contact Email</label>
                  <input
                    type="email"
                    value={formData.contact_email || ""}
                    onChange={(e) => setFormData(prev => ({ ...prev, contact_email: e.target.value }))}
                    className="w-full h-10 px-3 rounded-xl bg-accent border border-border text-xs focus:border-primary outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-foreground mb-1">Contact Phone</label>
                  <input
                    type="text"
                    value={formData.contact_phone || ""}
                    onChange={(e) => setFormData(prev => ({ ...prev, contact_phone: e.target.value }))}
                    className="w-full h-10 px-3 rounded-xl bg-accent border border-border text-xs focus:border-primary outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="solution-active-check"
                  checked={formData.is_active ?? true}
                  onChange={(e) => setFormData(prev => ({ ...prev, is_active: e.target.checked }))}
                  className="rounded border-border text-primary focus:ring-primary w-4 h-4"
                />
                <label htmlFor="solution-active-check" className="text-xs font-bold text-foreground cursor-pointer">
                  Active (Published and visible to customers on website)
                </label>
              </div>

              {/* Actions */}
              <div className="pt-4 border-t border-border flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-muted-foreground hover:bg-accent"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold shadow-md hover:bg-primary/90 disabled:opacity-50"
                >
                  {saving ? "Saving..." : editingSolution ? "Save Changes" : "Create Solution"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal: Delete */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-foreground">Confirm Deletion</h3>
            <p className="text-xs text-muted-foreground">
              Are you sure you want to permanently delete this company solution? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-muted-foreground hover:bg-accent"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => handleDelete(deleteConfirmId)}
                className="px-4 py-2 rounded-xl bg-destructive text-destructive-foreground text-xs font-bold hover:bg-destructive/90 disabled:opacity-50"
              >
                {deleting ? "Deleting..." : "Delete Permanently"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
