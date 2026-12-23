import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Check, MessageCircle, Plus, Ruler, Truck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Reveal } from "@/components/site/Reveal";
import { SiteLayout } from "@/components/site/SiteLayout";
import { supabase } from "@/integrations/supabase/client";
import { productsQueryOptions } from "@/lib/productQueries";
import { JIBENS_WHATSAPP_NUMBER } from "@/lib/payment";
import { formatNGN } from "@/lib/products";
import { useCart } from "@/lib/useCart";

export const Route = createFileRoute("/product/$productId")({
  head: () => ({
    meta: [
      { title: "Outfit details — Jibens" },
      {
        name: "description",
        content: "Explore outfit photos, sizes, colours and details from Jibens.",
      },
    ],
  }),
  component: ProductPage,
});

function ProductPage() {
  const { productId } = Route.useParams();
  const { add } = useCart();
  const { data: products = [], isLoading, isError } = useQuery(productsQueryOptions());
  const product = products.find((item) => item.id === productId);
  const availableVariants = useMemo(
    () => product?.variants.filter((variant) => variant.stock > 0) ?? [],
    [product],
  );
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    setSelectedVariantId("");
    setActiveImage(0);
  }, [productId]);

  const selectedVariant =
    availableVariants.find((variant) => variant.id === selectedVariantId) ?? availableVariants[0];
  const sizes = [...new Set(availableVariants.map((variant) => variant.size))];
  const colors = [
    ...new Set(
      availableVariants
        .filter((variant) => variant.size === selectedVariant?.size)
        .map((variant) => variant.color),
    ),
  ];
  const images = product
    ? [...new Set([product.image_url, ...(product.gallery_images ?? [])].filter(Boolean))]
    : [];
  const imageIndex = images.length ? activeImage % images.length : 0;
  const questionsUrl = `https://wa.me/${JIBENS_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Hello Jibens, I have a question about ${product?.name ?? "an outfit"}.`,
  )}`;

  function chooseSize(size: string) {
    const options = availableVariants.filter((variant) => variant.size === size);
    const next = options.find((variant) => variant.color === selectedVariant?.color) ?? options[0];
    if (next) setSelectedVariantId(next.id);
  }

  function chooseColor(color: string) {
    const next = availableVariants.find(
      (variant) => variant.size === selectedVariant?.size && variant.color === color,
    );
    if (next) setSelectedVariantId(next.id);
  }

  function addToBag() {
    if (!product || !selectedVariant) return;
    add({
      id: selectedVariant.id,
      name: product.name,
      size: selectedVariant.size,
      color: selectedVariant.color,
      price: selectedVariant.price_ngn,
    });
    toast.success(`${product.name} added to bag`);
  }

  return (
    <SiteLayout>
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
        <Link
          to="/menu"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-primary"
        >
          <ArrowLeft className="size-4" /> Back to the collection
        </Link>
        {isLoading ? (
          <div className="mt-8 grid gap-8 lg:grid-cols-2">
            <div className="aspect-[4/5] animate-pulse rounded-3xl bg-muted" />
            <div className="h-[34rem] animate-pulse rounded-3xl bg-muted" />
          </div>
        ) : isError ? (
          <div role="alert" className="mt-10 rounded-3xl bg-card p-10 text-center text-destructive">
            We couldn’t load this outfit. Please refresh and try again.
          </div>
        ) : !product ? (
          <div className="mt-16 rounded-3xl bg-card p-10 text-center shadow-soft">
            <h1 className="font-display text-3xl">Outfit not found</h1>
            <p className="mt-3 text-base text-muted-foreground">
              This piece may have been removed from the collection.
            </p>
            <Link
              to="/menu"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground"
            >
              Return to the collection <ArrowRight className="size-4" />
            </Link>
          </div>
        ) : (
          <>
            <div className="mt-7 grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(22rem,0.85fr)] lg:gap-16">
              <Reveal className="min-w-0">
                <div className="animate-float-up">
                  <div className="relative overflow-hidden rounded-3xl bg-muted">
                    {images.length ? (
                      <img
                        key={images[imageIndex]}
                        src={images[imageIndex]}
                        alt={`${product.name} view ${imageIndex + 1}`}
                        className="aspect-[4/5] w-full object-cover transition duration-500"
                      />
                    ) : (
                      <div className="grid aspect-[4/5] place-items-center text-muted-foreground">
                        Product photos coming soon
                      </div>
                    )}
                    {images.length > 1 && (
                      <>
                        <button
                          type="button"
                          aria-label="Previous product image"
                          onClick={() =>
                            setActiveImage(
                              (current) => (current - 1 + images.length) % images.length,
                            )
                          }
                          className="absolute left-4 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-background/90 shadow-soft transition hover:scale-105"
                        >
                          <ArrowLeft className="size-4" />
                        </button>
                        <button
                          type="button"
                          aria-label="Next product image"
                          onClick={() => setActiveImage((current) => (current + 1) % images.length)}
                          className="absolute right-4 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-background/90 shadow-soft transition hover:scale-105"
                        >
                          <ArrowRight className="size-4" />
                        </button>
                        <span className="absolute bottom-4 right-4 rounded-full bg-background/90 px-3 py-1.5 text-xs font-medium">
                          {imageIndex + 1} / {images.length}
                        </span>
                      </>
                    )}
                  </div>
                  {images.length > 1 && (
                    <div className="mt-3 flex gap-3 overflow-x-auto pb-2">
                      {images.map((image, index) => (
                        <button
                          key={image}
                          type="button"
                          aria-label={`Show product image ${index + 1}`}
                          aria-pressed={index === imageIndex}
                          onClick={() => setActiveImage(index)}
                          className={`size-20 shrink-0 overflow-hidden rounded-xl border-2 transition hover:-translate-y-0.5 ${
                            index === imageIndex ? "border-primary" : "border-transparent"
                          }`}
                        >
                          <img
                            src={image}
                            alt=""
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                  <p className="mt-4 text-sm leading-6 text-muted-foreground">
                    {images.length > 1
                      ? "Use the thumbnails or arrows to explore the available outfit views."
                      : "More views will appear here when the store adds them."}
                  </p>
                </div>
              </Reveal>

              <div className="animate-float-up lg:sticky lg:top-24 lg:h-fit">
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">
                  {product.category}
                </p>
                <h1 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">
                  {product.name}
                </h1>
                <p className="mt-4 font-display text-3xl text-primary">
                  {formatNGN(selectedVariant?.price_ngn ?? product.variants[0]?.price_ngn ?? 0)}
                </p>
                <p className="mt-6 text-base leading-8 text-muted-foreground">
                  {product.description || "A considered Jibens piece, ready to make your own."}
                </p>

                {availableVariants.length ? (
                  <div className="mt-8 space-y-7 rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-7">
                    <div>
                      <div className="flex items-center justify-between gap-4">
                        <h2 className="font-display text-xl">Choose your size</h2>
                        <span className="text-sm text-muted-foreground">
                          {selectedVariant?.size ? `Selected: ${selectedVariant.size}` : ""}
                        </span>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {sizes.map((size) => {
                          const inStock = availableVariants.some(
                            (variant) => variant.size === size,
                          );
                          return (
                            <button
                              key={size}
                              type="button"
                              aria-pressed={selectedVariant?.size === size}
                              onClick={() => chooseSize(size)}
                              disabled={!inStock}
                              className={`min-w-14 rounded-full border px-4 py-2.5 text-sm font-semibold transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40 ${
                                selectedVariant?.size === size
                                  ? "border-primary bg-primary text-primary-foreground"
                                  : "border-border bg-background hover:border-primary"
                              }`}
                            >
                              {size}
                            </button>
                          );
                        })}
                      </div>
                      <p className="mt-3 text-sm leading-6 text-muted-foreground">
                        Only sizes with stock are shown. Choose a size to see its available colours.
                      </p>
                    </div>

                    <div>
                      <h2 className="font-display text-xl">Choose your colour</h2>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {colors.map((color) => (
                          <button
                            key={color}
                            type="button"
                            aria-pressed={selectedVariant?.color === color}
                            onClick={() => chooseColor(color)}
                            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm transition hover:-translate-y-0.5 ${
                              selectedVariant?.color === color
                                ? "border-primary bg-primary/10 font-semibold text-primary"
                                : "border-border bg-background hover:border-primary"
                            }`}
                          >
                            {selectedVariant?.color === color && <Check className="size-4" />}
                            {color}
                          </button>
                        ))}
                        {!colors.length && (
                          <span className="text-sm text-muted-foreground">
                            No colours currently available in this size.
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-border pt-5">
                      <span className="text-sm text-muted-foreground">Availability</span>
                      <span className="text-sm font-medium">
                        {selectedVariant?.stock ?? 0} in stock
                      </span>
                    </div>
                    <button
                      onClick={addToBag}
                      disabled={!selectedVariant}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 text-base font-semibold text-primary-foreground transition hover:-translate-y-0.5 hover:shadow-glow disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Plus className="size-5" /> Add selected size to bag
                    </button>
                    <Link
                      to="/cart"
                      className="block text-center text-sm font-semibold text-primary underline-offset-4 hover:underline"
                    >
                      Go to your bag
                    </Link>
                  </div>
                ) : (
                  <div className="mt-8 rounded-2xl bg-muted p-5 text-base">
                    This piece is currently out of stock. Contact us if you would like to ask about
                    restock.
                  </div>
                )}

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <div className="flex items-start gap-3 rounded-2xl bg-muted/60 p-4">
                    <Ruler className="mt-0.5 size-5 shrink-0 text-primary" />
                    <p className="text-sm leading-6 text-muted-foreground">
                      Need help choosing a fit? Message us with the outfit name and size you usually
                      wear.
                    </p>
                  </div>
                  <div className="flex items-start gap-3 rounded-2xl bg-muted/60 p-4">
                    <Truck className="mt-0.5 size-5 shrink-0 text-primary" />
                    <p className="text-sm leading-6 text-muted-foreground">
                      Choose delivery or pickup at checkout. We’ll confirm any delivery charge.
                    </p>
                  </div>
                </div>
                <a
                  href={questionsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary transition hover:gap-3"
                >
                  <MessageCircle className="size-4" /> Ask us about this outfit
                  <ArrowRight className="size-4" />
                </a>
              </div>
            </div>
          </>
        )}
      </section>
    </SiteLayout>
  );
}
