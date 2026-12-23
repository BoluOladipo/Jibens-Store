import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { Loader2, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { adminProductsQueryOptions } from "@/lib/productQueries";
import {
  CATEGORY_ORDER,
  formatNGN,
  type CatalogProduct,
  type ProductVariant,
} from "@/lib/products";

export const Route = createFileRoute("/admin/menu")({ component: ProductAdmin });

interface VariantDraft {
  id?: string;
  size: string;
  color: string;
  price_ngn: string;
  stock: string;
}

interface ProductDraft {
  id?: string;
  name: string;
  category: string;
  description: string;
  image_url: string;
  gallery_images: string[];
  variants: VariantDraft[];
}

const EMPTY: ProductDraft = {
  name: "",
  category: CATEGORY_ORDER[0],
  description: "",
  image_url: "",
  gallery_images: [],
  variants: [{ size: "M", color: "Black", price_ngn: "", stock: "1" }],
};

function ProductAdmin() {
  const queryClient = useQueryClient();
  const [edit, setEdit] = useState<ProductDraft | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const galleryFileRef = useRef<HTMLInputElement>(null);
  const { data: products = [], isLoading, isError } = useQuery(adminProductsQueryOptions());

  async function uploadFiles(files: FileList | File[], destination: "main" | "gallery") {
    if (!edit) return;
    const selectedFiles = Array.from(files);
    if (!selectedFiles.length) return;
    if (destination === "gallery" && edit.gallery_images.length + selectedFiles.length > 8) {
      return toast.error("A product can have up to 8 additional gallery images.");
    }
    if (selectedFiles.some((file) => !file.type.startsWith("image/")))
      return toast.error("Choose image files only.");
    if (selectedFiles.some((file) => file.size > 5 * 1024 * 1024))
      return toast.error("Images must be under 5 MB each.");
    setUploading(true);
    try {
      const imageUrls: string[] = [];
      for (const file of selectedFiles) {
        const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
        const path = `${crypto.randomUUID()}.${extension}`;
        const { error } = await supabase.storage
          .from("jibens-product-images")
          .upload(path, file, { upsert: false, contentType: file.type });
        if (error) throw error;
        const { data } = supabase.storage.from("jibens-product-images").getPublicUrl(path);
        imageUrls.push(data.publicUrl);
      }
      setEdit((current) =>
        current
          ? destination === "main"
            ? { ...current, image_url: imageUrls[0] }
            : { ...current, gallery_images: [...current.gallery_images, ...imageUrls] }
          : null,
      );
      toast.success(
        destination === "main"
          ? "Product image uploaded"
          : `${imageUrls.length} gallery image${imageUrls.length === 1 ? "" : "s"} uploaded`,
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Image upload failed");
    } finally {
      setUploading(false);
    }
  }

  function startEdit(product: CatalogProduct) {
    setEdit({
      id: product.id,
      name: product.name,
      category: product.category,
      description: product.description,
      image_url: product.image_url,
      gallery_images: product.gallery_images ?? [],
      variants: product.variants.filter((variant) => variant.active).map(toDraftVariant),
    });
  }

  async function save() {
    if (!edit) return;
    if (
      !edit.name.trim() ||
      !CATEGORY_ORDER.includes(edit.category as (typeof CATEGORY_ORDER)[number])
    ) {
      return toast.error("Enter a product name and choose a category.");
    }
    if (edit.variants.length < 1 || edit.variants.length > 48) {
      return toast.error("Add between 1 and 48 size and colour options.");
    }
    const galleryImages = [
      ...new Set(edit.gallery_images.map((url) => url.trim()).filter(Boolean)),
    ];
    if (
      galleryImages.length > 8 ||
      galleryImages.some((url) => {
        if (url.startsWith("/") && !url.startsWith("//")) return url.length > 2048;
        try {
          return new URL(url).protocol !== "https:" || url.length > 2048;
        } catch {
          return true;
        }
      })
    ) {
      return toast.error("Gallery images must use valid HTTPS or local URLs (maximum 8).");
    }
    const variants = edit.variants.map((variant) => ({
      ...(variant.id ? { id: variant.id } : {}),
      size: variant.size.trim(),
      color: variant.color.trim(),
      price_ngn: Number(variant.price_ngn),
      stock: Number(variant.stock),
    }));
    if (
      variants.some(
        (variant) =>
          !variant.size ||
          variant.size.length > 24 ||
          !variant.color ||
          variant.color.length > 40 ||
          !Number.isSafeInteger(variant.price_ngn) ||
          variant.price_ngn <= 0 ||
          !Number.isSafeInteger(variant.stock) ||
          variant.stock < 0,
      )
    ) {
      return toast.error("Check each size, colour, whole-naira price, and stock quantity.");
    }

    const { error } = await supabase.rpc("jibens_save_product_with_gallery", {
      p_product: {
        ...(edit.id ? { id: edit.id } : {}),
        name: edit.name.trim(),
        category: edit.category,
        description: edit.description.trim(),
        image_url: edit.image_url.trim(),
      },
      p_variants: variants,
      p_gallery_images: galleryImages,
    });
    if (error) return toast.error(error.message);
    toast.success("Product saved");
    setEdit(null);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin-jibens-products"] }),
      queryClient.invalidateQueries({ queryKey: ["jibens-products"] }),
    ]);
  }

  async function removeProduct(product: CatalogProduct) {
    if (!confirm(`Remove ${product.name} from the collection?`)) return;
    const { error } = await supabase.rpc("jibens_remove_product", { p_product_id: product.id });
    if (error) return toast.error(error.message);
    toast.success("Product removed");
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin-jibens-products"] }),
      queryClient.invalidateQueries({ queryKey: ["jibens-products"] }),
    ]);
  }

  function updateVariant(index: number, patch: Partial<VariantDraft>) {
    setEdit(
      (current) =>
        current && {
          ...current,
          variants: current.variants.map((variant, currentIndex) =>
            currentIndex === index ? { ...variant, ...patch } : variant,
          ),
        },
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl">Products</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage the Jibens collection, available sizes, colours and stock.
          </p>
        </div>
        <button
          onClick={() =>
            setEdit({ ...EMPTY, variants: EMPTY.variants.map((variant) => ({ ...variant })) })
          }
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
        >
          <Plus className="size-4" /> Add product
        </button>
      </div>
      {isError ? (
        <div role="alert" className="rounded-2xl bg-card p-8 text-center text-destructive">
          Products could not be loaded. Confirm your admin access and try again.
        </div>
      ) : isLoading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-muted" />
      ) : products.length === 0 ? (
        <div className="rounded-2xl bg-card p-12 text-center text-muted-foreground">
          No products yet. Add the first item to the collection.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products
            .filter((product) => product.active)
            .map((product) => {
              const activeVariants = product.variants.filter((variant) => variant.active);
              return (
                <article
                  key={product.id}
                  className="overflow-hidden rounded-2xl bg-card shadow-soft"
                >
                  <div className="aspect-[4/3] bg-muted">
                    {product.image_url ? (
                      <img
                        src={product.image_url}
                        alt={product.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="grid h-full place-items-center font-display text-5xl text-foreground/15">
                        J.
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-muted-foreground">{product.category}</p>
                    <h2 className="font-display text-lg">{product.name}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {activeVariants.length
                        ? `${formatNGN(Math.min(...activeVariants.map((variant) => variant.price_ngn)))} · ${activeVariants.reduce((sum, variant) => sum + variant.stock, 0)} in stock`
                        : "No active variants"}
                    </p>
                    <div className="mt-3 flex gap-2">
                      <button
                        onClick={() => startEdit(product)}
                        className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1.5 text-xs"
                      >
                        <Pencil className="size-3" />
                        Edit
                      </button>
                      <button
                        onClick={() => removeProduct(product)}
                        className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-3 py-1.5 text-xs text-destructive"
                      >
                        <Trash2 className="size-3" />
                        Remove
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
        </div>
      )}

      {edit && (
        <div
          className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-foreground/40 p-4"
          onClick={() => setEdit(null)}
        >
          <div
            className="my-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-card p-6 shadow-card"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 className="font-display text-2xl">{edit.id ? "Edit product" : "New product"}</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Row label="Product name">
                <input
                  className="input"
                  maxLength={100}
                  value={edit.name}
                  onChange={(event) => setEdit({ ...edit, name: event.target.value })}
                />
              </Row>
              <Row label="Category">
                <select
                  className="input"
                  value={edit.category}
                  onChange={(event) => setEdit({ ...edit, category: event.target.value })}
                >
                  {CATEGORY_ORDER.map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
              </Row>
              <Row label="Description">
                <textarea
                  rows={3}
                  className="input resize-none"
                  maxLength={2000}
                  value={edit.description}
                  onChange={(event) => setEdit({ ...edit, description: event.target.value })}
                />
              </Row>
              <div className="space-y-3">
                <Row label="Image URL">
                  <input
                    className="input"
                    maxLength={2048}
                    value={edit.image_url}
                    onChange={(event) => setEdit({ ...edit, image_url: event.target.value })}
                    placeholder="https://…"
                  />
                </Row>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void uploadFiles([file], "main");
                    event.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  className="inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm disabled:opacity-60"
                >
                  {uploading ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Upload className="size-4" />
                  )}
                  {uploading ? "Uploading…" : "Upload image"}
                </button>
                <Row label="Other view image URLs (one per line, up to 8)">
                  <textarea
                    className="input resize-y"
                    rows={4}
                    maxLength={8 * 2048}
                    value={edit.gallery_images.join("\n")}
                    onChange={(event) =>
                      setEdit({
                        ...edit,
                        gallery_images: event.target.value.split(/\r?\n/).slice(0, 8),
                      })
                    }
                    placeholder="https://…"
                  />
                </Row>
                <input
                  ref={galleryFileRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(event) => {
                    if (event.target.files) void uploadFiles(event.target.files, "gallery");
                    event.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => galleryFileRef.current?.click()}
                  disabled={uploading || edit.gallery_images.length >= 8}
                  className="inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm disabled:opacity-60"
                >
                  {uploading ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Upload className="size-4" />
                  )}
                  Add gallery views
                </button>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-between gap-3">
              <h3 className="font-display text-xl">Size and colour options</h3>
              <button
                type="button"
                disabled={edit.variants.length >= 48}
                onClick={() =>
                  setEdit({
                    ...edit,
                    variants: [
                      ...edit.variants,
                      { size: "", color: "", price_ngn: "", stock: "0" },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1.5 text-xs disabled:opacity-50"
              >
                <Plus className="size-3" />
                Add option
              </button>
            </div>
            <div className="mt-3 space-y-3">
              {edit.variants.map((variant, index) => (
                <div
                  key={variant.id ?? index}
                  className="grid items-end gap-2 rounded-xl border border-border p-3 sm:grid-cols-[1fr_1fr_1fr_1fr_auto]"
                >
                  <Row label="Size">
                    <input
                      className="input"
                      maxLength={24}
                      value={variant.size}
                      onChange={(event) => updateVariant(index, { size: event.target.value })}
                      placeholder="M"
                    />
                  </Row>
                  <Row label="Colour">
                    <input
                      className="input"
                      maxLength={40}
                      value={variant.color}
                      onChange={(event) => updateVariant(index, { color: event.target.value })}
                      placeholder="Black"
                    />
                  </Row>
                  <Row label="Price (₦)">
                    <input
                      type="number"
                      min="1"
                      step="1"
                      className="input"
                      value={variant.price_ngn}
                      onChange={(event) => updateVariant(index, { price_ngn: event.target.value })}
                    />
                  </Row>
                  <Row label="Stock">
                    <input
                      type="number"
                      min="0"
                      step="1"
                      className="input"
                      value={variant.stock}
                      onChange={(event) => updateVariant(index, { stock: event.target.value })}
                    />
                  </Row>
                  <button
                    type="button"
                    aria-label="Remove size and colour option"
                    disabled={edit.variants.length <= 1}
                    onClick={() =>
                      setEdit({
                        ...edit,
                        variants: edit.variants.filter((_, currentIndex) => currentIndex !== index),
                      })
                    }
                    className="mb-1 rounded-full p-2 text-destructive disabled:opacity-40"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setEdit(null)}
                className="rounded-full px-4 py-2 text-sm hover:bg-muted"
              >
                Cancel
              </button>
              <button
                onClick={save}
                disabled={uploading}
                className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground"
              >
                Save product
              </button>
            </div>
          </div>
        </div>
      )}
      <style>{`.input { width: 100%; padding: 0.5rem 0.75rem; border-radius: 0.5rem; border: 1px solid var(--color-border); background: var(--color-background); font-size: 0.875rem; outline: none; }
      .input:focus { border-color: var(--color-primary); box-shadow: 0 0 0 3px color-mix(in oklab, var(--color-primary) 25%, transparent); }`}</style>
    </div>
  );
}

function toDraftVariant(variant: ProductVariant): VariantDraft {
  return {
    id: variant.id,
    size: variant.size,
    color: variant.color,
    price_ngn: String(variant.price_ngn),
    stock: String(variant.stock),
  };
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      {children}
    </label>
  );
}
