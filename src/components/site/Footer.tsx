import { Link } from "@tanstack/react-router";
import { ArrowUpRight, MessageCircle, Phone } from "lucide-react";
import { JIBENS_WHATSAPP_NUMBER } from "@/lib/payment";

export function Footer() {
  return (
    <footer className="mt-24 gradient-hero text-background">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 sm:py-20 md:grid-cols-4">
        <div className="md:col-span-2 space-y-4">
          <div className="flex items-center gap-3">
            <img src="/jibens-logo.jpg" alt="Jibens" className="size-16 rounded-lg object-cover" />
            <span className="font-display text-3xl tracking-[0.16em]">JIBENS</span>
          </div>
          <p className="max-w-md text-base leading-7 text-background/70">
            Clothing for the way you want to show up. Explore each piece, compare available sizes
            and colours, and order online with help from the Jibens team when you need it.
          </p>
          <Link
            to="/menu"
            className="inline-flex items-center gap-2 text-sm font-semibold text-background transition hover:gap-3 hover:text-brand"
          >
            Discover the collection <ArrowUpRight className="size-4" />
          </Link>
        </div>
        <div>
          <div className="mb-4 text-sm uppercase tracking-[0.2em] text-background/50">Explore</div>
          <ul className="space-y-3 text-base">
            <li>
              <Link to="/menu" className="hover:text-brand transition">
                Shop
              </Link>
            </li>
            <li>
              <Link to="/about" className="hover:text-brand transition">
                About
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-brand transition">
                Contact
              </Link>
            </li>
            <li>
              <Link to="/cart" className="hover:text-brand transition">
                Bag
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <div className="mb-4 text-sm uppercase tracking-[0.2em] text-background/50">
            Customer care
          </div>
          <ul className="space-y-3 text-base text-background/80">
            <li>Call or WhatsApp us about sizing, payments, or your order.</li>
            <li>
              <Link
                to="/contact"
                className="inline-flex items-center gap-1 font-semibold hover:text-brand"
              >
                Contact Jibens <ArrowUpRight className="size-4" />
              </Link>
            </li>
            <li className="flex flex-wrap gap-4 pt-1">
              <a
                href={`tel:+${JIBENS_WHATSAPP_NUMBER}`}
                className="inline-flex items-center gap-2 text-sm hover:text-brand"
              >
                <Phone className="size-4" /> Call
              </a>
              <a
                href={`https://wa.me/${JIBENS_WHATSAPP_NUMBER}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-sm hover:text-brand"
              >
                <MessageCircle className="size-4" /> WhatsApp
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-background/60">
          <div>© {new Date().getFullYear()} Jibens. All rights reserved.</div>
          <Link to="/admin/login" className="hover:text-primary">
            Admin sign in
          </Link>
        </div>
      </div>
    </footer>
  );
}
