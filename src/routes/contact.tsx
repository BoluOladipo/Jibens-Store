import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CreditCard, MessageCircle, PackageCheck, Phone, Ruler } from "lucide-react";
import { Reveal } from "@/components/site/Reveal";
import { SiteLayout } from "@/components/site/SiteLayout";
import { JIBENS_WHATSAPP_NUMBER } from "@/lib/payment";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact Jibens" },
      {
        name: "description",
        content: "Contact Jibens by phone or WhatsApp for outfit and order support.",
      },
    ],
  }),
  component: ContactPage,
});

const FAQS = [
  {
    icon: Ruler,
    title: "How do I choose a size or colour?",
    answer:
      "Open an outfit from the collection to see its available sizes and colours. Choose the exact combination you want on that page before adding it to your bag.",
  },
  {
    icon: CreditCard,
    title: "How do I pay for an order?",
    answer:
      "After placing your order, use the OPay transfer details shown on the order page. Tap “I've made the payment” and send your receipt to Jibens on WhatsApp for review.",
  },
  {
    icon: PackageCheck,
    title: "Where can I check my order?",
    answer:
      "Sign in and open My Account to see your orders and their latest status. Include your order number whenever you contact us about an order.",
  },
];

function ContactPage() {
  return (
    <SiteLayout>
      <section className="relative overflow-hidden gradient-hero text-background">
        <div className="absolute -right-24 -top-36 size-[30rem] rounded-full border border-white/10" />
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <div className="max-w-3xl animate-float-up">
            <p className="text-sm uppercase tracking-[0.24em] text-background/60">
              We’re here to help
            </p>
            <h1 className="mt-4 font-display text-5xl leading-tight sm:text-6xl">
              Let’s talk about what you need.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-background/75">
              Questions about a fit, a colour, payment, or an order? Reach Jibens directly. A
              message with the outfit name or order number helps us get straight to the right
              details.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
        <Reveal className="reveal-stagger">
          <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
            <article className="rounded-[2rem] bg-card p-7 shadow-card sm:p-10">
              <span className="inline-grid size-14 place-items-center rounded-2xl bg-primary text-primary-foreground">
                <MessageCircle className="size-6" />
              </span>
              <p className="mt-6 text-sm uppercase tracking-[0.2em] text-primary">Direct support</p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl">Call or WhatsApp Jibens.</h2>
              <p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground">
                For an order question, include your order number. For help choosing, tell us the
                outfit name and the size you normally wear.
              </p>
              <p className="mt-5 font-display text-2xl">+234 703 520 8587</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href={`tel:+${JIBENS_WHATSAPP_NUMBER}`}
                  className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-3 text-sm font-semibold transition hover:-translate-y-0.5 hover:border-primary"
                >
                  <Phone className="size-4" /> Call us
                </a>
                <a
                  href={`https://wa.me/${JIBENS_WHATSAPP_NUMBER}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:-translate-y-0.5 hover:shadow-glow"
                >
                  <MessageCircle className="size-4" /> WhatsApp us
                </a>
              </div>
              <p className="mt-5 text-sm text-muted-foreground">
                For payment confirmation, please send your transfer receipt in WhatsApp.
              </p>
            </article>

            <Link
              to="/account"
              className="group flex flex-col justify-between rounded-[2rem] border border-border bg-muted/50 p-7 transition duration-300 hover:-translate-y-1 hover:bg-card hover:shadow-card sm:p-10"
            >
              <div>
                <span className="inline-grid size-14 place-items-center rounded-2xl bg-background text-primary shadow-soft">
                  <PackageCheck className="size-6" />
                </span>
                <p className="mt-6 text-sm uppercase tracking-[0.2em] text-primary">Your orders</p>
                <h2 className="mt-2 font-display text-3xl sm:text-4xl">Keep every update close.</h2>
                <p className="mt-4 text-base leading-7 text-muted-foreground">
                  Sign in to view your order history, check payment confirmation, and see when an
                  order has been marked delivered.
                </p>
              </div>
              <span className="mt-8 inline-flex items-center gap-2 text-base font-semibold text-primary transition group-hover:gap-3">
                View my account <ArrowRight className="size-5" />
              </span>
            </Link>
          </div>
        </Reveal>
      </section>

      <section className="border-y border-border bg-muted/40">
        <Reveal className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="mb-9 max-w-3xl">
            <p className="text-sm uppercase tracking-[0.2em] text-primary">A few quick answers</p>
            <h2 className="mt-3 font-display text-4xl sm:text-5xl">Before you reach out.</h2>
            <p className="mt-4 text-lg leading-8 text-muted-foreground">
              Here are the usual next steps for choosing an outfit, paying, and keeping track of
              your order.
            </p>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {FAQS.map(({ icon: Icon, title, answer }) => (
              <article
                key={title}
                className="rounded-3xl bg-card p-7 shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-card sm:p-8"
              >
                <Icon className="size-6 text-primary" />
                <h3 className="mt-5 font-display text-2xl">{title}</h3>
                <p className="mt-3 text-base leading-7 text-muted-foreground">{answer}</p>
              </article>
            ))}
          </div>
          <div className="mt-9 flex flex-col justify-between gap-5 rounded-3xl bg-background p-6 sm:flex-row sm:items-center sm:p-8">
            <p className="max-w-2xl text-base leading-7 text-muted-foreground">
              Still deciding? Browse the current pieces and open an item to see all available
              product details before you order.
            </p>
            <Link
              to="/menu"
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:-translate-y-0.5"
            >
              Browse the collection <ArrowRight className="size-4" />
            </Link>
          </div>
        </Reveal>
      </section>
    </SiteLayout>
  );
}
