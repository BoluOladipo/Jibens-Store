export const CATEGORY_ORDER = ["Tops", "Trousers", "Up and Down"] as const;
export type Category = (typeof CATEGORY_ORDER)[number];

export interface Product {
  id: string;
  name: string;
  category: string;
  description: string;
  image_url: string;
  gallery_images: string[];
  active: boolean;
  sort_order: number;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  size: string;
  color: string;
  price_ngn: number;
  stock: number;
  active: boolean;
}

export interface CatalogProduct extends Product {
  variants: ProductVariant[];
}

export interface StoreOrder {
  id: string;
  order_number: string;
  user_id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  fulfilment: "Delivery" | "Pickup";
  delivery_location: string;
  items_subtotal_ngn: number;
  order_status: "New" | "Confirmed" | "Delivered" | "Cancelled";
  payment_status: "Awaiting payment" | "Confirmed" | "Cancelled";
  payment_claimed_at?: string | null;
  created_at: string;
}

export interface StoreOrderItem {
  id: string;
  order_id: string;
  variant_id: string;
  product_name: string;
  size: string;
  color: string;
  quantity: number;
  unit_price_ngn: number;
}

export function formatNGN(amount: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amount);
}
