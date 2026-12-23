import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Heart, Sparkles, Shirt, ShoppingBag } from "lucide-react";
import { Reveal } from "@/components/site/Reveal";
import { SiteLayout } from "@/components/site/SiteLayout";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Jibens" },
      {
        name: "description",
        content: "Get to know Jibens and discover clothing made to wear your way.",
      },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <SiteLayout>
      <section className="relative overflow-hidden gradient-hero text-background">
        <div className="absolute -right-20 -top-32 size-[28rem] rounded-full border border-white/10" />
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <div className="max-w-3xl animate-float-up">
            <p className="text-sm uppercase tracking-[0.24em] text-background/60">
              The Jibens story
            </p>
            <h1 className="mt-4 font-display text-5xl leading-tight sm:text-6xl">
              A good outfit should feel like <span className="text-[#d6c6a9]">you.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-background/75">
              Jibens brings together expressive clothing for everyday life. From individual tops and
              trousers to coordinated two-piece looks, explore pieces with the freedom to choose the
              size and colour that suit you.
            </p>
            <Link
              to="/menu"
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-background px-6 py-3.5 text-base font-semibold text-foreground transition hover:-translate-y-0.5"
            >
              Explore the collection <ArrowRight className="size-5" />
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <Reveal className="reveal-stagger">
          <div className="mb-16 grid overflow-hidden rounded-[2rem] bg-muted/50 shadow-soft md:grid-cols-2">
            <img
              src="/jibens-blue-outfit.jpg"
              alt="Blue Jibens two-piece outfit"
              className="h-full min-h-80 w-full object-cover object-center transition duration-700 hover:scale-[1.02]"
            />
            <div className="flex flex-col justify-center p-8 sm:p-12 lg:p-16">
              <p className="text-sm uppercase tracking-[0.2em] text-primary">Made to explore</p>
              <h2 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">
                Details matter. So does your choice.
              </h2>
              <p className="mt-5 text-lg leading-8 text-muted-foreground">
                We want it to be easy to get to know a piece before you order it. Open an outfit to
                see its photos, read the description, compare the available sizes and colours, and
                select your exact option.
              </p>
              <Link
                to="/menu"
                className="mt-7 inline-flex w-fit items-center gap-2 text-base font-semibold text-primary transition hover:gap-3"
              >
                See what’s in the collection <ArrowRight className="size-5" />
              </Link>
            </div>
          </div>

          <div className="mb-8 max-w-3xl">
            <p className="text-sm uppercase tracking-[0.2em] text-primary">
              A little about how we shop
            </p>
            <h2 className="mt-3 font-display text-4xl sm:text-5xl">
              Your style, with room to choose.
            </h2>
            <p className="mt-4 text-lg leading-8 text-muted-foreground">
              The Jibens store is designed around the things customers need to make a confident
              choice: clear product photos, honest stock options, direct support, and a simple way
              to follow an order.
            </p>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {[
              {
                icon: Shirt,
                title: "Pieces with character",
                text: "Browse the current selection across Tops, Trousers, and Up and Down. Each outfit has its own details page.",
              },
              {
                icon: Heart,
                title: "Your fit, your decision",
                text: "Available sizes and colours depend on the outfit. The item page shows the options currently in stock.",
              },
              {
                icon: Sparkles,
                title: "Shopping made clear",
                text: "Create an account to place an order, view your order progress, and keep your contact details up to date.",
              },
            ].map(({ icon: Icon, title, text }) => (
              <article
                key={title}
                className="rounded-3xl border border-border/70 bg-card p-7 shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-card sm:p-8"
              >
                <span className="inline-grid size-14 place-items-center rounded-2xl bg-primary text-primary-foreground">
                  <Icon className="size-6" />
                </span>
                <h3 className="mt-5 font-display text-2xl">{title}</h3>
                <p className="mt-3 text-base leading-7 text-muted-foreground">{text}</p>
              </article>
            ))}
          </div>
          <div className="mt-12 grid gap-6 rounded-[2rem] bg-[#262522] p-8 text-white sm:grid-cols-[1fr_auto] sm:items-center sm:p-12">
            <div>
              <p className="text-sm uppercase tracking-[0.2em] text-white/55">Ready when you are</p>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl">
                Find a piece that feels like yours.
              </h2>
              <p className="mt-3 max-w-2xl text-base leading-7 text-white/70">
                Take a look through the collection, or get in touch if you would like help with an
                outfit, a size, or an order.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/menu"
                className="inline-flex items-center gap-2 rounded-full bg-background px-5 py-3 text-sm font-semibold text-foreground transition hover:-translate-y-0.5"
              >
                Shop now <ShoppingBag className="size-4" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 px-5 py-3 text-sm font-semibold transition hover:bg-white/10"
              >
                Talk to us <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </SiteLayout>
  );
}
