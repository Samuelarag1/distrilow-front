import { useEffect, useRef } from "react";
import useSWR from "swr";
import { Product } from "@/lib/products";
import { backendApi } from "@/lib/backend-api";
import { getApiSession } from "@/lib/api-client";
import { subscribeProductsSync } from "@/lib/products-live-sync";
import type { NormalizedProductsPage } from "@/lib/backend-api";
import type { ProductStatusFilter, ProductsQuery } from "@/lib/api-types";

export type UseProductsArgs = {
  skip?: number;
  take?: number;
  search?: string;
  categoryId?: string | null;
  branchId?: string | null;
  /** Sin valor: solo los activos. */
  status?: ProductStatusFilter;
  sortBy?: ProductsQuery["sortBy"];
  sortOrder?: "asc" | "desc";
  resolveStockFromStocksEndpoint?: boolean;
};

const PRODUCT_SORT_KEYS = new Set<ProductsQuery["sortBy"]>([
  "createdAt",
  "name",
  "sku",
  "price",
  "cost",
  "margin",
]);

export function useProducts(args: UseProductsArgs = {}) {
  const lastSyncAtRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const effectiveBranchId = args.branchId ?? getApiSession().branchId ?? null;
  const requestedSkip = args.skip ?? 0;
  const requestedTake = args.take ?? 20;
  const normalizedSearch = (args.search ?? "").trim();
  const resolveStockFromStocksEndpoint =
    args.resolveStockFromStocksEndpoint ?? true;
  const status = args.status ?? "active";
  const key = effectiveBranchId
    ? ([
        "products",
        requestedSkip,
        requestedTake,
        normalizedSearch,
        args.categoryId ?? "",
        effectiveBranchId,
        args.sortBy ?? "",
        args.sortOrder ?? "asc",
        resolveStockFromStocksEndpoint ? "with-stock-fallback" : "products-only",
        status,
      ] as const)
    : null;

  const normalizedSortBy = PRODUCT_SORT_KEYS.has(args.sortBy)
    ? args.sortBy
    : undefined;

  const { data, error, isLoading, mutate } = useSWR<NormalizedProductsPage>(
    key,
    async () => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      const normalizedQuery = {
        skip: requestedSkip,
        take: requestedTake,
        name: normalizedSearch || undefined,
        q: normalizedSearch || undefined,
        search: normalizedSearch || undefined,
        categoryId: args.categoryId ?? undefined,
        // "active" es lo que el backend hace sin el parámetro.
        status: status === "active" ? undefined : status,
        sortBy: normalizedSortBy,
        sortOrder: args.sortOrder,
      };

      try {
        const page = resolveStockFromStocksEndpoint
          ? await backendApi.productsWithStock(normalizedQuery, effectiveBranchId, {
              signal: controller.signal,
            })
          : await (async () => {
              const payload = await backendApi.products.list(
                normalizedQuery,
                effectiveBranchId,
                {
                  signal: controller.signal,
                }
              );
              const offset = payload.meta.offset ?? requestedSkip;
              const limit = payload.meta.limit ?? requestedTake;
              return {
                items: payload.items,
                total: payload.meta.total,
                skip: offset,
                take: limit,
                nextSkip: payload.meta.hasMore ? offset + limit : null,
                hasMore: payload.meta.hasMore,
              } satisfies NormalizedProductsPage;
            })();

        return {
          ...page,
          items: page.items.map((item) => ({
            ...item,
            price: Number(item.retailPrice ?? item.costPrice ?? 0),
            category: item.categoryId ?? "Sin categoria",
            unit: item.measurementType,
          })) as Product[],
        };
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
      }
    },
    {
      revalidateOnFocus: false,
      dedupingInterval: 15_000,
      refreshInterval: 0,
      refreshWhenHidden: false,
      keepPreviousData: true,
      shouldRetryOnError: false,
    }
  );

  useEffect(() => {
    if (!effectiveBranchId) return;

    return subscribeProductsSync((payload) => {
      if (payload.branchId && payload.branchId !== effectiveBranchId) return;
      const now = Date.now();
      if (now - lastSyncAtRef.current < 700) return;
      lastSyncAtRef.current = now;
      // Revalidate on any products sync event to avoid stale pricing snapshots.
      // Branch-scoped filtering is handled by the query itself (x-branch-id).
      void mutate();
    });
  }, [effectiveBranchId, mutate]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const fallbackPage: NormalizedProductsPage = {
    items: [],
    total: 0,
    skip: requestedSkip,
    take: requestedTake,
    nextSkip: null,
    hasMore: false,
  };

  const pageData = effectiveBranchId ? data ?? fallbackPage : fallbackPage;
  const products = pageData.items as Product[];

  return {
    products,
    total: pageData.total,
    skip: pageData.skip,
    take: pageData.take,
    nextSkip: pageData.nextSkip,
    hasMore: pageData.hasMore,
    isLoading: !!effectiveBranchId && isLoading,
    isError:
      error instanceof DOMException && error.name === "AbortError"
        ? null
        : error,
    mutateProducts: mutate,
  };
}
