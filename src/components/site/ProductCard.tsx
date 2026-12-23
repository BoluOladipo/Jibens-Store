import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowUpRight, Plus } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/lib/useCart";
import { formatNGN, type CatalogProduct } from "@/lib/products";

export function ProductCard({ product }: { product: CatalogProduct }) {
  const { add } = useCart();
  const availableVariants = product.variants.filter((variant) => variant.stock > 0);
  const [selectedId, setSelectedId] = useState(availableVariants[0]?.id ?? "");
  const selected =
    availableVariants.find((variant) => variant.id === selectedId) ?? availableVariants[0];

  return (
    <article className="group overflow-hidden rounded-2xl bg-card shadow-card transition hover:-translate-y-1 hover:shadow-glow">
      <Link
        to="/product/$productId"
        params={{ productId: product.id }}
        className="relative block aspect-[4/5] overflow-hidden bg-muted"
        aria-label={`View ${product.name} details`}
      >
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full place-items-center bg-gradient-to-br from-muted via-background to-secondary">
            <span className="font-display text-5xl font-semibold tracking-[0.2em] text-foreground/15">
              J.
            </span>
          </div>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-background/90 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-foreground/70">
          {product.category}
        </span>
        {product.gallery_images?.length > 0 && (
          <span className="absolute bottom-3 left-3 rounded-full bg-background/90 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-foreground/70">
            {product.gallery_images.length + 1} views
          </span>
        )}
        {availableVariants.length === 0 && (
          <div className="absolute inset-0 grid place-items-center bg-foreground/45">
            <span className="rounded-full bg-background px-4 py-1.5 text-xs font-semibold uppercase tracking-wider">
              Sold out
            </span>
          </div>
        )}
      </Link>
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <Link
            to="/product/$productId"
            params={{ productId: product.id }}
            className="font-display text-xl leading-tight transition-colors hover:text-primary"
          >
            {product.name}
          </Link>
          <div className="whitespace-nowrap font-display text-lg text-primary">
            {formatNGN(selected?.price_ngn ?? product.variants[0]?.price_ngn ?? 0)}
          </div>
        </div>
        {product.description && (
          <p className="mt-2 line-clamp-2 text-base leading-7 text-muted-foreground">
            {product.description}
          </p>
        )}
        {availableVariants.length > 0 && (
          <label className="mt-4 block">
            <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Size · colour
            </span>
            <select
              value={
                availableVariants.some((variant) => variant.id === selectedId)
                  ? selectedId
                  : (availableVariants[0]?.id ?? "")
              }
              onChange={(event) => setSelectedId(event.target.value)}
              className="input"
              aria-label={`Choose a size and colour for ${product.name}`}
            >
              {availableVariants.map((variant) => (
                <option key={variant.id} value={variant.id}>
                  {variant.size} · {variant.color} · {formatNGN(variant.price_ngn)} ({variant.stock}{" "}
                  left)
                </option>
              ))}
            </select>
          </label>
        )}
        <button
          disabled={!selected}
          onClick={() => {
            if (!selected) return;
            add({
              id: selected.id,
              name: product.name,
              size: selected.size,
              color: selected.color,
              price: selected.price_ngn,
            });
            toast.success(`${product.name} added to bag`);
          }}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-secondary px-4 py-2.5 text-sm font-medium text-secondary-foreground transition hover:bg-primary hover:text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="size-4" /> {selected ? "Add to bag" : "Unavailable"}
        </button>
        <Link
          to="/product/$productId"
          params={{ productId: product.id }}
          className="mt-3 inline-flex w-full items-center justify-center gap-1 text-sm font-medium text-primary transition hover:gap-2"
        >
          View outfit details <ArrowUpRight className="size-4" />
        </Link>
      </div>
    </article>
  );
}
