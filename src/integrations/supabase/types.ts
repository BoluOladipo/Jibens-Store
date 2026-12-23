export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Table<Row, Insert> = {
  Row: Row;
  Insert: Insert;
  Update: Partial<Insert>;
  Relationships: [];
};

type Product = {
  id: string;
  name: string;
  category: string;
  description: string;
  image_url: string;
  gallery_images: string[];
  active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

type Variant = {
  id: string;
  product_id: string;
  size: string;
  color: string;
  price_ngn: number;
  stock: number;
  active: boolean;
  created_at: string;
  updated_at: string;
};

type Order = {
  id: string;
  order_number: string;
  user_id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  fulfilment: string;
  delivery_location: string;
  items_subtotal_ngn: number;
  order_status: string;
  payment_status: string;
  payment_claimed_at: string | null;
  created_at: string;
  updated_at: string;
};

type OrderItem = {
  id: string;
  order_id: string;
  variant_id: string;
  product_name: string;
  size: string;
  color: string;
  quantity: number;
  unit_price_ngn: number;
  created_at: string;
};

type Profile = {
  user_id: string;
  email: string;
  full_name: string;
  phone: string;
  created_at: string;
  updated_at: string;
};

export type Database = {
  __InternalSupabase: { PostgrestVersion: "17.2" };
  public: {
    Tables: {
      jibens_admins: Table<
        { user_id: string; created_at: string },
        { user_id: string; created_at?: string }
      >;
      jibens_order_items: Table<
        OrderItem,
        Omit<OrderItem, "id" | "created_at"> & { id?: string; created_at?: string }
      >;
      jibens_orders: Table<
        Order,
        Omit<
          Order,
          | "id"
          | "created_at"
          | "updated_at"
          | "items_subtotal_ngn"
          | "order_status"
          | "payment_status"
          | "payment_claimed_at"
        > & {
          id?: string;
          created_at?: string;
          updated_at?: string;
          items_subtotal_ngn?: number;
          order_status?: string;
          payment_status?: string;
          payment_claimed_at?: string | null;
        }
      >;
      jibens_products: Table<
        Product,
        Omit<Product, "id" | "created_at" | "updated_at"> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
        }
      >;
      jibens_profiles: Table<
        Profile,
        Omit<Profile, "created_at" | "updated_at" | "email" | "full_name" | "phone"> & {
          email?: string;
          full_name?: string;
          phone?: string;
          created_at?: string;
          updated_at?: string;
        }
      >;
      jibens_variants: Table<
        Variant,
        Omit<Variant, "id" | "created_at" | "updated_at" | "color" | "stock" | "active"> & {
          id?: string;
          created_at?: string;
          updated_at?: string;
          color?: string;
          stock?: number;
          active?: boolean;
        }
      >;
    };
    Views: Record<string, never>;
    Functions: {
      jibens_has_admin_role: { Args: Record<PropertyKey, never>; Returns: boolean };
      jibens_is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      jibens_claim_payment: { Args: { p_order_id: string }; Returns: undefined };
      jibens_place_order: {
        Args: {
          p_items: Json;
          p_fulfilment: string;
          p_location: string;
          p_customer_name: string;
          p_customer_phone: string;
        };
        Returns: string;
      };
      jibens_remove_product: { Args: { p_product_id: string }; Returns: undefined };
      jibens_save_product: {
        Args: { p_product: Json; p_variants: Json };
        Returns: string;
      };
      jibens_save_product_with_gallery: {
        Args: { p_product: Json; p_variants: Json; p_gallery_images: string[] };
        Returns: string;
      };
      jibens_set_order_status: {
        Args: { p_order_id: string; p_status: string };
        Returns: undefined;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
