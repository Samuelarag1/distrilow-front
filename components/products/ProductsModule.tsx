import { useCallback, useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ProductDialog } from "@/components/dialogs/product-dialog";
import { useToast } from "@/hooks/use-toast";
import { Product } from "@/lib/products";
import { useProducts } from "@/hooks/useProducts";
import { useProductActions } from "@/components/providers/product-provider";
import { useBranch } from "@/components/providers/business-provider";
import { useDebouncedValue } from "./hooks/useDebouncedValue";
import { useProductSave } from "./hooks/useProductSave";
import { matchProductStockLinkingError } from "./hooks/useProductStockLinking";
import { usePriceEditMode } from "./hooks/usePriceEditMode";
import { PriceEditInput } from "./components/PriceEditInput";
import { PriceEditBar } from "./components/PriceEditBar";
import type { InlinePriceField } from "@/lib/inline-price-edit";
import { DeleteProductDialog } from "./components/DeleteProductDialog";
import {
  ProductMobileCard,
  type ProductMarginView,
} from "./components/ProductMobileCard";
import {
  FilterField,
  FiltersBar,
  SortSelect,
  filterSelectClassName,
  type ActiveFilter,
} from "@/components/common/filters-bar";
import { useIsMobile } from "@/hooks/use-mobile";
import { swrFetcher } from "@/lib/swr-fetcher";
import { backendApi } from "@/lib/backend-api";
import { getUserFacingErrorMessage } from "@/lib/user-feedback";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type {
  ProductPriceCostHistoryRow,
  ProductStatusFilter,
  ProductsQuery,
} from "@/lib/api-types";
import { Loader2, Pencil, Printer } from "lucide-react";

type Category = {
  id: string;
  name: string;
  isActive?: boolean;
};

type SortKey = "name" | "cost" | "margin";
type SortOrder = "asc" | "desc";

// El orden lo hace el backend sobre todos los productos; antes "Costo" y
// "Margen" pedían orden por precio y reordenaban solo los 20 de la página.
const API_SORT_BY: Record<SortKey, NonNullable<ProductsQuery["sortBy"]>> = {
  name: "name",
  cost: "cost",
  margin: "margin",
};

const STATUS_OPTIONS: Array<{ value: ProductStatusFilter; label: string }> = [
  { value: "active", label: "Activos" },
  { value: "inactive", label: "Inactivos" },
  { value: "all", label: "Activos e inactivos" },
];

const SORT_OPTIONS: Array<{ key: SortKey; asc: string; desc: string }> = [
  { key: "name", asc: "Nombre (A a Z)", desc: "Nombre (Z a A)" },
  { key: "cost", asc: "Costo (menor a mayor)", desc: "Costo (mayor a menor)" },
  {
    key: "margin",
    asc: "Margen (menor a mayor)",
    desc: "Margen (mayor a menor)",
  },
];

const PAGE_SIZE = 20;
const HISTORY_PAGE_SIZE = 20;
const PRINT_PAGE_SIZE = 200;
const RETAIL_MARGIN_GOOD_THRESHOLD = 30;
const WHOLESALE_MARGIN_GOOD_THRESHOLD = 20;

function formatMoney(value: number) {
  return Number(value ?? 0).toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
  });
}

function getMarginPercentForPrice(costPrice: unknown, sellPrice: unknown) {
  const cost = Number(costPrice ?? 0);
  const sell = Number(sellPrice ?? 0);
  if (cost <= 0) return 0;
  return ((sell - cost) / cost) * 100;
}

function getRetailMarginPercent(product: Product) {
  return getMarginPercentForPrice(product.costPrice, product.retailPrice);
}

function getWholesaleMarginPercent(product: Product) {
  return getMarginPercentForPrice(product.costPrice, product.wholesalePrice);
}

function hasSameRetailAndWholesalePrice(product: Product) {
  return Number(product.retailPrice ?? 0) === Number(product.wholesalePrice ?? 0);
}

function resolveStockMode(product: Product) {
  const productId = String(product.id ?? "").trim();
  const baseProductId = String(
    (product as any).stockBaseProductId ?? product.id ?? ""
  ).trim();
  if (
    product.trackStock !== false &&
    productId &&
    baseProductId &&
    baseProductId !== productId
  ) {
    return "shared" as const;
  }
  return "own" as const;
}

function resolveStockConsumptionLabel(product: Product) {
  if (product.trackStock === false) return null;
  const qtyRaw = Number((product as any).stockConsumptionQuantity ?? 1);
  const qty = Number.isFinite(qtyRaw) && qtyRaw > 0 ? qtyRaw : 1;
  const unit = String(
    (product as any).stockBaseUnit ?? product.measurementType ?? "unit"
  );
  // return `Consume ${qty} ${unit}/venta`;
}

function escapeHtml(value: unknown) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function printTableDocument(input: {
  title: string;
  subtitle: string;
  headers: string[];
  rows: Array<Array<string | number>>;
}) {
  const popup = window.open("", "_blank", "width=1280,height=900");
  if (!popup) return false;

  const headersHtml = input.headers
    .map((header) => `<th>${escapeHtml(header)}</th>`)
    .join("");
  const rowsHtml = input.rows
    .map((row) => {
      const cells = row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("");
      return `<tr>${cells}</tr>`;
    })
    .join("");

  popup.document.write(`
    <html>
      <head>
        <title>${escapeHtml(input.title)}</title>
        <style>
          body { font-family: "Segoe UI", Arial, sans-serif; margin: 24px; color: #0f172a; }
          h1 { margin: 0; font-size: 22px; }
          p { margin: 4px 0 14px 0; color: #475569; font-size: 12px; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          th, td { border: 1px solid #cbd5e1; padding: 7px; text-align: left; }
          thead { background: #f1f5f9; }
          tr:nth-child(even) { background: #f8fafc; }
          .meta { margin-top: 12px; font-size: 11px; color: #64748b; }
        </style>
      </head>
      <body>
        <h1>${escapeHtml(input.title)}</h1>
        <p>${escapeHtml(input.subtitle)}</p>
        <table>
          <thead><tr>${headersHtml}</tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <div class="meta">Generado: ${escapeHtml(new Date().toLocaleString())}</div>
      </body>
    </html>
  `);
  popup.document.close();
  popup.focus();
  popup.print();
  return true;
}

export function ProductsModule() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { addProduct, updateProduct, removeProduct } = useProductActions();
  const { activeBranchId } = useBranch();
  const { toast } = useToast();

  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebouncedValue(searchQuery, 350);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [statusFilter, setStatusFilter] =
    useState<ProductStatusFilter>("active");
  const [reactivatingId, setReactivatingId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortOrder, setSortOrder] = useState<SortOrder>("asc");
  const [activeTab, setActiveTab] = useState("catalog");

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productToDelete, setProductToDelete] = useState<string | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const [pendingPage, setPendingPage] = useState(1);
  const [pendingRows, setPendingRows] = useState<Product[]>([]);
  const [pendingTotal, setPendingTotal] = useState(0);
  const [isLoadingPending, setIsLoadingPending] = useState(false);

  const [historyPage, setHistoryPage] = useState(1);
  const [historyRows, setHistoryRows] = useState<ProductPriceCostHistoryRow[]>(
    []
  );
  const [historyTotal, setHistoryTotal] = useState(0);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  const { products, total, take, hasMore, isLoading, isError, mutateProducts } =
    useProducts({
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      search: debouncedSearch,
      categoryId: selectedCategory === "all" ? null : selectedCategory,
      branchId: activeBranchId ?? null,
      status: statusFilter,
      sortBy: API_SORT_BY[sortKey],
      sortOrder,
      resolveStockFromStocksEndpoint: false,
    });

  const { data: categoriesData } = useSWR<Category[]>(
    "/categories",
    swrFetcher
  );

  const categories = useMemo(
    () =>
      (categoriesData ?? [])
        .filter((category) => Boolean(category?.id) && Boolean(category?.name))
        .map((category) => ({
          value: category.id,
          label: category.name,
        }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [categoriesData]
  );

  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((category) => map.set(category.value, category.label));
    return map;
  }, [categories]);

  const loadPending = useCallback(async () => {
    if (!activeBranchId) {
      setPendingRows([]);
      setPendingTotal(0);
      return;
    }
    try {
      setIsLoadingPending(true);
      const payload = await backendApi.products.reviewPending(
        {
          skip: (pendingPage - 1) * 20,
          take: 20,
        },
        activeBranchId
      );
      setPendingRows(payload.items as Product[]);
      setPendingTotal(payload.meta.total);
    } finally {
      setIsLoadingPending(false);
    }
  }, [activeBranchId, pendingPage]);

  const loadHistory = useCallback(async () => {
    if (!activeBranchId) {
      setHistoryRows([]);
      setHistoryTotal(0);
      return;
    }
    try {
      setIsLoadingHistory(true);
      const payload = await backendApi.products.priceHistory(
        {
          skip: (historyPage - 1) * HISTORY_PAGE_SIZE,
          take: HISTORY_PAGE_SIZE,
        },
        activeBranchId
      );
      setHistoryRows(payload.items);
      setHistoryTotal(payload.meta.total);
    } finally {
      setIsLoadingHistory(false);
    }
  }, [activeBranchId, historyPage]);

  useEffect(() => {
    if (activeTab === "pending") void loadPending();
  }, [activeTab, loadPending]);

  useEffect(() => {
    if (activeTab === "history") void loadHistory();
  }, [activeTab, loadHistory]);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, selectedCategory, statusFilter, activeBranchId]);

  useEffect(() => {
    const shouldOpenCreate = searchParams.get("create");
    if (shouldOpenCreate !== "1") return;
    if (!activeBranchId) return;
    setEditingProduct(null);
    setIsDialogOpen(true);
    router.replace("/products");
  }, [searchParams, activeBranchId, router]);

  const handleCreate = () => {
    setEditingProduct(null);
    setIsDialogOpen(true);
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setIsDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!productToDelete) return;
    try {
      const outcome = await removeProduct(productToDelete);
      await mutateProducts();
      toast(
        outcome === "deactivated"
          ? {
              title: "Producto desactivado",
              description:
                'Ya tenía ventas, movimientos o stock, así que no se borró: dejó de aparecer en la caja y lo podés reactivar desde "Inactivos".',
            }
          : {
              title: "Producto eliminado",
              description: "El producto ha sido eliminado correctamente.",
            }
      );
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "No pudimos eliminar el producto",
        description: getUserFacingErrorMessage(
          error,
          "Intenta nuevamente en unos segundos."
        ),
      });
    } finally {
      setIsDeleteDialogOpen(false);
      setProductToDelete(null);
    }
  };

  // Reactivar no pasa por el formulario: solo cambia el estado, así no exige
  // completar datos (por ejemplo, un costo en $0) para volver a vender.
  const handleReactivate = async (product: Product) => {
    setReactivatingId(product.id);
    try {
      await updateProduct(product.id, { isActive: true });
      await mutateProducts();
      toast({
        title: "Producto reactivado",
        description: `"${product.name}" vuelve a aparecer en la caja.`,
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "No pudimos reactivar el producto",
        // Por ejemplo, si descuenta stock de un producto base inactivo.
        description:
          matchProductStockLinkingError(error) ??
          getUserFacingErrorMessage(error, "Intenta nuevamente en unos segundos."),
      });
    } finally {
      setReactivatingId(null);
    }
  };

  const handleResolvePendingFlags = async (product: Product) => {
    try {
      await backendApi.products.updateReviewFlags(product.id, {
        priceReviewPending: false,
        costReviewPending: false,
      });
      toast({
        title: "Revision actualizada",
        description: "Se marcaron las revisiones como resueltas.",
      });
      await Promise.all([loadPending(), mutateProducts()]);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "No se pudo actualizar",
        description: getUserFacingErrorMessage(
          error,
          "Intenta nuevamente en unos segundos."
        ),
      });
    }
  };

  const handlePrintCurrentTable = useCallback(async () => {
    if (!activeBranchId) {
      toast({
        variant: "destructive",
        title: "Sucursal requerida",
        description: "Selecciona una sucursal para imprimir.",
      });
      return;
    }

    const fetchAllCatalogRows = async () => {
      const rows: Product[] = [];
      let skip = 0;

      while (true) {
        const payload = await backendApi.products.list(
          {
            skip,
            take: PRINT_PAGE_SIZE,
            search: debouncedSearch || undefined,
            categoryId: selectedCategory === "all" ? undefined : selectedCategory,
            status: statusFilter === "active" ? undefined : statusFilter,
            sortBy: API_SORT_BY[sortKey],
            sortOrder,
          },
          activeBranchId
        );
        rows.push(...(payload.items as Product[]));
        if (!payload.meta.hasMore || payload.items.length === 0) break;
        const nextOffset =
          Number(payload.meta.offset ?? skip) +
          Number(payload.meta.limit ?? PRINT_PAGE_SIZE);
        if (nextOffset <= skip) break;
        skip = nextOffset;
      }

      return rows;
    };

    const fetchAllPendingRows = async () => {
      const rows: Product[] = [];
      let skip = 0;

      while (true) {
        const payload = await backendApi.products.reviewPending(
          {
            skip,
            take: PRINT_PAGE_SIZE,
          },
          activeBranchId
        );
        rows.push(...(payload.items as Product[]));
        if (!payload.meta.hasMore || payload.items.length === 0) break;
        const nextOffset =
          Number(payload.meta.offset ?? skip) +
          Number(payload.meta.limit ?? PRINT_PAGE_SIZE);
        if (nextOffset <= skip) break;
        skip = nextOffset;
      }

      return rows;
    };

    const fetchAllHistoryRows = async () => {
      const rows: ProductPriceCostHistoryRow[] = [];
      let skip = 0;

      while (true) {
        const payload = await backendApi.products.priceHistory(
          {
            skip,
            take: PRINT_PAGE_SIZE,
          },
          activeBranchId
        );
        rows.push(...payload.items);
        if (!payload.meta.hasMore || payload.items.length === 0) break;
        const nextOffset =
          Number(payload.meta.offset ?? skip) +
          Number(payload.meta.limit ?? PRINT_PAGE_SIZE);
        if (nextOffset <= skip) break;
        skip = nextOffset;
      }

      return rows;
    };

    try {
      setIsPrinting(true);

      if (activeTab === "catalog") {
        const rows = await fetchAllCatalogRows();
        const didOpen = printTableDocument({
          title: "Catalogo de productos",
          subtitle: `Sucursal ${activeBranchId} | Registros: ${rows.length}`,
          headers: [
            "PLU",
            "Nombre",
            "Categoria",
            "Costo",
            "Minorista",
            "Margen Minorista (markup)",
            "Mayorista",
            "Margen Mayorista (markup)",
            "Pendiente",
          ],
          rows: rows.map((product) => {
            const retailMargin = getRetailMarginPercent(product);
            const wholesaleMargin = getWholesaleMarginPercent(product);
            const sameRetailAndWholesalePrice =
              hasSameRetailAndWholesalePrice(product);
            return [
              product.pluCode ?? "-",
              product.name,
              product.categoryId
                ? categoryMap.get(product.categoryId) ?? product.categoryId
                : "-",
              formatMoney(Number(product.costPrice ?? 0)),
              formatMoney(Number(product.retailPrice ?? 0)),
              sameRetailAndWholesalePrice ? "-" : `${retailMargin.toFixed(2)}%`,
              formatMoney(Number(product.wholesalePrice ?? 0)),
              `${wholesaleMargin.toFixed(2)}%`,
              product.priceReviewPending || product.costReviewPending
                ? [
                    product.priceReviewPending ? "Precio" : "",
                    product.costReviewPending ? "Costo" : "",
                  ]
                    .filter(Boolean)
                    .join(" / ")
                : "-",
            ];
          }),
        });
        if (!didOpen) {
          toast({
            variant: "destructive",
            title: "Ventana bloqueada",
            description: "Habilita popups para imprimir.",
          });
        }
        return;
      }

      if (activeTab === "pending") {
        const rows = await fetchAllPendingRows();
        const didOpen = printTableDocument({
          title: "Productos pendientes de revision",
          subtitle: `Sucursal ${activeBranchId} | Registros: ${rows.length}`,
          headers: ["Producto", "SKU", "PLU", "Pendiente"],
          rows: rows.map((product) => [
            product.name,
            product.sku,
            product.pluCode ?? "-",
            [
              product.priceReviewPending ? "Precio" : "",
              product.costReviewPending ? "Costo" : "",
            ]
              .filter(Boolean)
              .join(" / ") || "-",
          ]),
        });
        if (!didOpen) {
          toast({
            variant: "destructive",
            title: "Ventana bloqueada",
            description: "Habilita popups para imprimir.",
          });
        }
        return;
      }

      const rows = await fetchAllHistoryRows();
      const didOpen = printTableDocument({
        title: "Historial de precio y costo",
        subtitle: `Sucursal ${activeBranchId} | Registros: ${rows.length}`,
        headers: [
          "Fecha",
          "Producto",
          "Costo (antes)",
          "Costo (despues)",
          "Minorista (antes)",
          "Minorista (despues)",
          "Mayorista (antes)",
          "Mayorista (despues)",
        ],
        rows: rows.map((row) => [
          row.createdAt ? new Date(row.createdAt).toLocaleString() : "-",
          row.name ?? row.product?.name ?? "Producto eliminado",
          formatMoney(Number(row.oldCostPrice ?? 0)),
          formatMoney(Number(row.newCostPrice ?? 0)),
          formatMoney(Number(row.oldRetailPrice ?? 0)),
          formatMoney(Number(row.newRetailPrice ?? 0)),
          formatMoney(Number(row.oldWholesalePrice ?? 0)),
          formatMoney(Number(row.newWholesalePrice ?? 0)),
        ]),
      });
      if (!didOpen) {
        toast({
          variant: "destructive",
          title: "Ventana bloqueada",
          description: "Habilita popups para imprimir.",
        });
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "No se pudo imprimir",
        description: getUserFacingErrorMessage(
          error,
          "Intenta nuevamente y revisa si el navegador bloqueo la ventana de impresion."
        ),
      });
    } finally {
      setIsPrinting(false);
    }
  }, [
    activeBranchId,
    activeTab,
    categoryMap,
    debouncedSearch,
    selectedCategory,
    sortKey,
    sortOrder,
    statusFilter,
    toast,
  ]);

  const { isSaving, handleSave } = useProductSave({
    editingProduct,
    activeBranchId,
    addProduct,
    updateProduct,
    mutate: mutateProducts,
    onCloseDialog: () => setIsDialogOpen(false),
    onClearEditing: () => setEditingProduct(null),
  });

  const priceEdit = usePriceEditMode({ products, mutateProducts });
  // Tabla o tarjetas se elige en JS (no con CSS): en "Editar precios" cada
  // casillero se registra para que Enter baje al siguiente, y si estuvieran
  // los dos dibujados se registraría dos veces.
  const isMobile = useIsMobile();

  // Lo que se ve como etiqueta con X en el celular. "Activos" es el estado
  // de siempre, así que no cuenta como filtro.
  const activeFilters: ActiveFilter[] = [];
  if (selectedCategory !== "all") {
    activeFilters.push({
      key: "category",
      label: categoryMap.get(selectedCategory) ?? "Categoría",
      onRemove: () => setSelectedCategory("all"),
    });
  }
  if (statusFilter !== "active") {
    activeFilters.push({
      key: "status",
      label:
        STATUS_OPTIONS.find((option) => option.value === statusFilter)
          ?.label ?? "Estado",
      onRemove: () => setStatusFilter("active"),
    });
  }

  // Con lo que se está tipeando: el margen se ve antes de guardar.
  const getMarginView = (product: Product): ProductMarginView => {
    const preview = priceEdit.previewOf(product);
    const retailMargin = getRetailMarginPercent(preview);
    const wholesaleMargin = getWholesaleMarginPercent(preview);
    const sameRetailAndWholesalePrice = hasSameRetailAndWholesalePrice(preview);
    return {
      retailMargin,
      wholesaleMargin,
      sameRetailAndWholesalePrice,
      lowRetailMargin:
        !sameRetailAndWholesalePrice &&
        retailMargin < RETAIL_MARGIN_GOOD_THRESHOLD,
      lowWholesaleMargin: wholesaleMargin < WHOLESALE_MARGIN_GOOD_THRESHOLD,
    };
  };

  // Fuera del modo "Editar precios", el monto; adentro, un casillero.
  const renderPriceCell = (
    product: Product,
    field: InlinePriceField,
    label: string
  ) => {
    if (!priceEdit.isEditing) return formatMoney(Number(product[field] ?? 0));
    return (
      <PriceEditInput
        label={`${label} de ${product.name}`}
        value={priceEdit.textOf(product, field)}
        status={priceEdit.cellStatus(product, field)}
        saveError={priceEdit.saveErrorOf(product.id)}
        disabled={priceEdit.isSaving}
        onElement={priceEdit.registerInput(product.id, field)}
        onChange={(text) => priceEdit.setText(product, field, text)}
        onKeyDown={priceEdit.onKeyDown(product, field)}
      />
    );
  };

  const resolvedPageSize = Math.max(1, Number(take ?? PAGE_SIZE) || PAGE_SIZE);
  const totalPages = Math.max(1, Math.ceil(total / resolvedPageSize));
  const currentPageSafe = Math.min(currentPage, totalPages);
  const showingFrom =
    total === 0 ? 0 : (currentPageSafe - 1) * resolvedPageSize + 1;
  const showingTo =
    total === 0 ? 0 : Math.min(currentPageSafe * resolvedPageSize, total);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Productos
          </h1>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <Button
            variant="outline"
            onClick={() => void handlePrintCurrentTable()}
            disabled={!activeBranchId || isPrinting}
          >
            {isPrinting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Printer className="mr-2 h-4 w-4" />
            )}
            Imprimir tabla
          </Button>
          <Button onClick={handleCreate} disabled={!activeBranchId || isPrinting}>
            Nuevo producto
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        {/* En el celular, nombres cortos para que las tres entren sin pisarse. */}
        <TabsList className="grid h-auto w-full grid-cols-3">
          <TabsTrigger value="catalog" className="px-2">
            Catálogo
          </TabsTrigger>
          <TabsTrigger value="pending" className="px-2">
            <span className="sm:hidden">Pendientes</span>
            <span className="hidden sm:inline">Pendientes de revisión</span>
          </TabsTrigger>
          <TabsTrigger value="history" className="px-2">
            <span className="sm:hidden">Historial</span>
            <span className="hidden sm:inline">Historial precio/costo</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="catalog" className="space-y-4">
          <Card>
            <CardHeader className="space-y-4">
              <FiltersBar
                search={
                  <Input
                    placeholder="Buscar por nombre, sku o codigo..."
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                  />
                }
                filters={
                  <>
                    <FilterField label="Categoría" className="md:w-52">
                      <select
                        value={selectedCategory}
                        onChange={(event) =>
                          setSelectedCategory(event.target.value)
                        }
                        className={filterSelectClassName}
                      >
                        <option value="all">Todas las categorias</option>
                        {categories.map((category) => (
                          <option key={category.value} value={category.value}>
                            {category.label}
                          </option>
                        ))}
                      </select>
                    </FilterField>
                    <FilterField label="Estado del producto" className="md:w-48">
                      <select
                        value={statusFilter}
                        onChange={(event) =>
                          setStatusFilter(
                            event.target.value as ProductStatusFilter
                          )
                        }
                        className={filterSelectClassName}
                      >
                        {STATUS_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </FilterField>
                  </>
                }
                mobileFilters={
                  <SortSelect
                    sortKey={sortKey}
                    sortOrder={sortOrder}
                    options={SORT_OPTIONS}
                    onChange={(key, order) => {
                      setSortKey(key);
                      setSortOrder(order);
                    }}
                  />
                }
                activeFilters={activeFilters}
                onClearAll={() => {
                  setSelectedCategory("all");
                  setStatusFilter("active");
                }}
              />

              <div className="flex flex-wrap items-center gap-2">
                {/* En el celular el orden está en el panel de Filtros. */}
                <Label className="hidden text-xs text-muted-foreground md:block">
                  Ordenar:
                </Label>
                {(
                  [
                    ["name", "Nombre"],
                    ["cost", "Costo"],
                    ["margin", "Margen"],
                  ] as Array<[SortKey, string]>
                ).map(([key, label]) => (
                  <Button
                    key={key}
                    size="sm"
                    className="hidden md:inline-flex"
                    variant={sortKey === key ? "default" : "outline"}
                    onClick={() => {
                      if (sortKey === key) {
                        setSortOrder((prev) =>
                          prev === "asc" ? "desc" : "asc"
                        );
                      } else {
                        setSortKey(key);
                        setSortOrder("asc");
                      }
                    }}
                  >
                    {label}
                  </Button>
                ))}
                {!priceEdit.isEditing && (
                  <Button
                    size="sm"
                    className="w-full md:ml-auto md:w-auto"
                    onClick={priceEdit.start}
                    disabled={!activeBranchId}
                  >
                    <Pencil className="mr-2 h-4 w-4" />
                    Editar precios
                  </Button>
                )}
              </div>

              {priceEdit.isEditing && (
                <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm dark:border-amber-800 dark:bg-amber-950">
                  <strong>Estás editando precios.</strong> El costo, el
                  minorista y el mayorista de cada producto son casilleros:
                  cambiá los que quieras (el margen se recalcula al escribir) y
                  apretá &quot;Guardar cambios&quot; abajo. Los cambios se
                  conservan si pasás de página o buscás otro producto.
                </p>
              )}

              {isError && (
                <p className="text-sm text-destructive">
                  Error al cargar productos:{" "}
                  {String((isError as any)?.message ?? isError)}
                </p>
              )}
            </CardHeader>
            <CardContent>
              {isMobile ? (
                <div className="space-y-3">
                  {isLoading ? (
                    <p className="p-6 text-center text-sm text-muted-foreground">
                      Cargando productos...
                    </p>
                  ) : products.length === 0 ? (
                    <p className="p-6 text-center text-sm text-muted-foreground">
                      Sin productos para los filtros seleccionados.
                    </p>
                  ) : (
                    products.map((product) => (
                      <ProductMobileCard
                        key={product.id}
                        product={product}
                        categoryLabel={
                          product.categoryId
                            ? categoryMap.get(product.categoryId) ??
                              product.categoryId
                            : "Sin categoría"
                        }
                        stockLabel={
                          product.trackStock !== false
                            ? resolveStockMode(product) === "shared"
                              ? "Stock compartido"
                              : "Stock propio"
                            : null
                        }
                        stockConsumptionLabel={
                          product.trackStock !== false
                            ? resolveStockConsumptionLabel(product)
                            : null
                        }
                        margins={getMarginView(product)}
                        renderPrice={(field, label) =>
                          renderPriceCell(product, field, label)
                        }
                        isEditingPrices={priceEdit.isEditing}
                        isReactivating={reactivatingId === product.id}
                        onReactivate={() => void handleReactivate(product)}
                        onEdit={() => handleEdit(product)}
                        onDelete={() => {
                          setProductToDelete(product.id);
                          setIsDeleteDialogOpen(true);
                        }}
                      />
                    ))
                  )}
                </div>
              ) : (
              <div className="overflow-auto rounded-md border">
                <table className="w-full min-w-[1100px] border-collapse">
                  <thead className="bg-muted/40">
                    <tr>
                      {/* <th className="p-2 text-left text-xs font-semibold border-r">SKU</th> */}
                      <th className="p-2 text-left text-xs font-semibold border-r">
                        PLU
                      </th>
                      <th className="p-2 text-left text-xs font-semibold border-r">
                        Nombre
                      </th>
                      <th className="p-2 text-left text-xs font-semibold border-r">
                        Categoria
                      </th>
                      {/* <th className="p-2 text-center text-xs font-semibold border-r">Pesable</th> */}
                      <th className="p-2 text-right text-xs font-semibold border-r">
                        Costo
                      </th>
                      <th className="p-2 text-right text-xs font-semibold border-r">
                        Minorista
                      </th>
                      <th className="p-2 text-right text-xs font-semibold border-r">
                        Margen Minorista
                        <span className="block text-[10px] font-normal text-muted-foreground">(markup)</span>
                      </th>
                      <th className="p-2 text-right text-xs font-semibold border-r">
                        Mayorista
                      </th>
                      <th className="p-2 text-right text-xs font-semibold border-r">
                        Margen Mayorista
                        <span className="block text-[10px] font-normal text-muted-foreground">(markup)</span>
                      </th>
                      <th className="p-2 text-center text-xs font-semibold border-r">
                        Pendiente
                      </th>
                      <th className="p-2 text-center text-xs font-semibold">
                        Acciones
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoading ? (
                      <tr>
                        <td
                          colSpan={10}
                          className="p-6 text-center text-sm text-muted-foreground"
                        >
                          Cargando productos...
                        </td>
                      </tr>
                    ) : products.length === 0 ? (
                      <tr>
                        <td
                          colSpan={10}
                          className="p-6 text-center text-sm text-muted-foreground"
                        >
                          Sin productos para los filtros seleccionados.
                        </td>
                      </tr>
                    ) : (
                      products.map((product) => {
                        const isInactive = product.isActive === false;
                        const {
                          retailMargin,
                          wholesaleMargin,
                          sameRetailAndWholesalePrice,
                          lowRetailMargin,
                          lowWholesaleMargin,
                        } = getMarginView(product);
                        return (
                          <tr
                            key={product.id}
                            className={`border-t hover:bg-muted/20 ${
                              isInactive ? "text-muted-foreground" : ""
                            }`}
                          >
                            <td className="p-2 text-xs border-r">
                              {product.pluCode ?? "-"}
                            </td>
                            <td className="p-2 text-sm border-r font-medium">
                              <div className="flex flex-col gap-1">
                                <span>{product.name}</span>
                                {(product.trackStock !== false || isInactive) && (
                                  <div className="flex flex-wrap items-center gap-1">
                                    {isInactive && (
                                      <Badge
                                        variant="destructive"
                                        className="text-[10px] font-semibold py-0 px-2"
                                      >
                                        Inactivo
                                      </Badge>
                                    )}
                                    {product.trackStock !== false && (
                                      <>
                                        <Badge
                                          variant="outline"
                                          className="text-[10px] font-semibold py-0 px-2"
                                        >
                                          {resolveStockMode(product) === "shared"
                                            ? "Stock compartido"
                                            : "Stock propio"}
                                        </Badge>
                                        <span className="text-[10px] text-muted-foreground">
                                          {resolveStockConsumptionLabel(product)}
                                        </span>
                                      </>
                                    )}
                                  </div>
                                )}
                              </div>
                            </td>
                            <td className="p-2 text-xs border-r">
                              {product.categoryId
                                ? categoryMap.get(product.categoryId) ??
                                  product.categoryId
                                : "-"}
                            </td>
                            <td className="p-2 text-right text-xs border-r">
                              {renderPriceCell(product, "costPrice", "costo")}
                            </td>
                            <td className="p-2 text-right text-xs border-r">
                              {renderPriceCell(product, "retailPrice", "precio minorista")}
                            </td>
                            <td
                              className={`p-2 text-right text-xs border-r font-semibold ${
                                sameRetailAndWholesalePrice
                                  ? "text-muted-foreground"
                                  : lowRetailMargin
                                    ? "text-red-600"
                                    : "text-emerald-600"
                              }`}
                            >
                              {sameRetailAndWholesalePrice
                                ? "-"
                                : `${retailMargin.toFixed(2)}%`}
                            </td>
                            <td className="p-2 text-right text-xs border-r">
                              {renderPriceCell(product, "wholesalePrice", "precio mayorista")}
                            </td>
                            <td
                              className={`p-2 text-right text-xs border-r font-semibold ${
                                lowWholesaleMargin ? "text-red-600" : "text-emerald-600"
                              }`}
                            >
                              {wholesaleMargin.toFixed(2)}%
                            </td>
                            <td className="p-2 text-center text-xs border-r">
                              <div className="flex items-center justify-center gap-1">
                                {product.priceReviewPending && (
                                  <Badge variant="secondary">Precio</Badge>
                                )}
                                {product.costReviewPending && (
                                  <Badge variant="secondary">Costo</Badge>
                                )}
                                {!product.priceReviewPending &&
                                  !product.costReviewPending && (
                                    <span className="text-muted-foreground">
                                      -
                                    </span>
                                  )}
                              </div>
                            </td>
                            <td className="p-2 text-center text-xs">
                              <div className="flex justify-center gap-2">
                                {isInactive && (
                                  <Button
                                    size="sm"
                                    onClick={() => void handleReactivate(product)}
                                    disabled={
                                      priceEdit.isEditing ||
                                      reactivatingId === product.id
                                    }
                                  >
                                    {reactivatingId === product.id
                                      ? "Reactivando..."
                                      : "Reactivar"}
                                  </Button>
                                )}
                                {/* Deshabilitados mientras se editan precios:
                                    Tab pasa de casillero en casillero. */}
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleEdit(product)}
                                  disabled={priceEdit.isEditing}
                                >
                                  Editar
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setProductToDelete(product.id);
                                    setIsDeleteDialogOpen(true);
                                  }}
                                  disabled={priceEdit.isEditing}
                                >
                                  Eliminar
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              )}

              {!!activeBranchId && !isLoading && total > 0 && (
                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-muted-foreground">
                    Mostrando {showingFrom}-{showingTo} de {total} productos
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setCurrentPage((prev) => Math.max(1, prev - 1))
                      }
                      disabled={currentPageSafe <= 1}
                    >
                      Anterior
                    </Button>
                    <span className="text-xs text-muted-foreground">
                      Pagina {currentPageSafe} de {totalPages}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                      }
                      disabled={!hasMore || currentPageSafe >= totalPages}
                    >
                      Siguiente
                    </Button>
                  </div>
                </div>
              )}

              {priceEdit.isEditing && (
                <PriceEditBar
                  pendingCount={priceEdit.pendingCount}
                  offScreenCount={priceEdit.offScreenCount}
                  invalidCount={priceEdit.invalidCount}
                  hasUnsaved={priceEdit.hasUnsaved}
                  isSaving={priceEdit.isSaving}
                  progress={priceEdit.progress}
                  onSave={() => void priceEdit.save()}
                  onDiscard={priceEdit.discard}
                  onFinish={priceEdit.finish}
                />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pending">
          <Card>
            <CardHeader>
              <p className="text-sm text-muted-foreground">
                Productos con bandera de revision pendiente.
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 md:hidden">
                {isLoadingPending ? (
                  <p className="p-6 text-center text-sm text-muted-foreground">
                    Cargando pendientes...
                  </p>
                ) : pendingRows.length === 0 ? (
                  <p className="p-6 text-center text-sm text-muted-foreground">
                    No hay productos pendientes.
                  </p>
                ) : (
                  pendingRows.map((product) => (
                    <div key={product.id} className="rounded-lg border p-3">
                      <p className="break-words font-semibold leading-tight">
                        {product.name}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        SKU <span className="font-mono">{product.sku}</span>
                        {product.pluCode ? ` · PLU ${product.pluCode}` : ""}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {product.priceReviewPending && (
                          <Badge variant="secondary">Revisar precio</Badge>
                        )}
                        {product.costReviewPending && (
                          <Badge variant="secondary">Revisar costo</Badge>
                        )}
                      </div>
                      <div className="mt-3 flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1"
                          onClick={() => handleEdit(product)}
                        >
                          Editar
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1"
                          onClick={() => handleResolvePendingFlags(product)}
                        >
                          Marcar revisado
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="hidden rounded-md border overflow-auto md:block">
                <table className="w-full min-w-[720px]">
                  <thead className="bg-muted/40">
                    <tr>
                      <th className="p-2 text-left text-xs font-semibold">
                        Producto
                      </th>
                      <th className="p-2 text-left text-xs font-semibold">
                        SKU
                      </th>
                      <th className="p-2 text-left text-xs font-semibold">
                        PLU
                      </th>
                      <th className="p-2 text-left text-xs font-semibold">
                        Pendiente
                      </th>
                      <th className="p-2 text-right text-xs font-semibold">
                        Acciones
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoadingPending ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="p-6 text-center text-sm text-muted-foreground"
                        >
                          Cargando pendientes...
                        </td>
                      </tr>
                    ) : pendingRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="p-6 text-center text-sm text-muted-foreground"
                        >
                          No hay productos pendientes.
                        </td>
                      </tr>
                    ) : (
                      pendingRows.map((product) => (
                        <tr key={product.id} className="border-t">
                          <td className="p-2 text-sm font-medium">
                            {product.name}
                          </td>
                          <td className="p-2 text-xs font-mono">
                            {product.sku}
                          </td>
                          <td className="p-2 text-xs">
                            {product.pluCode ?? "-"}
                          </td>
                          <td className="p-2 text-xs">
                            <div className="flex gap-1">
                              {product.priceReviewPending && (
                                <Badge variant="secondary">Precio</Badge>
                              )}
                              {product.costReviewPending && (
                                <Badge variant="secondary">Costo</Badge>
                              )}
                            </div>
                          </td>
                          <td className="p-2 text-right">
                            <div className="flex justify-end gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleEdit(product)}
                              >
                                Editar
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleResolvePendingFlags(product)}
                              >
                                Marcar revisado
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {!isLoadingPending && pendingTotal > 0 && (
                <div className="mt-4 flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">
                    {pendingTotal} registros
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setPendingPage((prev) => Math.max(1, prev - 1))
                      }
                      disabled={pendingPage <= 1}
                    >
                      Anterior
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setPendingPage((prev) => prev + 1)}
                      disabled={pendingPage * 20 >= pendingTotal}
                    >
                      Siguiente
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <p className="text-sm text-muted-foreground">
                Historial de cambios de precio y costo.
              </p>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 md:hidden">
                {isLoadingHistory ? (
                  <p className="p-6 text-center text-sm text-muted-foreground">
                    Cargando historial...
                  </p>
                ) : historyRows.length === 0 ? (
                  <p className="p-6 text-center text-sm text-muted-foreground">
                    Sin historial de cambios.
                  </p>
                ) : (
                  historyRows.map((row) => (
                    <div key={row.id} className="rounded-lg border p-3">
                      <p className="break-words font-semibold leading-tight">
                        {row.name ?? row.product?.name ?? "Producto eliminado"}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {row.createdAt
                          ? new Date(row.createdAt).toLocaleString()
                          : "-"}
                      </p>
                      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
                        {(
                          [
                            ["Costo", row.oldCostPrice, row.newCostPrice],
                            ["Minorista", row.oldRetailPrice, row.newRetailPrice],
                            [
                              "Mayorista",
                              row.oldWholesalePrice,
                              row.newWholesalePrice,
                            ],
                          ] as const
                        ).map(([label, before, after]) => (
                          <div key={label} className="contents">
                            <dt className="text-muted-foreground">{label}</dt>
                            <dd className="text-right">
                              {formatMoney(Number(before ?? 0))}
                              {" → "}
                              <span className="font-semibold">
                                {formatMoney(Number(after ?? 0))}
                              </span>
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  ))
                )}
              </div>

              <div className="hidden rounded-md border overflow-auto md:block">
                <table className="w-full min-w-[960px]">
                  <thead className="bg-muted/40">
                    <tr>
                      <th className="p-2 text-left text-xs font-semibold">
                        Fecha
                      </th>
                      <th className="p-2 text-left text-xs font-semibold">
                        Producto
                      </th>
                      <th className="p-2 text-right text-xs font-semibold">
                        Costo (antes)
                      </th>
                      <th className="p-2 text-right text-xs font-semibold">
                        Costo (despues)
                      </th>
                      <th className="p-2 text-right text-xs font-semibold">
                        Minorista (antes)
                      </th>
                      <th className="p-2 text-right text-xs font-semibold">
                        Minorista (despues)
                      </th>
                      <th className="p-2 text-right text-xs font-semibold">
                        Mayorista (antes)
                      </th>
                      <th className="p-2 text-right text-xs font-semibold">
                        Mayorista (despues)
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoadingHistory ? (
                      <tr>
                        <td
                          colSpan={8}
                          className="p-6 text-center text-sm text-muted-foreground"
                        >
                          Cargando historial...
                        </td>
                      </tr>
                    ) : historyRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={8}
                          className="p-6 text-center text-sm text-muted-foreground"
                        >
                          Sin historial de cambios.
                        </td>
                      </tr>
                    ) : (
                      historyRows.map((row) => (
                        <tr key={row.id} className="border-t">
                          <td className="p-2 text-xs">
                            {row.createdAt
                              ? new Date(row.createdAt).toLocaleString()
                              : "-"}
                          </td>
                          <td className="p-2 text-xs">
                            {row.name ?? row.product?.name ?? "Producto eliminado"}
                          </td>
                          <td className="p-2 text-right text-xs">
                            {formatMoney(Number(row.oldCostPrice ?? 0))}
                          </td>
                          <td className="p-2 text-right text-xs">
                            {formatMoney(Number(row.newCostPrice ?? 0))}
                          </td>
                          <td className="p-2 text-right text-xs">
                            {formatMoney(Number(row.oldRetailPrice ?? 0))}
                          </td>
                          <td className="p-2 text-right text-xs">
                            {formatMoney(Number(row.newRetailPrice ?? 0))}
                          </td>
                          <td className="p-2 text-right text-xs">
                            {formatMoney(Number(row.oldWholesalePrice ?? 0))}
                          </td>
                          <td className="p-2 text-right text-xs">
                            {formatMoney(Number(row.newWholesalePrice ?? 0))}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {!isLoadingHistory && historyTotal > 0 && (
                <div className="mt-4 flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">
                    {historyTotal} registros
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setHistoryPage((prev) => Math.max(1, prev - 1))
                      }
                      disabled={historyPage <= 1}
                    >
                      Anterior
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setHistoryPage((prev) => prev + 1)}
                      disabled={historyPage * HISTORY_PAGE_SIZE >= historyTotal}
                    >
                      Siguiente
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <ProductDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        product={editingProduct}
        onSave={handleSave}
        isSaving={isSaving}
      />

      <DeleteProductDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
