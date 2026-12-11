import { useState, useEffect, useRef, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { brandService, type Brand } from "@/api/brandService";
import { categoryService } from "@/api/categoryService";
import { uploadService } from "@/api/uploadService";
import { type Category } from "@/lib/types";
import { toast } from "sonner";
import { Plus, Edit2, Trash2, Search, Loader, Tag, CheckSquare, Square, Upload, ChevronLeft, ChevronRight, X } from "lucide-react";
import { isAdminUser } from "@/lib/roles";
import { motion, AnimatePresence } from "motion/react";

interface ApiError {
  response?: {
    data?: {
      detail?: string | object;
      error?: string;
    };
  };
  message?: string;
}

interface BrandCategoryRef {
  slug?: string;
  id?: string | number;
  name?: string;
}

const MAX_BANNER_IMAGES = 10;

const emptyForm = () => ({
  name: "",
  description: "",
  logo: "",
  banner_images: [] as string[],
  hero_title: "",
  hero_subtitle: "",
  is_active: true,
  category_ids: [] as string[],
});

export default function Brands() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isAdmin = isAdminUser(user);
  const containerRef = useRef<HTMLDivElement>(null);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingBrand, setEditingBrand] = useState<Brand | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [formData, setFormData] = useState(emptyForm);
  const [bannerUrlDraft, setBannerUrlDraft] = useState("");

  const fetchCategories = useCallback(async () => {
    try {
      const data = await categoryService.getAll();
      setCategories(data);
    } catch (error) {
      console.error("Failed to load categories:", error);
    }
  }, []);

  const fetchBrands = useCallback(async (search?: string) => {
    setLoading(true);
    try {
      const data = await brandService.getAllAdmin(search);
      setBrands(Array.isArray(data) ? data : []);
    } catch (error) {
      toast.error("Failed to load brands");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBrands();
    fetchCategories();
  }, [fetchBrands, fetchCategories]);

  const notifyBrandsChanged = () => {
    queryClient.invalidateQueries({ queryKey: ["brands"] });
    window.dispatchEvent(new CustomEvent("brands-updated"));
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const url = await uploadService.uploadImage(file, "brands");
      setFormData((prev) => ({ ...prev, logo: url }));
      toast.success("Brand logo uploaded");
    } catch (error) {
      console.error("Logo upload error:", error);
      toast.error("Failed to upload brand logo");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const [uploadingBanner, setUploadingBanner] = useState(false);
  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;
    const images = files.filter((f) => f.type.startsWith("image/"));
    if (images.length < files.length) toast.error("Only image files were added");
    const room = MAX_BANNER_IMAGES - formData.banner_images.length;
    if (room <= 0) {
      toast.error(`A brand can have at most ${MAX_BANNER_IMAGES} banner images`);
      return;
    }
    if (images.length > room) toast.error(`Only the first ${room} image(s) were added (max ${MAX_BANNER_IMAGES})`);
    setUploadingBanner(true);
    try {
      const urls: string[] = [];
      for (const file of images.slice(0, room)) {
        urls.push(await uploadService.uploadImage(file, "brands/banners"));
      }
      setFormData((prev) => ({ ...prev, banner_images: [...prev.banner_images, ...urls] }));
      if (urls.length) toast.success(urls.length === 1 ? "Banner image uploaded" : `${urls.length} banner images uploaded`);
    } catch (error) {
      console.error("Banner upload error:", error);
      toast.error("Failed to upload banner image");
    } finally {
      setUploadingBanner(false);
    }
  };

  const addBannerUrl = () => {
    const url = bannerUrlDraft.trim();
    if (!url) return;
    if (!(url.startsWith("/") || /^https?:\/\//i.test(url))) {
      toast.error("Use an uploaded image or an http(s) link");
      return;
    }
    if (formData.banner_images.length >= MAX_BANNER_IMAGES) {
      toast.error(`A brand can have at most ${MAX_BANNER_IMAGES} banner images`);
      return;
    }
    setFormData((prev) => ({ ...prev, banner_images: [...prev.banner_images, url] }));
    setBannerUrlDraft("");
  };

  const moveBanner = (from: number, to: number) => {
    setFormData((prev) => {
      if (to < 0 || to >= prev.banner_images.length) return prev;
      const next = [...prev.banner_images];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return { ...prev, banner_images: next };
    });
  };

  const removeBanner = (index: number) => {
    setFormData((prev) => ({ ...prev, banner_images: prev.banner_images.filter((_, i) => i !== index) }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error("Brand name is required");
      return;
    }

    // banner_image mirrors the first slide for anything still reading the single field
    const payload = { ...formData, banner_image: formData.banner_images[0] || "" };
    try {
      if (editingBrand) {
        await brandService.updateBrand(editingBrand.slug, payload);
        toast.success("Brand updated successfully");
      } else {
        await brandService.createBrand(payload);
        toast.success("Brand created successfully");
      }
      setFormData(emptyForm());
      setBannerUrlDraft("");
      setEditingBrand(null);
      setShowForm(false);
      await fetchBrands(searchTerm || undefined);
      notifyBrandsChanged();
    } catch (error: unknown) {
      console.error("Save error:", error);
      const err = error as ApiError;
      const detail = err.response?.data?.detail;
      const message = typeof detail === "string"
        ? detail
        : typeof detail === "object"
        ? JSON.stringify(detail)
        : err.response?.data?.error || err.message || "Failed to save brand";
      toast.error(message);
    }
  };

  const handleEdit = (brand: Brand) => {
    setEditingBrand(brand);
    const catList = (brand.categories as BrandCategoryRef[] | undefined) || [];
    const catIds = catList
      .map((c) => String(c.slug || c.id || ""))
      .filter(Boolean);
    setFormData({
      name: brand.name,
      description: brand.description || "",
      logo: brand.logo || "",
      banner_images: brand.banner_images?.length ? [...brand.banner_images] : brand.banner_image ? [brand.banner_image] : [],
      hero_title: brand.hero_title || "",
      hero_subtitle: brand.hero_subtitle || "",
      is_active: brand.is_active !== false,
      category_ids: catIds,
    });
    setBannerUrlDraft("");
    setShowForm(true);
  };

  const handleDelete = async (slug: string) => {
    if (!confirm("Are you sure you want to delete this brand?")) return;

    try {
      await brandService.deleteBrand(slug);
      toast.success("Brand deleted successfully");
      await fetchBrands(searchTerm || undefined);
      notifyBrandsChanged();
    } catch (error) {
      const err = error as Error;
      toast.error(err.message || "Failed to delete brand");
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingBrand(null);
    setFormData(emptyForm());
    setBannerUrlDraft("");
  };

  const toggleCategory = (slug: string) => {
    setFormData((prev) => ({
      ...prev,
      category_ids: prev.category_ids.includes(slug)
        ? prev.category_ids.filter((id) => id !== slug)
        : [...prev.category_ids, slug],
    }));
  };

  const filteredBrands = brands.filter((brand) =>
    brand.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-red-600">Access Denied</h2>
          <p className="text-gray-600">You need admin privileges to access this page</p>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-6 gap-4 flex-wrap">
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-2">Brand Management</h1>
              <p className="text-slate-600">Add, edit, and delete brands shown on the home page and navigation bar</p>
            </div>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                if (showForm) {
                  handleCancel();
                } else {
                  setEditingBrand(null);
                  setFormData(emptyForm());
                  setBannerUrlDraft("");
                  setShowForm(true);
                }
              }}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl flex items-center gap-2 transition font-bold text-sm shadow-sm"
            >
              <Plus size={18} />
              Add Brand
            </motion.button>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
            <input
              type="text"
              placeholder="Search brands..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Form */}
        <AnimatePresence>
          {showForm && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-white rounded-2xl shadow-lg p-6 mb-8 border-l-4 border-blue-600"
            >
              <h2 className="text-2xl font-bold mb-6">
                {editingBrand ? "Edit Brand" : "Create New Brand"}
              </h2>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Brand Name *
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., Dahua, Acer, Lenovo"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Brand Logo (URL or Upload)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={formData.logo}
                        onChange={(e) =>
                          setFormData({ ...formData, logo: e.target.value })
                        }
                        className="flex-1 px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                        placeholder="/brands/acer.svg or https://example.com/logo.png"
                      />
                      <label className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer shrink-0">
                        <Upload size={14} />
                        <span>{uploading ? "Uploading..." : "Upload"}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          disabled={uploading}
                          onChange={handleLogoUpload}
                        />
                      </label>
                    </div>
                  </div>
                </div>

                {formData.logo && (
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 w-fit">
                    <img
                      src={formData.logo}
                      alt="Logo preview"
                      className="w-16 h-12 object-contain rounded bg-white border border-slate-200 p-1"
                    />
                    <span className="text-xs text-slate-600 font-mono">{formData.logo}</span>
                  </div>
                )}

                <div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Hero Title</label>
                      <input
                        type="text"
                        maxLength={120}
                        value={formData.hero_title}
                        onChange={(e) => setFormData({ ...formData, hero_title: e.target.value })}
                        className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                        placeholder="e.g., Products"
                      />
                      <p className="mt-1 text-xs text-slate-500">Big heading over the hero images. Leave empty to show no heading.</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Hero Tagline</label>
                      <input
                        type="text"
                        maxLength={255}
                        value={formData.hero_subtitle}
                        onChange={(e) => setFormData({ ...formData, hero_subtitle: e.target.value })}
                        className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                        placeholder="e.g., Innovative Technology | Reliable Quality | End-to-End Service"
                      />
                      <p className="mt-1 text-xs text-slate-500">Short line under the heading. Leave empty to show no tagline.</p>
                    </div>
                  </div>

                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Brand Page Hero Images{" "}
                    <span className="text-slate-400 font-normal">
                      ({formData.banner_images.length}/{MAX_BANNER_IMAGES})
                    </span>
                  </label>
                  <p className="text-xs text-slate-500 mb-2">
                    Full-width slideshow at the top of this brand's page (a third as tall as it is wide). Use wide 3:1 photos, about 1920 × 640 px, with the subject on the right since the title sits on the left. The first image shows first; use the arrows to change the order.
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={bannerUrlDraft}
                      onChange={(e) => setBannerUrlDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addBannerUrl();
                        }
                      }}
                      className="flex-1 px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      placeholder="Paste an image link (https://...) and press Add"
                    />
                    <button
                      type="button"
                      onClick={addBannerUrl}
                      disabled={!bannerUrlDraft.trim()}
                      className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-bold text-slate-700 shrink-0 disabled:opacity-50"
                    >
                      Add
                    </button>
                    <label className={`px-4 py-2 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-xs font-bold text-blue-700 flex items-center gap-1.5 shrink-0 ${uploadingBanner ? "opacity-60 cursor-wait" : "cursor-pointer"}`}>
                      <Upload size={14} />
                      <span>{uploadingBanner ? "Uploading..." : "Upload images"}</span>
                      <input type="file" accept="image/*" multiple className="hidden" disabled={uploadingBanner} onChange={handleBannerUpload} />
                    </label>
                  </div>
                  {formData.banner_images.length > 0 ? (
                    <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                      {formData.banner_images.map((url, i) => (
                        <div key={`${url}-${i}`} className="group relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                          <img src={url} alt={`Hero image ${i + 1}`} className="h-28 w-full object-cover" />
                          <span className="absolute top-1.5 left-1.5 rounded-md bg-black/60 text-white text-[10px] font-bold px-1.5 py-0.5">
                            {i === 0 ? "1 · First" : i + 1}
                          </span>
                          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-gradient-to-t from-black/70 to-transparent p-1.5">
                            <div className="flex gap-1">
                              <button
                                type="button"
                                onClick={() => moveBanner(i, i - 1)}
                                disabled={i === 0}
                                className="p-1 rounded bg-white/90 text-slate-700 hover:bg-white disabled:opacity-40"
                                title="Move earlier"
                              >
                                <ChevronLeft size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveBanner(i, i + 1)}
                                disabled={i === formData.banner_images.length - 1}
                                className="p-1 rounded bg-white/90 text-slate-700 hover:bg-white disabled:opacity-40"
                                title="Move later"
                              >
                                <ChevronRight size={14} />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeBanner(i)}
                              className="p-1 rounded bg-white/90 text-red-600 hover:bg-white"
                              title="Remove image"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 text-xs text-slate-400 italic">
                      No hero images yet. The brand page shows a brown banner until you add one.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    rows={3}
                    placeholder="Brand description"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Related Categories
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                    {categories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => toggleCategory(cat.slug)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition-all ${
                          formData.category_ids.includes(cat.slug)
                            ? "bg-blue-50 border-blue-200 text-blue-700"
                            : "bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300"
                        }`}
                      >
                        {formData.category_ids.includes(cat.slug) ? (
                          <CheckSquare size={14} className="text-blue-600" />
                        ) : (
                          <Square size={14} />
                        )}
                        <span className="truncate">{cat.name}</span>
                      </button>
                    ))}
                  </div>
                  {categories.length === 0 && (
                    <p className="text-xs text-slate-400 italic">No categories available to associate.</p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="brand-active"
                    checked={formData.is_active}
                    onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                    className="w-4 h-4 rounded border-slate-300 text-blue-600"
                  />
                  <label htmlFor="brand-active" className="text-sm font-medium text-slate-700">
                    Active (visible on home page and navigation)
                  </label>
                </div>

                <div className="flex gap-4 justify-end">
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="px-6 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition font-bold"
                  >
                    {editingBrand ? "Update" : "Create"}
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Brands List */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <Loader className="animate-spin text-blue-600" size={32} />
            </div>
          ) : filteredBrands.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-slate-500 text-lg">
                {brands.length === 0 ? "No brands yet. Create one to get started!" : "No brands match your search."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">Brand</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">Categories</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">Logo</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-slate-700">Status</th>
                    <th className="px-6 py-4 text-right text-sm font-semibold text-slate-700">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredBrands.map((brand) => {
                    const catList = (brand.categories as BrandCategoryRef[] | undefined) || [];
                    return (
                      <motion.tr
                        key={brand.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="hover:bg-slate-50 transition"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            {brand.logo && (
                              <img
                                src={brand.logo}
                                alt={brand.name}
                                className="w-12 h-8 rounded object-contain bg-white border border-slate-200 p-0.5"
                              />
                            )}
                            <div>
                              <span className="font-bold text-slate-900 block">{brand.name}</span>
                              <span className="text-xs text-slate-400 font-mono">/brand/{brand.slug}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-wrap gap-1 max-w-[200px]">
                            {catList.length ? (
                              catList.map((cat) => (
                                <span
                                  key={String(cat.slug || cat.id)}
                                  className="inline-flex items-center gap-1 bg-slate-100 text-slate-600 text-[10px] px-2 py-0.5 rounded-md border border-slate-200"
                                >
                                  <Tag size={10} />
                                  {cat.name}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-slate-400 italic">No categories</span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          {brand.logo ? (
                            <span className="text-sm text-green-600">✓ Has logo</span>
                          ) : (
                            <span className="text-sm text-slate-400">No logo</span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                              brand.is_active
                                ? "bg-green-100 text-green-700"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {brand.is_active ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex justify-end gap-2">
                            <motion.button
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={() => handleEdit(brand)}
                              className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                              title="Edit brand"
                            >
                              <Edit2 size={18} />
                            </motion.button>
                            <motion.button
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={() => handleDelete(brand.slug)}
                              className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                              title="Delete brand"
                            >
                              <Trash2 size={18} />
                            </motion.button>
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Footer */}
          <div className="bg-slate-50 px-6 py-4 border-t border-slate-200">
            <p className="text-sm text-slate-600">
              Showing <span className="font-semibold">{filteredBrands.length}</span> of{" "}
              <span className="font-semibold">{brands.length}</span> brands
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
