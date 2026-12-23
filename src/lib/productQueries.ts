import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { CatalogProduct, Product, ProductVariant } from "@/lib/products";

async function getProducts(activeOnly: boolean): Promise<CatalogProduct[]> {
  let productQuery = supabase.from("jibens_products").select("*").order("sort_order");
  if (activeOnly) productQuery = productQuery.eq("active", true);

  const { data: products, error } = await productQuery;
  if (error) throw error;
  if (!products.length) return [];

  let variantQuery = supabase
    .from("jibens_variants")
    .select("*")
    .in(
      "product_id",
      products.map((product) => product.id),
    )
    .order("price_ngn");
  if (activeOnly) variantQuery = variantQuery.eq("active", true);

  const { data: variants, error: variantsError } = await variantQuery;
  if (variantsError) throw variantsError;

  return (products as Product[]).map((product) => ({
    ...product,
    variants: (variants as ProductVariant[]).filter((variant) => variant.product_id === product.id),
  }));
}

export const productsQueryOptions = () =>
  queryOptions({
    queryKey: ["jibens-products"],
    queryFn: () => getProducts(true),
    staleTime: 60_000,
  });

export const adminProductsQueryOptions = () =>
  queryOptions({
    queryKey: ["admin-jibens-products"],
    queryFn: () => getProducts(false),
    staleTime: 30_000,
  });
