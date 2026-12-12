import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import type { ProductDetailBlock, ProductDetailPage } from "@/api/homeContentService";
import { uploadService } from "@/api/uploadService";
import { useCategories } from "@/hooks/useCategories";
import { MEDIA_ACCEPT, MediaAsset } from "@/components/MediaAsset";

interface DetailPageBuilderFieldsProps {
  value: Required<ProductDetailPage>;
  onChange: (updated: Required<ProductDetailPage>) => void;
  onSectionDeleted?: (updated: Required<ProductDetailPage>) => void | Promise<void>;
  uploadPrefix?: string;
  imageFirst?: boolean;
  /** Called after an image upload has been put into the value, e.g. to save it straight away */
  onImageUploaded?: () => void;
}

export const DetailPageBuilderFields = ({
  value,
  onChange,
  onSectionDeleted,
  uploadPrefix = "solutions/detail",
  imageFirst = false,
  onImageUploaded,
}: DetailPageBuilderFieldsProps) => {
  const [uploadingHero, setUploadingHero] = useState(false);
  const [uploadingSectionIdx, setUploadingSectionIdx] = useState<number | null>(null);
  const { categories } = useCategories();

  const sections = Array.isArray(value.detail_sections) ? value.detail_sections : [];

  const handleHeroUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingHero(true);
      const url = await uploadService.uploadImage(file, `${uploadPrefix}/hero_${Date.now()}`);
      onChange({ ...value, hero_image: url });
      if (onImageUploaded) onImageUploaded();
      else toast.success("Hero banner uploaded");
    } catch {
      toast.error("Failed to upload hero banner");
    } finally {
      setUploadingHero(false);
    }
  };

  const handleAddSection = () => {
    const nextSections: ProductDetailBlock[] = [
      ...sections,
      {
        heading: "New Showcase Product / Series",
        description:
          "Describe the capabilities, hardware specifications, and deployment value of this solution block.",
        image:
          "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=900&q=80",
      },
    ];
    onChange({ ...value, detail_sections: nextSections });
  };

  const handleUpdateSection = (
    idx: number,
    field: keyof ProductDetailBlock,
    fieldValue: string
  ) => {
    const nextSections = [...sections];
    nextSections[idx] = { ...nextSections[idx], [field]: fieldValue };
    onChange({ ...value, detail_sections: nextSections });
  };

  const handleUpdateSectionPatch = (
    idx: number,
    patch: Partial<ProductDetailBlock>
  ) => {
    const nextSections = [...sections];
    nextSections[idx] = { ...nextSections[idx], ...patch };
    onChange({ ...value, detail_sections: nextSections });
  };

  const handleMoveSection = (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= sections.length) return;
    const nextSections = [...sections];
    [nextSections[idx], nextSections[targetIdx]] = [
      nextSections[targetIdx],
      nextSections[idx],
    ];
    onChange({ ...value, detail_sections: nextSections });
  };

  const handleRemoveSection = (idx: number) => {
    const updated: Required<ProductDetailPage> = {
      ...value,
      detail_sections: sections.filter((_, i) => i !== idx),
    };
    onChange(updated);
    if (onSectionDeleted) {
      void onSectionDeleted(updated);
    }
  };

  const handleSectionImageUpload = async (
    idx: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingSectionIdx(idx);
      const url = await uploadService.uploadImage(
        file,
        `${uploadPrefix}/section_${idx}_${Date.now()}`
      );
      handleUpdateSection(idx, "image", url);
      if (onImageUploaded) onImageUploaded();
      else toast.success(`Section #${idx + 1} image uploaded`);
    } catch {
      toast.error("Failed to upload section image");
    } finally {
      setUploadingSectionIdx(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Hero Banner & Breadcrumb */}
      <div className="p-4 rounded-2xl bg-accent/30 border border-border space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            1. Hero Banner & Breadcrumb Ribbon
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Hero Banner Image
            </label>
            <div className="h-28 w-full rounded-xl overflow-hidden border border-border bg-muted">
              <MediaAsset
                src={value.hero_image}
                alt="Hero preview"
                className="w-full h-full object-cover"
                fallbackSrc="https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={value.hero_image}
                onChange={(e) => onChange({ ...value, hero_image: e.target.value })}
                placeholder="https://... or uploaded image / video URL"
                className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-background border border-border text-xs"
              />
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold cursor-pointer shrink-0">
                <Upload size={13} />
                <span>{uploadingHero ? "..." : "Upload"}</span>
                <input
                  type="file"
                  accept={MEDIA_ACCEPT}
                  className="hidden"
                  disabled={uploadingHero}
                  onChange={handleHeroUpload}
                />
              </label>
            </div>
          </div>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Breadcrumb Group Label
              </label>
              <input
                type="text"
                value={value.breadcrumb_parent}
                onChange={(e) =>
                  onChange({ ...value, breadcrumb_parent: e.target.value })
                }
                placeholder="Enterprise, IT Solutions"
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-semibold"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Overview Section Heading
              </label>
              <input
                type="text"
                value={value.overview_heading}
                onChange={(e) =>
                  onChange({ ...value, overview_heading: e.target.value })
                }
                placeholder="Overview"
                className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs font-bold text-emerald-700 dark:text-emerald-400"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Overview Copy */}
      <div className="p-4 rounded-2xl bg-accent/30 border border-border space-y-3">
        <span className="text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block">
          2. Overview Paragraphs
        </span>

        <div className="space-y-1.5">
          <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Overview Introduction (Paragraph 1)
          </label>
          <textarea
            rows={3}
            value={value.overview_intro}
            onChange={(e) => onChange({ ...value, overview_intro: e.target.value })}
            placeholder="First overview paragraph..."
            className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs leading-relaxed"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Overview Continuation (Paragraph 2)
          </label>
          <textarea
            rows={3}
            value={value.overview_continuation}
            onChange={(e) =>
              onChange({ ...value, overview_continuation: e.target.value })
            }
            placeholder="Second overview paragraph..."
            className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs leading-relaxed"
          />
        </div>
      </div>

      {/* Alternating Image/Text Showcase Rows */}
      <div className="p-4 rounded-2xl bg-accent/30 border border-border space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block">
              3. Alternating Product / Series Rows ({sections.length})
            </span>
            <p className="text-[11px] text-muted-foreground">
              Alternates Text-Left / Image-Right and Image-Left / Text-Right down the page.
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddSection}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs"
          >
            <Plus size={14} />
            <span>Add Showcase Row</span>
          </button>
        </div>

        {sections.length === 0 ? (
          <div className="p-6 rounded-xl border border-dashed border-border text-center text-xs text-muted-foreground">
            No alternating rows added yet. Click <strong>Add Showcase Row</strong> above.
          </div>
        ) : (
          <div className="space-y-4">
            {sections.map((sec, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-card border border-border space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black uppercase text-emerald-700 dark:text-emerald-400">
                      Row #{idx + 1}
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-accent text-muted-foreground">
                      {(imageFirst ? idx % 2 === 1 : idx % 2 === 0)
                        ? "Text Left · Image Right"
                        : "Image Left · Text Right"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleMoveSection(idx, -1)}
                      disabled={idx === 0}
                      className="p-1.5 rounded-lg hover:bg-accent disabled:opacity-30 text-muted-foreground"
                      title="Move up"
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveSection(idx, 1)}
                      disabled={idx === sections.length - 1}
                      className="p-1.5 rounded-lg hover:bg-accent disabled:opacity-30 text-muted-foreground"
                      title="Move down"
                    >
                      <ArrowDown size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveSection(idx)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-destructive hover:bg-destructive/10 text-xs font-semibold"
                      title="Delete row"
                    >
                      <Trash2 size={14} />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                  <div className="md:col-span-7 space-y-2.5">
                    <input
                      type="text"
                      value={sec.heading}
                      onChange={(e) =>
                        handleUpdateSection(idx, "heading", e.target.value)
                      }
                      placeholder="Row Heading (e.g. Entry Level Storage Dell ME5 Series)"
                      className="w-full px-3 py-2 rounded-lg bg-background border border-border text-xs font-bold text-emerald-700 dark:text-emerald-400"
                    />
                    <textarea
                      rows={4}
                      value={sec.description}
                      onChange={(e) =>
                        handleUpdateSection(idx, "description", e.target.value)
                      }
                      placeholder="Detailed product/series description..."
                      className="w-full px-3 py-2 rounded-lg bg-background border border-border text-xs leading-relaxed"
                    />
                    <div className="space-y-2 pt-1">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          Linked Product Category ("View Product" Button)
                        </label>
                        <select
                          value={sec.category_slug || ""}
                          onChange={(e) => {
                            const selectedSlug = e.target.value;
                            handleUpdateSectionPatch(idx, {
                              category_slug: selectedSlug,
                              cta_link: selectedSlug ? `/category/${selectedSlug}` : "",
                              cta_text: sec.cta_text || "View Product",
                            });
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-background border border-border text-[11px] font-semibold"
                        >
                          <option value="">-- Auto-match category from row heading --</option>
                          {categories.map((cat) => (
                            <option key={cat.slug} value={cat.slug}>
                              {cat.parent_name ? `${cat.parent_name} → ${cat.name}` : cat.name} (/category/{cat.slug})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={sec.cta_text || ""}
                          onChange={(e) =>
                            handleUpdateSection(idx, "cta_text", e.target.value)
                          }
                          placeholder="Button Text (default: View Product)"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-background border border-border text-[11px]"
                        />
                        <input
                          type="text"
                          value={sec.cta_link || ""}
                          onChange={(e) =>
                            handleUpdateSection(idx, "cta_link", e.target.value)
                          }
                          placeholder="Target URL (auto-filled when category selected)"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-background border border-border text-[11px]"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="md:col-span-5 space-y-2">
                    <div className="h-28 w-full rounded-lg overflow-hidden bg-white border border-border flex items-center justify-center p-2">
                      <MediaAsset
                        src={sec.image}
                        alt={sec.heading}
                        className="max-h-full max-w-full object-contain"
                        fallbackSrc="https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=900&q=80"
                      />
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={sec.image}
                        onChange={(e) =>
                          handleUpdateSection(idx, "image", e.target.value)
                        }
                        placeholder="Image or Video URL"
                        className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-background border border-border text-[11px]"
                      />
                      <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-background hover:bg-accent border border-border text-[11px] font-bold cursor-pointer shrink-0">
                        <Upload size={12} />
                        <span>{uploadingSectionIdx === idx ? "..." : "Upload"}</span>
                        <input
                          type="file"
                          accept={MEDIA_ACCEPT}
                          className="hidden"
                          disabled={uploadingSectionIdx === idx}
                          onChange={(e) => handleSectionImageUpload(idx, e)}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
