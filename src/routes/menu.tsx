import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { SiteLayout } from "@/components/site/SiteLayout";
import { ProductCard } from "@/components/site/ProductCard";
import { productsQueryOptions } from "@/lib/productQueries";
import { CATEGORY_ORDER } from "@/lib/products";
import { Reveal } from "@/components/site/Reveal";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/menu")({
  head: () => ({
    meta: [
      { title: "Shop the collection — Jibens" },
      {
        name: "description",
        content:
          "Browse clothing from Jibens. Choose from available sizes, colours, delivery or pickup.",
      },
    ],
  }),
  component: ShopPage,
});

function ShopPage() {
  const { data: products = [], isError, isLoading } = useQuery(productsQueryOptions());
  const categories = useMemo(() => {
    const available = new Set(products.map((product) => product.category));
    return ["All", ...CATEGORY_ORDER.filter((category) => available.has(category))];
  }, [products]);
  const [activeCategory, setActiveCategory] = useState("All");
  const filtered =
    activeCategory === "All"
      ? products
      : products.filter((product) => product.category === activeCategory);

  return (
    <SiteLayout>
      <section className="gradient-hero text-background">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="text-sm uppercase tracking-[0.2em] text-background/60">Jibens collection</p>
          <h1 className="mt-3 font-display text-5xl sm:text-6xl">Find your everyday fit.</h1>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-background/75">
            Take your time exploring Tops, Trousers, and Up and Down. Open any piece to see its
            photos and description, then choose the exact size and colour that are available.
          </p>
        </div>
      </section>
      <div className="sticky top-16 z-30 border-b border-border glass">
        <div className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 py-3 sm:px-6">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={cn(
                "shrink-0 rounded-full px-4 py-2 text-sm font-medium transition",
                activeCategory === category
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-foreground/70 hover:bg-muted/70",
              )}
            >
              {category}
            </button>
          ))}
        </div>
      </div>
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
        {isLoading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading collection">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="aspect-[4/5] animate-pulse rounded-2xl bg-muted" />
            ))}
          </div>
        ) : isError ? (
          <div role="alert" className="py-20 text-center text-muted-foreground">
            The collection could not be loaded. Please try again later.
          </div>
        ) : filtered.length ? (
          <Reveal className="reveal-stagger">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-3xl sm:text-4xl">
                  {activeCategory === "All" ? "Browse all pieces" : activeCategory}
                </h2>
                <p className="mt-2 text-base leading-7 text-muted-foreground">
                  Select a piece to see more photos, its full description, and the sizes and colours
                  currently in stock.
                </p>
              </div>
              <span className="text-sm text-muted-foreground">
                {filtered.length} {filtered.length === 1 ? "piece" : "pieces"}
              </span>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </Reveal>
        ) : (
          <div className="py-20 text-center">
            <h2 className="font-display text-2xl">The collection is being updated.</h2>
            <p className="mt-3 text-base leading-7 text-muted-foreground">
              Try another section or check back soon for new pieces in the Jibens collection.
            </p>
          </div>
        )}
      </section>
    </SiteLayout>
  );
}
