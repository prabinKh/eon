import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Building2,
  Eye,
  FileEdit,
  Plus,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import {
  homeContentService,
  type CorporateAboutData,
  type CorporateNavPage,
  type CorporatePostItem,
  type ProductDetailPage,
} from "@/api/homeContentService";
import { uploadService } from "@/api/uploadService";
import { DetailPageBuilderFields } from "./components/DetailPageBuilderFields";
import {
  buildDefaultCorporateNavPage,
  DEFAULT_CORPORATE_HERO_IMAGE,
  DEFAULT_CORPORATE_NAV_PAGES,
} from "@/lib/corporatePageDefaults";
import { toSolutionSlug } from "@/lib/solutionPageDefaults";

export const CorporatePagesManagement = () => {
  const { slug: paramSlug } = useParams<{ slug?: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [pages, setPages] = useState<CorporateNavPage[]>(DEFAULT_CORPORATE_NAV_PAGES);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  useEffect(() => {
    loadPages();
  }, []);

  useEffect(() => {
    if (!paramSlug) {
      setSelectedIdx(null);
      return;
    }
    const norm = toSolutionSlug(paramSlug);
    let idx = pages.findIndex(
      (p) => toSolutionSlug(p.slug || p.title) === norm
    );
    // "About Page" in the sidebar opens about-us: find the About page even if it was renamed
    if (idx < 0 && norm === "about-us") idx = pages.findIndex((p) => p.template === "about");
    if (idx >= 0) {
      setSelectedIdx(idx);
    }
  }, [paramSlug, pages.length]);

  const loadPages = async () => {
    try {
      setLoading(true);
      const data = await homeContentService.getAdmin();
      if (data && Array.isArray(data.corporate_nav_pages)) {
        setPages(data.corporate_nav_pages);
      }
    } catch {
      toast.error("Failed to load corporate pages");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (nextPages: CorporateNavPage[] = pages, successMessage = "Corporate dropdown pages saved!") => {
    try {
      setSaving(true);
      await homeContentService.update({ corporate_nav_pages: nextPages });
      await queryClient.invalidateQueries({ queryKey: ["home-content"] });
      window.dispatchEvent(new CustomEvent("home-content-updated"));
      toast.success(successMessage);
    } catch {
      toast.error("Failed to save corporate pages");
    } finally {
      setSaving(false);
    }
  };

  // An uploaded image is saved straight away (with the other edits on screen), so it shows on the
  // website without having to remember "Save Changes". Runs after the image URL is in `pages`.
  const [saveAfterUpload, setSaveAfterUpload] = useState(0);
  useEffect(() => {
    if (saveAfterUpload) void handleSave(pages, "Image uploaded and saved – it is live on the website");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saveAfterUpload]);

  const handleAddPage = (template: "about" | "cards_grid" | "detail" = "detail") => {
    const newPage = buildDefaultCorporateNavPage(
      `New Corporate Page ${pages.length + 1}`,
      template
    );
    const updated = [...pages, newPage];
    setPages(updated);
    setSelectedIdx(updated.length - 1);
    navigate(`/admin/corporate/${newPage.slug}`);
  };

  const handleDeletePage = async (idx: number) => {
    const target = pages[idx];
    if (!target) return;
    if (!confirm(`Delete corporate page "${target.title}" from navigation and site?`)) {
      return;
    }
    const updated = pages.filter((_, i) => i !== idx);
    setPages(updated);
    if (selectedIdx === idx) {
      setSelectedIdx(null);
      navigate("/admin/corporate");
    }
    await handleSave(updated);
  };

  const handleMovePage = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= pages.length) return;
    const updated = [...pages];
    [updated[idx], updated[target]] = [updated[target], updated[idx]];
    setPages(updated);
  };

  const updatePageAt = (idx: number, patch: Partial<CorporateNavPage>) => {
    setPages((prev) => {
      const updated = [...prev];
      if (!updated[idx]) return prev;
      const current = updated[idx];
      const next: CorporateNavPage = { ...current, ...patch };
      // The About page's address stays fixed (/about); its title can change freely
      if (patch.title !== undefined && patch.slug === undefined && current.template !== "about") {
        const oldAuto = toSolutionSlug(current.title || "");
        if (!current.slug || current.slug === oldAuto) {
          next.slug = toSolutionSlug(patch.title);
        }
      }
      updated[idx] = next;
      return updated;
    });
  };

  const handleUploadImage = async (
    key: string,
    file: File,
    onDone: (url: string) => void
  ) => {
    try {
      setUploadingKey(key);
      const url = await uploadService.uploadImage(file, `corporate/${key}_${Date.now()}`);
      onDone(url);
      setSaveAfterUpload((n) => n + 1);
    } catch {
      toast.error("Failed to upload image");
    } finally {
      setUploadingKey(null);
    }
  };

  if (loading) {
    return (
      <div className="p-8 space-y-6 animate-pulse">
        <div className="h-9 w-64 bg-accent rounded-xl" />
        <div className="h-72 w-full bg-accent rounded-2xl" />
      </div>
    );
  }

  const activePage = selectedIdx !== null ? pages[selectedIdx] : null;

  // EDITOR VIEW FOR SELECTED CORPORATE PAGE
  if (activePage && selectedIdx !== null) {
    const about: CorporateAboutData = activePage.about_data || {};
    const posts: CorporatePostItem[] = Array.isArray(activePage.posts)
      ? activePage.posts
      : [];

    const updateAbout = (patch: Partial<CorporateAboutData>) => {
      updatePageAt(selectedIdx, { about_data: { ...about, ...patch } });
    };

    const currentDetailValue: Required<ProductDetailPage> = {
      hero_image: activePage.hero_image || DEFAULT_CORPORATE_HERO_IMAGE,
      breadcrumb_parent: activePage.breadcrumb_parent || "Corporate",
      overview_heading: activePage.overview_heading || "",
      overview_intro: activePage.overview_intro || "",
      overview_continuation: activePage.overview_continuation || "",
      detail_sections: Array.isArray(activePage.detail_sections)
        ? activePage.detail_sections
        : [],
    };

    return (
      <div className="p-4 sm:p-8 max-w-6xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSelectedIdx(null);
                navigate("/admin/corporate");
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-accent hover:bg-accent/80 text-xs font-bold"
            >
              <ArrowLeft size={14} />
              <span>All Corporate Pages</span>
            </button>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-foreground">
                {activePage.title}
              </h1>
              <p className="text-xs text-muted-foreground font-mono">
                /corporate/{activePage.slug}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <a
              href={`/corporate/${activePage.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-accent hover:bg-accent/80 text-xs font-bold"
            >
              <Eye size={14} />
              <span>Preview Live</span>
            </a>
            <button
              type="button"
              onClick={() => handleDeletePage(selectedIdx)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-destructive/10 hover:bg-destructive/20 text-destructive text-xs font-bold"
            >
              <Trash2 size={14} />
              <span>Delete Page</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave()}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md disabled:opacity-50"
            >
              <Save size={14} />
              <span>{saving ? "Saving..." : "Save Changes"}</span>
            </button>
          </div>
        </div>

        {/* Core Metadata */}
        <div className="bg-card rounded-2xl border border-border p-5 space-y-4">
          <h2 className="text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            Navigation & Page Layout Settings
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase text-muted-foreground">
                Navbar Dropdown Title
              </label>
              <input
                type="text"
                value={activePage.title}
                onChange={(e) => updatePageAt(selectedIdx, { title: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase text-muted-foreground">
                URL Slug (/corporate/...)
              </label>
              <input
                type="text"
                value={activePage.slug}
                onChange={(e) =>
                  updatePageAt(selectedIdx, { slug: toSolutionSlug(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-mono"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase text-muted-foreground">
                Page Template
              </label>
              <select
                value={activePage.template}
                onChange={(e) =>
                  updatePageAt(selectedIdx, {
                    template: e.target.value as CorporateNavPage["template"],
                  })
                }
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
              >
                <option value="about">About Us (Intro + Vision/Values + Timeline)</option>
                <option value="cards_grid">Cards Grid (News & Events / Blogs)</option>
                <option value="detail">Detail / Relations (Rows + Verticals + Brands)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold uppercase text-muted-foreground">
                Breadcrumb Parent (Optional)
              </label>
              <input
                type="text"
                value={activePage.breadcrumb_parent || ""}
                onChange={(e) =>
                  updatePageAt(selectedIdx, { breadcrumb_parent: e.target.value })
                }
                placeholder="e.g. Corporate (leave blank for 2-step)"
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs"
              />
            </div>
          </div>
        </div>

        {/* TEMPLATE 1 EDITOR: ABOUT US */}
        {activePage.template === "about" && (
          <div className="space-y-6">
            {/* Hero Banner */}
            <div className="bg-card rounded-2xl border border-border p-5 space-y-3">
              <h3 className="text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                1. Hero Banner Image
              </h3>
              <div className="flex flex-wrap gap-3 items-center">
                <input
                  type="text"
                  value={activePage.hero_image || ""}
                  onChange={(e) =>
                    updatePageAt(selectedIdx, { hero_image: e.target.value })
                  }
                  placeholder="Hero banner image URL"
                  className="flex-1 min-w-[240px] px-3 py-2 rounded-xl bg-background border border-border text-xs"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-accent hover:bg-accent/80 text-xs font-bold cursor-pointer">
                  <Upload size={13} />
                  <span>{uploadingKey === "about_hero" ? "Uploading..." : "Upload Banner"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        handleUploadImage("about_hero", f, (url) =>
                          updatePageAt(selectedIdx, { hero_image: url })
                        );
                      }
                    }}
                  />
                </label>
              </div>
            </div>

            {/* Split Intro */}
            <div className="bg-card rounded-2xl border border-border p-5 space-y-4">
              <h3 className="text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                2. Green & White Intro Band
              </h3>
              {/* Same 12-column split as the live About page: photos on the left, text on the right */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
                <div className="lg:col-span-5 space-y-4">
                  <IntroImageField
                    label="Front photo (top right)"
                    value={about.intro_image || ""}
                    uploading={uploadingKey === "about_intro_front"}
                    onChange={(url) => updateAbout({ intro_image: url })}
                    onUpload={(f) =>
                      handleUploadImage("about_intro_front", f, (url) => updateAbout({ intro_image: url }))
                    }
                  />
                  <IntroImageField
                    label="Back photo (bottom left)"
                    value={about.intro_secondary_image || ""}
                    uploading={uploadingKey === "about_intro_back"}
                    onChange={(url) => updateAbout({ intro_secondary_image: url })}
                    onUpload={(f) =>
                      handleUploadImage("about_intro_back", f, (url) => updateAbout({ intro_secondary_image: url }))
                    }
                  />
                  {/* Live preview of the overlapping pair, as laid out on the About page */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold uppercase text-muted-foreground">Preview</p>
                    <div className="relative w-full max-w-[360px] h-[230px] mx-auto">
                      <div className="absolute top-5 left-4 w-12 h-12 rounded-tl-2xl bg-[#FF6B00]" />
                      <div className="absolute bottom-4 right-4 w-12 h-12 rounded-br-2xl bg-[#FF6B00]" />
                      <div className="absolute bottom-0 left-0 w-[62%] h-[68%] rounded-2xl border-4 border-white shadow-lg overflow-hidden z-10 bg-slate-100 flex items-end justify-start">
                        {about.intro_secondary_image ? (
                          <img src={about.intro_secondary_image} alt="Back photo preview" className="w-full h-full object-cover" />
                        ) : (
                          // bottom-left corner: the part the front photo never covers
                          <span className="text-[10px] text-slate-400 p-2 leading-tight">Back photo:<br />homepage image</span>
                        )}
                      </div>
                      <div className="absolute top-0 right-0 w-[64%] h-[70%] rounded-2xl border-4 border-white shadow-xl overflow-hidden z-20 bg-slate-100 flex items-center justify-center">
                        {about.intro_image ? (
                          <img src={about.intro_image} alt="Front photo preview" className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-[10px] text-slate-400 px-2 text-center">Front photo:<br />homepage image</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-7 space-y-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase text-muted-foreground">Hero Title</label>
                    <input
                      type="text"
                      value={about.intro_title || ""}
                      onChange={(e) => updateAbout({ intro_title: e.target.value })}
                      placeholder="Left Title (e.g. About Us)"
                      className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase text-muted-foreground">Hero Tagline</label>
                    <input
                      type="text"
                      value={about.intro_tagline || ""}
                      onChange={(e) => updateAbout({ intro_tagline: e.target.value })}
                      placeholder="Left Tagline"
                      className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold uppercase text-muted-foreground">Intro Heading (next to the photos)</label>
                    <input
                      type="text"
                      value={about.intro_subtitle || ""}
                      onChange={(e) => updateAbout({ intro_subtitle: e.target.value })}
                      placeholder="Right Panel Heading"
                      className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold uppercase text-muted-foreground">
                      Intro Paragraphs (blank line between paragraphs)
                    </label>
                    <textarea
                      rows={8}
                      value={(about.intro_paragraphs || []).join("\n\n")}
                      onChange={(e) =>
                        updateAbout({
                          intro_paragraphs: e.target.value
                            .split(/\n\s*\n/)
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs leading-relaxed"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Vision, Mission & Core Values */}
            <div className="bg-card rounded-2xl border border-border p-5 space-y-4">
              <h3 className="text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                3. Vision, Mission & 2x2 Core Values
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <textarea
                  rows={3}
                  value={about.vision_text || ""}
                  onChange={(e) => updateAbout({ vision_text: e.target.value })}
                  placeholder="Our Vision statement..."
                  className="px-3 py-2 rounded-xl bg-background border border-border text-xs"
                />
                <textarea
                  rows={3}
                  value={about.mission_text || ""}
                  onChange={(e) => updateAbout({ mission_text: e.target.value })}
                  placeholder="Our Mission statement..."
                  className="px-3 py-2 rounded-xl bg-background border border-border text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {(about.core_values || []).map((cv, cIdx) => (
                  <div
                    key={cIdx}
                    className="p-3 rounded-xl bg-accent/30 border border-border space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={cv.title}
                        onChange={(e) => {
                          const next = [...(about.core_values || [])];
                          next[cIdx] = { ...next[cIdx], title: e.target.value };
                          updateAbout({ core_values: next });
                        }}
                        placeholder="Core value title"
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs font-bold"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateAbout({
                            core_values: (about.core_values || []).filter(
                              (_, i) => i !== cIdx
                            ),
                          })
                        }
                        className="p-1.5 text-destructive hover:bg-destructive/10 rounded-lg"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={cv.desc}
                      onChange={(e) => {
                        const next = [...(about.core_values || [])];
                        next[cIdx] = { ...next[cIdx], desc: e.target.value };
                        updateAbout({ core_values: next });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs"
                    />
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  updateAbout({
                    core_values: [
                      ...(about.core_values || []),
                      { title: "New Value", desc: "Core value description." },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-accent hover:bg-accent/80 text-xs font-bold"
              >
                <Plus size={13} />
                <span>Add Core Value</span>
              </button>
            </div>

            {/* History & Story Timeline */}
            <div className="bg-card rounded-2xl border border-border p-5 space-y-4">
              <h3 className="text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                4. History & Journey Timeline
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <textarea
                  rows={4}
                  value={(about.history_paragraphs || []).join("\n\n")}
                  onChange={(e) =>
                    updateAbout({
                      history_paragraphs: e.target.value
                        .split(/\n\s*\n/)
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  placeholder="History paragraphs..."
                  className="px-3 py-2 rounded-xl bg-background border border-border text-xs"
                />
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={about.history_image || ""}
                      onChange={(e) => updateAbout({ history_image: e.target.value })}
                      placeholder="History photo URL"
                      className="flex-1 px-3 py-2 rounded-xl bg-background border border-border text-xs"
                    />
                    <label className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-accent text-xs font-bold cursor-pointer">
                      <Upload size={13} />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            handleUploadImage("history_img", f, (url) =>
                              updateAbout({ history_image: url })
                            );
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-border">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">
                    Timeline Milestones ({(about.timeline_items || []).length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateAbout({
                        timeline_items: [
                          ...(about.timeline_items || []),
                          { year: "2026", text: "New milestone." },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                  >
                    <Plus size={13} />
                    <span>Add Milestone</span>
                  </button>
                </div>
                {(about.timeline_items || []).map((tl, tIdx) => (
                  <div key={tIdx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={tl.year}
                      onChange={(e) => {
                        const next = [...(about.timeline_items || [])];
                        next[tIdx] = { ...next[tIdx], year: e.target.value };
                        updateAbout({ timeline_items: next });
                      }}
                      className="w-24 px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs font-bold"
                    />
                    <input
                      type="text"
                      value={tl.text}
                      onChange={(e) => {
                        const next = [...(about.timeline_items || [])];
                        next[tIdx] = { ...next[tIdx], text: e.target.value };
                        updateAbout({ timeline_items: next });
                      }}
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-background border border-border text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateAbout({
                          timeline_items: (about.timeline_items || []).filter(
                            (_, i) => i !== tIdx
                          ),
                        })
                      }
                      className="p-1.5 text-destructive hover:bg-destructive/10 rounded-lg"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* 5. Who We Are Bottom Section */}
            <div className="bg-card rounded-2xl border border-border p-5 space-y-4">
              <h3 className="text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                5. Bottom "Who We Are" Section & Team Photo
              </h3>
              <input
                type="text"
                value={about.who_we_are_heading || ""}
                onChange={(e) => updateAbout({ who_we_are_heading: e.target.value })}
                placeholder="Heading (e.g. Who We Are)"
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
              />
              <textarea
                rows={4}
                value={(about.who_we_are_paragraphs || []).join("\n\n")}
                onChange={(e) =>
                  updateAbout({
                    who_we_are_paragraphs: e.target.value
                      .split(/\n\s*\n/)
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="Who We Are paragraphs (blank line separated)..."
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs leading-relaxed"
              />
              <div className="flex flex-wrap gap-2 items-center">
                <input
                  type="text"
                  value={about.who_we_are_image || ""}
                  onChange={(e) => updateAbout({ who_we_are_image: e.target.value })}
                  placeholder="Team photo URL (e.g. /eon-team-who-we-are.jpg)"
                  className="flex-1 min-w-[240px] px-3 py-2 rounded-xl bg-background border border-border text-xs"
                />
                <label className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-accent text-xs font-bold cursor-pointer">
                  <Upload size={13} />
                  <span>{uploadingKey === "who_img" ? "Uploading..." : "Upload Photo"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        handleUploadImage("who_img", f, (url) =>
                          updateAbout({ who_we_are_image: url })
                        );
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          </div>
        )}

        {/* TEMPLATE 2 EDITOR: CARDS GRID (NEWS & EVENTS / BLOGS) */}
        {activePage.template === "cards_grid" && (
          <div className="space-y-6">
            <div className="bg-card rounded-2xl border border-border p-5 space-y-4">
              <h3 className="text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Header & Hero Banner
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  value={activePage.grid_kicker || ""}
                  onChange={(e) =>
                    updatePageAt(selectedIdx, { grid_kicker: e.target.value })
                  }
                  placeholder="Top Kicker (e.g. NEWS AND EVENTS)"
                  className="px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                />
                <input
                  type="text"
                  value={activePage.grid_heading || ""}
                  onChange={(e) =>
                    updatePageAt(selectedIdx, { grid_heading: e.target.value })
                  }
                  placeholder="Section Heading"
                  className="px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                />
              </div>
              <div className="flex flex-wrap gap-3 items-center">
                <input
                  type="text"
                  value={activePage.hero_image || ""}
                  onChange={(e) =>
                    updatePageAt(selectedIdx, { hero_image: e.target.value })
                  }
                  placeholder="Optional Hero Banner Image URL (leave empty to hide banner)"
                  className="flex-1 min-w-[240px] px-3 py-2 rounded-xl bg-background border border-border text-xs"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-accent hover:bg-accent/80 text-xs font-bold cursor-pointer">
                  <Upload size={13} />
                  <span>Upload Hero</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        handleUploadImage("grid_hero", f, (url) =>
                          updatePageAt(selectedIdx, { hero_image: url })
                        );
                      }
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="bg-card rounded-2xl border border-border p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Articles / Post Cards ({posts.length})
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    updatePageAt(selectedIdx, {
                      posts: [
                        {
                          id: `post-${Date.now()}`,
                          title: "New Article Headline",
                          excerpt: "Short summary shown on the card.",
                          content: "Full story details...",
                          image:
                            "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80",
                          author: "EON Admin",
                          date: new Date().toLocaleDateString("en-US"),
                        },
                        ...posts,
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                >
                  <Plus size={14} />
                  <span>Add Card</span>
                </button>
              </div>

              <div className="space-y-4">
                {posts.map((post, pIdx) => (
                  <div
                    key={post.id || pIdx}
                    className="p-4 rounded-xl bg-accent/30 border border-border space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black uppercase text-emerald-700 dark:text-emerald-400">
                        Card #{pIdx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updatePageAt(selectedIdx, {
                            posts: posts.filter((_, i) => i !== pIdx),
                          })
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-destructive hover:bg-destructive/10 text-xs font-bold"
                      >
                        <Trash2 size={13} />
                        <span>Delete Card</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                      <div className="md:col-span-8 space-y-2.5">
                        <input
                          type="text"
                          value={post.title}
                          onChange={(e) => {
                            const next = [...posts];
                            next[pIdx] = { ...next[pIdx], title: e.target.value };
                            updatePageAt(selectedIdx, { posts: next });
                          }}
                          placeholder="Article Title"
                          className="w-full px-3 py-2 rounded-lg bg-background border border-border text-xs font-bold"
                        />
                        <textarea
  rows={3}
                          value={post.excerpt || ""}
                          onChange={(e) => {
                            const next = [...posts];
                            next[pIdx] = { ...next[pIdx], excerpt: e.target.value };
                            updatePageAt(selectedIdx, { posts: next });
                          }}
                          placeholder="Short Excerpt (optional — shown on Blogs cards)"
                          className="resize-y leading-relaxed w-full px-3 py-1.5 rounded-lg bg-background border border-border text-xs"
                        />
                        <textarea
                          rows={3}
                          value={post.content || ""}
                          onChange={(e) => {
                            const next = [...posts];
                            next[pIdx] = { ...next[pIdx], content: e.target.value };
                            updatePageAt(selectedIdx, { posts: next });
                          }}
                          placeholder="Full Article Content (shown when clicking Read More)"
                          className="w-full px-3 py-2 rounded-lg bg-background border border-border text-xs"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={post.author}
                            onChange={(e) => {
                              const next = [...posts];
                              next[pIdx] = { ...next[pIdx], author: e.target.value };
                              updatePageAt(selectedIdx, { posts: next });
                            }}
                            placeholder="Author"
                            className="px-3 py-1.5 rounded-lg bg-background border border-border text-xs"
                          />
                          <input
                            type="text"
                            value={post.date}
                            onChange={(e) => {
                              const next = [...posts];
                              next[pIdx] = { ...next[pIdx], date: e.target.value };
                              updatePageAt(selectedIdx, { posts: next });
                            }}
                            placeholder="Date (e.g. 1/11/2025)"
                            className="px-3 py-1.5 rounded-lg bg-background border border-border text-xs"
                          />
                        </div>
                      </div>

                      <div className="md:col-span-4 space-y-2">
                        <div className="h-28 rounded-lg overflow-hidden bg-white border border-border">
                          <img
                            src={post.image}
                            alt={post.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={post.image}
                            onChange={(e) => {
                              const next = [...posts];
                              next[pIdx] = { ...next[pIdx], image: e.target.value };
                              updatePageAt(selectedIdx, { posts: next });
                            }}
                            placeholder="Cover Image URL"
                            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-background border border-border text-[11px]"
                          />
                          <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-background hover:bg-accent border border-border text-[11px] font-bold cursor-pointer">
                            <Upload size={12} />
                            <span>Upload</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) {
                                  handleUploadImage(`post_${pIdx}`, f, (url) => {
                                    const next = [...posts];
                                    next[pIdx] = { ...next[pIdx], image: url };
                                    updatePageAt(selectedIdx, { posts: next });
                                  });
                                }
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TEMPLATE 3 EDITOR: DETAIL / RELATIONS PAGE */}
        {activePage.template === "detail" && (
          <div className="space-y-6">
            <DetailPageBuilderFields
              value={currentDetailValue}
              onChange={(updated) => updatePageAt(selectedIdx, updated)}
              uploadPrefix={`corporate/${toSolutionSlug(activePage.slug)}`}
              onImageUploaded={() => setSaveAfterUpload((n) => n + 1)}
            />

            {/* Optional Green Highlight Band (e.g. Verticals) */}
            <div className="bg-card rounded-2xl border border-border p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Optional Green Highlight Band (e.g. Verticals)
                </h3>
                {activePage.highlight_band ? (
                  <button
                    type="button"
                    onClick={() => updatePageAt(selectedIdx, { highlight_band: undefined })}
                    className="text-xs font-bold text-destructive hover:underline"
                  >
                    Remove Highlight Band
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      updatePageAt(selectedIdx, {
                        highlight_band: {
                          heading: "Verticals",
                          description: "Describe key industry sectors or verticals served.",
                          image:
                            "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=80",
                        },
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                  >
                    <Plus size={13} />
                    <span>Add Green Band</span>
                  </button>
                )}
              </div>

              {activePage.highlight_band && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={activePage.highlight_band.heading}
                      onChange={(e) =>
                        updatePageAt(selectedIdx, {
                          highlight_band: {
                            ...activePage.highlight_band!,
                            heading: e.target.value,
                          },
                        })
                      }
                      placeholder="Band Heading (e.g. Verticals)"
                      className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={activePage.highlight_band.image}
                        onChange={(e) =>
                          updatePageAt(selectedIdx, {
                            highlight_band: {
                              ...activePage.highlight_band!,
                              image: e.target.value,
                            },
                          })
                        }
                        placeholder="Graphic / Image URL"
                        className="flex-1 px-3 py-2 rounded-xl bg-background border border-border text-xs"
                      />
                      <label className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-accent text-xs font-bold cursor-pointer">
                        <Upload size={12} />
                        <span>Upload</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) {
                              handleUploadImage("highlight", f, (url) =>
                                updatePageAt(selectedIdx, {
                                  highlight_band: {
                                    ...activePage.highlight_band!,
                                    image: url,
                                  },
                                })
                              );
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>
                  <textarea
                    rows={4}
                    value={activePage.highlight_band.description}
                    onChange={(e) =>
                      updatePageAt(selectedIdx, {
                        highlight_band: {
                          ...activePage.highlight_band!,
                          description: e.target.value,
                        },
                      })
                    }
                    placeholder="Green band prose content..."
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs"
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // OVERVIEW LIST OF ALL CORPORATE DROPDOWN ITEMS
  return (
    <div className="p-4 sm:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-emerald-600 font-bold text-xs uppercase tracking-widest">
            <Building2 size={14} />
            <span>Navbar "Corporate ▾" Manager</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
            Corporate Dropdown Pages ({pages.length})
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Manage every item in the top navigation Corporate dropdown — edit layouts, add News/Blogs cards, or delete items.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleAddPage("detail")}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-accent hover:bg-accent/80 text-xs font-bold border border-border"
          >
            <Plus size={14} />
            <span>Add Detail Page</span>
          </button>
          <button
            type="button"
            onClick={() => handleAddPage("cards_grid")}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-accent hover:bg-accent/80 text-xs font-bold border border-border"
          >
            <Plus size={14} />
            <span>Add News/Blog Grid</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md disabled:opacity-50"
          >
            <Save size={14} />
            <span>{saving ? "Saving..." : "Save Order & Changes"}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {pages.map((page, idx) => (
          <div
            key={page.id || idx}
            className="p-5 rounded-2xl bg-card border border-border hover:border-emerald-500/40 shadow-xs space-y-4 transition-all"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                    {page.template === "about"
                      ? "About Layout"
                      : page.template === "cards_grid"
                      ? `Cards Grid (${(page.posts || []).length})`
                      : `Detail (${(page.detail_sections || []).length} rows)`}
                  </span>
                </div>
                <h3 className="text-base font-bold text-foreground">{page.title}</h3>
                <p className="text-xs font-mono text-muted-foreground">
                  /corporate/{page.slug}
                </p>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleMovePage(idx, -1)}
                  disabled={idx === 0}
                  className="p-1.5 rounded-lg hover:bg-accent disabled:opacity-30"
                  title="Move up"
                >
                  <ArrowUp size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => handleMovePage(idx, 1)}
                  disabled={idx === pages.length - 1}
                  className="p-1.5 rounded-lg hover:bg-accent disabled:opacity-30"
                  title="Move down"
                >
                  <ArrowDown size={14} />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border">
              <div className="flex items-center gap-2">
                <a
                  href={`/corporate/${page.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-accent hover:bg-accent/80 text-xs font-bold"
                >
                  <Eye size={13} />
                  <span>View</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleDeletePage(idx)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-destructive hover:bg-destructive/10 text-xs font-bold"
                >
                  <Trash2 size={13} />
                  <span>Delete</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => navigate(`/admin/corporate/${page.slug}`)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs"
              >
                <FileEdit size={13} />
                <span>Edit Content</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/** Only uploaded files (/media/...) or http(s) links are used as images */
const isImageLink = (v: string) => v.startsWith("/") || /^https?:\/\//i.test(v);

/** One intro photo: upload a file or paste a link, with a preview and a remove button */
function IntroImageField({
  label,
  value,
  uploading,
  onChange,
  onUpload,
}: {
  label: string;
  value: string;
  uploading: boolean;
  onChange: (url: string) => void;
  onUpload: (file: File) => void;
}) {
  const valid = !value || isImageLink(value);
  return (
    <div className="space-y-1.5">
      <label className="text-[11px] font-bold uppercase text-muted-foreground">{label}</label>
      <div className="flex gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value.trim())}
          placeholder="Paste image URL (https://...) or upload"
          className={`flex-1 min-w-0 px-3 py-2 rounded-xl bg-background border text-xs ${valid ? "border-border" : "border-destructive"}`}
        />
        <label
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-accent hover:bg-accent/80 text-xs font-bold shrink-0 ${
            uploading ? "opacity-60 cursor-wait" : "cursor-pointer"
          }`}
        >
          <Upload size={13} />
          <span>{uploading ? "Uploading..." : "Upload"}</span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            disabled={uploading}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              if (!f.type.startsWith("image/")) {
                toast.error("Please choose an image file");
                return;
              }
              onUpload(f);
            }}
          />
        </label>
      </div>
      {!valid && <p className="text-[11px] text-destructive">Use an uploaded image or a link starting with http:// or https://</p>}
      {value && valid && (
        <div className="flex items-center gap-3">
          <img src={value} alt={`${label} preview`} className="h-16 w-24 object-cover rounded-lg border border-border bg-muted" />
          <button type="button" onClick={() => onChange("")} className="text-[11px] font-bold text-destructive hover:underline">
            Remove
          </button>
        </div>
      )}
    </div>
  );
}

export default CorporatePagesManagement;
