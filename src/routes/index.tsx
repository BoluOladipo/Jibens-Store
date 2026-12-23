import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { SiteLayout } from "@/components/site/SiteLayout";
import { ProductCard } from "@/components/site/ProductCard";
import { Reveal } from "@/components/site/Reveal";
import { productsQueryOptions } from "@/lib/productQueries";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Jibens — Everyday clothing, made easy" },
      {
        name: "description",
        content:
          "Discover considered everyday clothing from Jibens. Find your fit and order online.",
      },
      { property: "og:title", content: "Jibens — Everyday clothing, made easy" },
      {
        property: "og:description",
        content:
          "Discover considered everyday clothing from Jibens. Find your fit and order online.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const { data: products = [] } = useQuery(productsQueryOptions());
  const featured = products.slice(0, 4);

  return (
    <SiteLayout>
      <section className="relative overflow-hidden bg-[#262522] text-[#f8f7f4]">
        <div className="absolute -right-32 -top-32 size-[32rem] rounded-full border border-white/10" />
        <div className="absolute -right-12 -top-12 size-[22rem] rounded-full border border-white/10" />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="relative z-10 animate-float-up">
            <p className="text-xs uppercase tracking-[0.28em] text-white/55">
              The Jibens collection
            </p>
            <h1 className="mt-5 max-w-2xl font-display text-5xl leading-[1.05] sm:text-7xl">
              Everyday pieces. <span className="text-[#d6c6a9]">Your way.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-white/75">
              Explore expressive everyday clothing from Jibens. Take a closer look at each piece,
              compare the available sizes and colours, and choose the fit that feels right for you.
            </p>
            <Link
              to="/menu"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#f8f7f4] px-6 py-3 text-sm font-semibold text-[#262522] transition hover:-translate-y-0.5"
            >
              Shop the collection <ArrowRight className="size-4" />
            </Link>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs text-white/55">
              {["Thoughtful fits", "Easy ordering", "Delivery or pickup"].map((item) => (
                <span key={item} className="inline-flex items-center gap-1.5">
                  <Check className="size-3 text-[#d6c6a9]" />
                  {item}
                </span>
              ))}
            </div>
          </div>
          <div className="relative mx-auto aspect-[9/16] w-full max-w-[18rem] overflow-hidden rounded-[9rem_9rem_1.5rem_1.5rem] border border-white/10 bg-white/[0.03] animate-scale-in">
            <img
              src="/jibens-campaign-hero.jpg"
              alt="Jibens red outfit from the clothing collection"
              className="h-full w-full object-cover"
            />
            <span className="absolute bottom-4 right-3 rounded-full border border-white/15 bg-[#262522]/90 px-4 py-2 text-xs uppercase tracking-[0.18em] text-white/80">
              Wear your way
            </span>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <Reveal className="reveal-stagger">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm uppercase tracking-[0.2em] text-primary">Explore Jibens</p>
              <h2 className="mt-2 font-display text-4xl sm:text-5xl">The collection</h2>
              <p className="mt-3 max-w-2xl text-base leading-7 text-muted-foreground">
                Every piece has its own details page, so you can inspect the photos and choose from
                the sizes and colours currently in stock.
              </p>
            </div>
            <Link
              to="/menu"
              className="inline-flex items-center gap-2 text-base font-semibold text-primary transition hover:gap-3"
            >
              Shop all <ArrowUpRight className="size-5" />
            </Link>
          </div>
          {featured.length ? (
            <div className="reveal-stagger grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-border bg-card px-6 py-14 text-center">
              <p className="font-display text-2xl">A new collection is on its way.</p>
              <p className="mt-2 text-base text-muted-foreground">
                Check back soon for the latest Jibens pieces.
              </p>
            </div>
          )}
        </Reveal>
      </section>

      <section className="border-y border-border bg-muted/40">
        <Reveal className="reveal-stagger mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="mb-8 max-w-2xl">
            <p className="text-sm uppercase tracking-[0.2em] text-primary">A simpler way to shop</p>
            <h2 className="mt-2 font-display text-4xl sm:text-5xl">
              From first look to your doorstep.
            </h2>
            <p className="mt-4 text-base leading-7 text-muted-foreground">
              Take your time choosing a piece. We keep the options, order details and next steps in
              one clear place.
            </p>
          </div>
          <div className="reveal-stagger grid gap-5 md:grid-cols-3">
            {[
              [
                "01",
                "Explore every detail",
                "Open an outfit to browse its photos, read the description, and see the available sizes and colours.",
              ],
              [
                "02",
                "Choose your fit",
                "Select the exact size and colour you want before adding the outfit to your bag.",
              ],
              [
                "03",
                "Order with confidence",
                "Choose delivery or pickup, make your transfer, then send your receipt to Jibens on WhatsApp.",
              ],
            ].map(([number, title, copy]) => (
              <article
                key={number}
                className="rounded-3xl border border-border/70 bg-card p-7 shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-card sm:p-8"
              >
                <span className="font-display text-3xl text-primary">{number}</span>
                <h3 className="mt-5 font-display text-2xl">{title}</h3>
                <p className="mt-3 text-base leading-7 text-muted-foreground">{copy}</p>
              </article>
            ))}
          </div>
          <div className="mt-8 flex flex-col justify-between gap-5 rounded-3xl bg-[#262522] p-7 text-white sm:flex-row sm:items-center sm:p-9">
            <div>
              <h3 className="font-display text-2xl sm:text-3xl">
                Have a question before ordering?
              </h3>
              <p className="mt-2 max-w-2xl text-base leading-7 text-white/70">
                We can help you check an available size, colour, or the next step for your order.
              </p>
            </div>
            <Link
              to="/contact"
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-[#262522] transition hover:-translate-y-0.5"
            >
              Contact Jibens <ArrowRight className="size-4" />
            </Link>
          </div>
        </Reveal>
      </section>
    </SiteLayout>
  );
}
