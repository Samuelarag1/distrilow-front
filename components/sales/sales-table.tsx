"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Filter, Eye, Ban, Wallet } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useTransactions, type Sale } from "@/components/providers/transactions-provider";
import { SalesDetailModal } from "./sales-detail-modal";
import { useBusiness } from "@/components/providers/business-provider";
import { useUser } from "@/components/providers/user-provider";
import { useToast } from "@/hooks/use-toast";
import { getUserFacingErrorMessage } from "@/lib/user-feedback";
import type { PaymentMethod } from "@/lib/api-types";
import { backendApi } from "@/lib/backend-api";
import { normalizeSale } from "@/lib/adapters/sales";
import { useDebouncedValue } from "@/components/products/hooks/useDebouncedValue";
import {
  FilterField,
  FiltersBar,
  filterSelectClassName,
  type ActiveFilter,
} from "@/components/common/filters-bar";
import {
  getPaymentMethodLabel,
  formatWholeAmountInput,
  getSalePaymentTypeBadgeClassName,
  getSalePaymentTypeLabel,
  normalizeWholeAmountInput,
  parseWholeAmount,
} from "@/lib/sales-payments";

function formatMoney(value: number) {
  return Number(value ?? 0).toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  });
}

function getSaleRowStatus(sale: Sale) {
  if (sale.lifecycleStatus === "CANCELLED") return "CANCELLED";
  return sale.chargeStatus;
}

function getStatusColor(status: string) {
  if (status === "PENDING") return "bg-yellow-100 text-yellow-800";
  if (status === "PARTIALLY_PAID") return "bg-orange-100 text-orange-800";
  if (status === "PAID") return "bg-green-100 text-green-800";
  return "bg-red-100 text-red-800";
}

function getStatusText(status: string) {
  if (status === "PENDING") return "Pendiente";
  if (status === "PARTIALLY_PAID") return "Parcial";
  if (status === "PAID") return "Pagada";
  return "Cancelada";
}

function toFiniteNumber(value: unknown, fallback = 0) {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

type SalesSort =
  | "createdAt:desc"
  | "createdAt:asc"
  | "totalAmount:desc"
  | "totalAmount:asc";
type SalesPaymentTypeFilter = "all" | "CASH" | "TRANSFER" | "MIXED" | "OTHER";

const STATUS_FILTER_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "all", label: "Todos" },
  { value: "PENDING", label: "Pendiente" },
  { value: "PARTIALLY_PAID", label: "Parcial" },
  { value: "PAID", label: "Pagada" },
  { value: "CANCELLED", label: "Cancelada" },
];

const PAYMENT_FILTER_OPTIONS: Array<{
  value: SalesPaymentTypeFilter;
  label: string;
}> = [
  { value: "all", label: "Todos los pagos" },
  { value: "CASH", label: "Solo efectivo" },
  { value: "TRANSFER", label: "Solo transferencia" },
  { value: "MIXED", label: "Mixto" },
];

function getSalePaymentDisplayLabel(sale: Sale) {
  if (sale.paidAmount <= Number.EPSILON) {
    return "Sin pago";
  }

  return getSalePaymentTypeLabel(sale.paymentType);
}

function getSalePendingReasonDisplay(sale: Sale | null | undefined) {
  return sale?.pendingReasonLabel ?? sale?.pendingReason;
}

export function SalesTable() {
  const { registerSalePayment, cancelSale, getSaleDetail } = useTransactions();
  const { businessType } = useBusiness();
  const { branchId } = useUser();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [selectedPaymentType, setSelectedPaymentType] =
    useState<SalesPaymentTypeFilter>("all");
  const sort: SalesSort = "createdAt:desc";
  const [currentPage, setCurrentPage] = useState(1);
  const [detailSaleId, setDetailSaleId] = useState<string | null>(null);
  const [saleToPay, setSaleToPay] = useState<Sale | null>(null);
  const [isPayDialogOpen, setIsPayDialogOpen] = useState(false);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState<PaymentMethod>("CASH");
  const [payReference, setPayReference] = useState("");
  const [payNotes, setPayNotes] = useState("");
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<Sale | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const pageSize = 10;
  const debouncedSearch = useDebouncedValue(searchQuery, 350);

  const salesQuery = useMemo(() => {
    const query = {
      page: currentPage,
      limit: pageSize,
      status: "COMPLETED" as const,
      search: debouncedSearch.trim() || undefined,
      paymentType:
        selectedPaymentType !== "all" ? selectedPaymentType : undefined,
      sort,
      chargeStatus: undefined as "PENDING" | "PARTIALLY_PAID" | "PAID" | undefined,
    };

    if (
      selectedStatus === "PENDING" ||
      selectedStatus === "PARTIALLY_PAID" ||
      selectedStatus === "PAID"
    ) {
      query.chargeStatus = selectedStatus;
    }

    if (selectedStatus === "CANCELLED") {
      return {
        page: currentPage,
        limit: pageSize,
        status: "CANCELLED" as const,
        search: debouncedSearch.trim() || undefined,
        paymentType:
          selectedPaymentType !== "all" ? selectedPaymentType : undefined,
        sort,
      };
    }

    return query;
  }, [currentPage, debouncedSearch, selectedPaymentType, selectedStatus, sort]);

  const {
    data: salesPage,
    error: salesError,
    isLoading: isSalesPageLoading,
    mutate: mutateSalesPage,
  } = useSWR(
    branchId ? ["sales-table", branchId, salesQuery] : null,
    () => backendApi.sales.list(salesQuery, branchId),
    {
      revalidateOnFocus: false,
      keepPreviousData: true,
    }
  );

  const { data: detailSale } = useSWR(
    detailSaleId ? (["/sales/detail", detailSaleId] as const) : null,
    () => getSaleDetail(detailSaleId as string),
    {
      revalidateOnFocus: false,
      keepPreviousData: true,
    }
  );
  const { data: payDialogDetail, isLoading: isPayDialogDetailLoading } = useSWR(
    saleToPay ? (["/sales/detail", saleToPay.id] as const) : null,
    () => getSaleDetail(saleToPay!.id),
    {
      revalidateOnFocus: false,
      keepPreviousData: true,
    }
  );
  const isTableLoading = isSalesPageLoading;
  const saleForPayment =
    saleToPay && payDialogDetail?.id === saleToPay.id
      ? payDialogDetail
      : saleToPay;

  const paginatedSales = useMemo(
    () =>
      (salesPage?.items ?? []).map((sale) =>
        normalizeSale(sale, { businessType })
      ),
    [businessType, salesPage?.items]
  );
  const meta = salesPage?.meta;
  const totalPages = Math.max(1, Number(meta?.totalPages ?? 1));
  const currentPageSafe = Math.max(1, Number(meta?.page ?? currentPage));
  const totalRows = Math.max(0, Number(meta?.total ?? 0));

  // Lo que se ve como etiqueta con X en el celular.
  const activeFilters: ActiveFilter[] = [];
  if (selectedStatus !== "all") {
    activeFilters.push({
      key: "status",
      label:
        STATUS_FILTER_OPTIONS.find((option) => option.value === selectedStatus)
          ?.label ?? "Estado",
      onRemove: () => {
        setSelectedStatus("all");
        setCurrentPage(1);
      },
    });
  }
  if (selectedPaymentType !== "all") {
    activeFilters.push({
      key: "payment",
      label:
        PAYMENT_FILTER_OPTIONS.find(
          (option) => option.value === selectedPaymentType
        )?.label ?? "Pago",
      onRemove: () => {
        setSelectedPaymentType("all");
        setCurrentPage(1);
      },
    });
  }

  const openPayDialog = (sale: Sale) => {
    setSaleToPay(sale);
    setPayAmount(
      sale.outstandingAmount > 0
        ? String(Math.trunc(toFiniteNumber(sale.outstandingAmount, 0)))
        : ""
    );
    setPayMethod("CASH");
    setPayReference("");
    setPayNotes("");
    setIsPayDialogOpen(true);
  };

  const handleRegisterPayment = async () => {
    if (!saleToPay) return;
    const amount = parseWholeAmount(payAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast({
        variant: "destructive",
        title: "Monto invalido",
        description: "Ingresa un monto entero valido mayor a 0.",
      });
      return;
    }

    try {
      setIsSubmittingPayment(true);
      await registerSalePayment(saleToPay.id, {
        amount,
        method: payMethod,
        reference: payReference.trim() || undefined,
        notes: payNotes.trim() || undefined,
      });
      toast({
        title: "Pago registrado",
        description: "El pago quedo aplicado correctamente a la venta.",
      });
      setIsPayDialogOpen(false);
      setSaleToPay(null);
      void mutateSalesPage();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "No se pudo registrar el pago",
        description: getUserFacingErrorMessage(
          error,
          "Revisa el monto y vuelve a intentarlo."
        ),
      });
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  const handleCancelSale = async () => {
    if (!cancelTarget) return;
    try {
      setIsCancelling(true);
      await cancelSale(cancelTarget.id);
      toast({
        title: "Venta cancelada",
        description: "La venta fue anulada correctamente.",
      });
      setCancelTarget(null);
      void mutateSalesPage();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "No se pudo cancelar",
        description: getUserFacingErrorMessage(
          error,
          "Intenta nuevamente en unos segundos."
        ),
      });
    } finally {
      setIsCancelling(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <CardTitle>Historial de Ventas</CardTitle>
          <Button variant="outline" size="sm" disabled>
            <Filter className="mr-2 h-4 w-4" />
            Filtros avanzados
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <FiltersBar
            search={
              <>
                <Search className="absolute left-2.5 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por ID, nota o pendiente..."
                  value={searchQuery}
                  onChange={(event) => {
                    setSearchQuery(event.target.value);
                    setCurrentPage(1);
                  }}
                  className="pl-8"
                />
              </>
            }
            filters={
              <>
                <FilterField label="Estado" className="md:w-40">
                  <select
                    value={selectedStatus}
                    onChange={(event) => {
                      setSelectedStatus(event.target.value);
                      setCurrentPage(1);
                    }}
                    className={filterSelectClassName}
                  >
                    {STATUS_FILTER_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </FilterField>
                <FilterField label="Forma de pago" className="md:w-48">
                  <select
                    value={selectedPaymentType}
                    onChange={(event) => {
                      setSelectedPaymentType(
                        event.target.value as SalesPaymentTypeFilter
                      );
                      setCurrentPage(1);
                    }}
                    className={filterSelectClassName}
                  >
                    {PAYMENT_FILTER_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </FilterField>
              </>
            }
            activeFilters={activeFilters}
            onClearAll={() => {
              setSelectedStatus("all");
              setSelectedPaymentType("all");
              setCurrentPage(1);
            }}
          />

          {salesError && (
            <p className="text-sm text-destructive">
              {salesError instanceof Error
                ? salesError.message
                : "No se pudieron cargar las ventas."}
            </p>
          )}

          {/* Celular: una tarjeta por venta, con los botones con nombre. */}
          <div className="space-y-3 md:hidden">
            {isTableLoading
              ? Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="space-y-2 rounded-lg border p-3">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-6 w-24" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-9 w-full" />
                  </div>
                ))
              : paginatedSales.map((sale) => {
                  const rowStatus = getSaleRowStatus(sale);
                  const canPay =
                    sale.lifecycleStatus !== "CANCELLED" &&
                    sale.outstandingAmount > 0;
                  const canCancel = sale.lifecycleStatus !== "CANCELLED";
                  const pendingReason = getSalePendingReasonDisplay(sale);

                  return (
                    <div key={sale.id} className="rounded-lg border p-3">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs text-muted-foreground">
                          {new Date(sale.date).toLocaleString()}
                        </p>
                        <Badge className={getStatusColor(rowStatus)}>
                          {getStatusText(rowStatus)}
                        </Badge>
                      </div>

                      <div className="mt-2 flex items-center justify-between gap-2">
                        <p className="text-xl font-bold">
                          {formatMoney(sale.totalAmount)}
                        </p>
                        <Badge
                          className={getSalePaymentTypeBadgeClassName(
                            sale.paymentType
                          )}
                        >
                          {getSalePaymentDisplayLabel(sale)}
                        </Badge>
                      </div>

                      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span>
                          Pagado:{" "}
                          <span className="font-medium text-foreground">
                            {formatMoney(sale.paidAmount)}
                          </span>
                        </span>
                        <span>
                          Saldo:{" "}
                          <span
                            className={`font-medium ${
                              sale.outstandingAmount > 0
                                ? "text-orange-600"
                                : "text-foreground"
                            }`}
                          >
                            {formatMoney(sale.outstandingAmount)}
                          </span>
                        </span>
                        {sale.paymentBreakdownByMethod.card > Number.EPSILON ? (
                          <span>
                            Tarjetas:{" "}
                            {formatMoney(sale.paymentBreakdownByMethod.card)}
                          </span>
                        ) : null}
                        {sale.paymentBreakdownByMethod.other > Number.EPSILON ? (
                          <span>
                            Otros:{" "}
                            {formatMoney(sale.paymentBreakdownByMethod.other)}
                          </span>
                        ) : null}
                      </div>

                      {pendingReason || sale.note ? (
                        <div className="mt-2 space-y-1 break-words text-xs">
                          {pendingReason ? (
                            <p className="font-medium text-amber-700">
                              Motivo pendiente: {pendingReason}
                            </p>
                          ) : null}
                          {sale.note ? (
                            <p className="text-muted-foreground">
                              Nota: {sale.note}
                            </p>
                          ) : null}
                        </div>
                      ) : null}

                      <div className="mt-3 flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={() => setDetailSaleId(sale.id)}
                        >
                          <Eye className="mr-1.5 h-3.5 w-3.5" />
                          Ver
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={() => openPayDialog(sale)}
                          disabled={!canPay}
                        >
                          <Wallet className="mr-1.5 h-3.5 w-3.5" />
                          Cobrar
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={() => setCancelTarget(sale)}
                          disabled={!canCancel}
                        >
                          <Ban className="mr-1.5 h-3.5 w-3.5" />
                          Anular
                        </Button>
                      </div>
                    </div>
                  );
                })}
          </div>

          <div className="hidden overflow-hidden rounded-lg border md:block">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left p-3 font-medium">Fecha</th>
                    <th className="text-left p-3 font-medium">Observaciones</th>
                    <th className="text-left p-3 font-medium">Total</th>
                    <th className="text-left p-3 font-medium">Pagado</th>
                    <th className="text-left p-3 font-medium">Pago</th>
                    <th className="text-left p-3 font-medium">Saldo</th>
                    <th className="text-left p-3 font-medium">Estado</th>
                    <th className="text-left p-3 font-medium">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {isTableLoading
                    ? Array.from({ length: 6 }).map((_, index) => (
                        <tr key={index} className="border-t">
                          <td className="p-3">
                            <Skeleton className="h-4 w-36" />
                          </td>
                          <td className="p-3">
                            <Skeleton className="h-4 w-32" />
                          </td>
                          <td className="p-3">
                            <Skeleton className="h-4 w-20" />
                          </td>
                          <td className="p-3">
                            <Skeleton className="h-4 w-20" />
                          </td>
                          <td className="p-3">
                            <Skeleton className="h-10 w-44" />
                          </td>
                          <td className="p-3">
                            <Skeleton className="h-4 w-20" />
                          </td>
                          <td className="p-3">
                            <Skeleton className="h-6 w-24" />
                          </td>
                          <td className="p-3">
                            <Skeleton className="h-8 w-28" />
                          </td>
                        </tr>
                      ))
                    : paginatedSales.map((sale) => {
                        const rowStatus = getSaleRowStatus(sale);
                        const canPay =
                          sale.lifecycleStatus !== "CANCELLED" &&
                          sale.outstandingAmount > 0;
                        const canCancel = sale.lifecycleStatus !== "CANCELLED";

                        return (
                          <tr
                            key={sale.id}
                            className="border-t hover:bg-muted/25 transition-colors"
                          >
                            <td className="p-3 text-sm whitespace-nowrap">
                              {new Date(sale.date).toLocaleString()}
                            </td>
                            <td className="p-3">
                              <div className="max-w-[260px] space-y-1 text-sm">
                                {getSalePendingReasonDisplay(sale) ? (
                                  <p className="font-medium text-amber-700">
                                    Motivo pendiente:{" "}
                                    {getSalePendingReasonDisplay(sale)}
                                  </p>
                                ) : null}
                                {sale.note ? (
                                  <p className="text-muted-foreground">
                                    Nota: {sale.note}
                                  </p>
                                ) : null}
                                {!getSalePendingReasonDisplay(sale) && !sale.note ? (
                                  <p className="text-muted-foreground">
                                    Sin observaciones
                                  </p>
                                ) : null}
                              </div>
                            </td>
                            <td className="p-3 font-semibold">
                              {formatMoney(sale.totalAmount)}
                            </td>
                            <td className="p-3">
                              {formatMoney(sale.paidAmount)}
                            </td>
                            <td className="p-3">
                              <div className="space-y-1 text-xs">
                                <Badge
                                  className={getSalePaymentTypeBadgeClassName(
                                    sale.paymentType
                                  )}
                                >
                                  {getSalePaymentDisplayLabel(sale)}
                                </Badge>
                                {sale.paymentBreakdownByMethod.card >
                                Number.EPSILON ? (
                                  <p className="text-muted-foreground">
                                    Tarjetas:{" "}
                                    {formatMoney(sale.paymentBreakdownByMethod.card)}
                                  </p>
                                ) : null}
                                {sale.paymentBreakdownByMethod.other >
                                Number.EPSILON ? (
                                  <p className="text-muted-foreground">
                                    Otros:{" "}
                                    {formatMoney(sale.paymentBreakdownByMethod.other)}
                                  </p>
                                ) : null}
                              </div>
                            </td>
                            <td className="p-3">
                              {formatMoney(sale.outstandingAmount)}
                            </td>
                            <td className="p-3">
                              <Badge className={getStatusColor(rowStatus)}>
                                {getStatusText(rowStatus)}
                              </Badge>
                            </td>
                            <td className="p-3">
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setDetailSaleId(sale.id)}
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => openPayDialog(sale)}
                                  disabled={!canPay}
                                >
                                  <Wallet className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setCancelTarget(sale)}
                                  disabled={!canCancel}
                                >
                                  <Ban className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                </tbody>
              </table>
            </div>
          </div>

          {!isTableLoading && !salesError && paginatedSales.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              No se encontraron ventas.
            </div>
          )}

          {!isTableLoading && !salesError && totalRows > 0 && (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted-foreground">
                Pagina {currentPageSafe} de {totalPages} ({totalRows}{" "}
                registros)
              </p>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setCurrentPage(Math.max(1, currentPageSafe - 1))
                  }
                  disabled={currentPageSafe <= 1}
                >
                  Anterior
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setCurrentPage(Math.min(totalPages, currentPageSafe + 1))
                  }
                  disabled={currentPageSafe >= totalPages}
                >
                  Siguiente
                </Button>
              </div>
            </div>
          )}
        </div>
      </CardContent>

      <SalesDetailModal
        open={Boolean(detailSaleId)}
        onOpenChange={(open) => {
          if (!open) setDetailSaleId(null);
        }}
        sale={detailSale ?? null}
      />

      <Dialog
        open={isPayDialogOpen}
        onOpenChange={(open) => {
          setIsPayDialogOpen(open);
          if (!open) {
            setSaleToPay(null);
            setPayNotes("");
          }
        }}
      >
        <DialogContent className="flex max-h-[92vh] max-w-4xl flex-col gap-0 overflow-hidden p-0">
          <div className="border-b bg-gradient-to-br from-emerald-500/10 via-background to-sky-500/10 p-4 sm:p-6">
            <DialogHeader className="space-y-3 text-left">
              <DialogTitle className="text-xl font-black tracking-tight sm:text-2xl">
                Registrar cobro pendiente
              </DialogTitle>
              <DialogDescription className="max-w-2xl text-sm leading-6">
                Revisa el detalle de la venta antes de aplicar un nuevo pago.
              </DialogDescription>
            </DialogHeader>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:mt-5 sm:grid-cols-4 sm:gap-3">
              <div className="rounded-2xl border bg-background/80 p-3 shadow-sm sm:p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground sm:text-xs">
                  Venta
                </p>
                <p className="mt-1 break-all text-xs font-bold sm:mt-2 sm:text-sm">
                  {saleForPayment?.id ?? "-"}
                </p>
              </div>
              <div className="rounded-2xl border bg-background/80 p-3 shadow-sm sm:p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground sm:text-xs">
                  Total
                </p>
                <p className="mt-1 text-lg font-black sm:mt-2 sm:text-xl">
                  {formatMoney(saleForPayment?.totalAmount ?? 0)}
                </p>
              </div>
              <div className="rounded-2xl border bg-background/80 p-3 shadow-sm sm:p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground sm:text-xs">
                  Pagado
                </p>
                <p className="mt-1 text-lg font-black sm:mt-2 sm:text-xl text-emerald-600">
                  {formatMoney(saleForPayment?.paidAmount ?? 0)}
                </p>
              </div>
              <div className="rounded-2xl border bg-background/80 p-3 shadow-sm sm:p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground sm:text-xs">
                  Saldo
                </p>
                <p className="mt-1 text-lg font-black sm:mt-2 sm:text-xl text-orange-600">
                  {formatMoney(saleForPayment?.outstandingAmount ?? 0)}
                </p>
              </div>
            </div>
          </div>

          <div className="grid min-h-0 flex-1 gap-6 overflow-y-auto p-4 sm:p-6 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="space-y-4">
              <div className="rounded-2xl border bg-card p-5 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-[0.18em] text-muted-foreground">
                      Detalle de la venta
                    </h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {saleForPayment?.date
                        ? new Date(saleForPayment.date).toLocaleString("es-AR")
                        : "Sin fecha disponible"}
                    </p>
                  </div>
                  <Badge
                    className={getSalePaymentTypeBadgeClassName(
                      saleForPayment?.paymentType ?? "OTHER"
                    )}
                  >
                    {saleForPayment
                      ? getSalePaymentDisplayLabel(saleForPayment)
                      : getSalePaymentTypeLabel("OTHER")}
                  </Badge>
                </div>

                <div className="mt-4 space-y-3">
                  {isPayDialogDetailLoading &&
                  !saleForPayment?.lineItems?.length ? (
                    <p className="text-sm text-muted-foreground">
                      Cargando detalle de productos...
                    </p>
                  ) : saleForPayment?.lineItems?.length ? (
                    saleForPayment.lineItems.map((item, index) => (
                      <div
                        key={`${item.productId}-${index}`}
                        className="rounded-xl border bg-muted/20 p-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-medium">
                              {item.productName || "Producto"}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Cantidad: {Number(item.quantity ?? 0).toLocaleString("es-AR")}
                            </p>
                          </div>
                          <p className="font-semibold">
                            {formatMoney(
                              item.subtotal ??
                                Number(item.quantity ?? 0) *
                                  Number(item.unitPrice ?? 0)
                            )}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      La venta no tiene detalle adicional cargado.
                    </p>
                  )}
                </div>
              </div>

              {getSalePendingReasonDisplay(saleForPayment) ? (
                <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
                    Motivo del saldo pendiente
                  </p>
                  <p className="mt-1 text-sm text-amber-950">
                    {getSalePendingReasonDisplay(saleForPayment)}
                  </p>
                </div>
              ) : null}

              {saleForPayment?.note ? (
                <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-sky-700">
                    Nota de la venta
                  </p>
                  <p className="mt-1 whitespace-pre-line text-sm text-sky-950">
                    {saleForPayment.note}
                  </p>
                </div>
              ) : null}
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border bg-card p-5 shadow-sm">
                <h3 className="text-sm font-bold uppercase tracking-[0.18em] text-muted-foreground">
                  Nuevo pago
                </h3>

                <div className="mt-4 space-y-3">
                  <Input
                    type="text"
                    inputMode="numeric"
                    value={formatWholeAmountInput(payAmount)}
                    onChange={(event) =>
                      setPayAmount(normalizeWholeAmountInput(event.target.value))
                    }
                    placeholder="Monto a cobrar"
                  />
                  <select
                    value={payMethod}
                    onChange={(event) =>
                      setPayMethod(event.target.value as PaymentMethod)
                    }
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="CASH">Efectivo</option>
                    <option value="TRANSFER">Transferencia</option>
                    <option value="DEBIT_CARD">Debito</option>
                    <option value="CREDIT_CARD">Credito</option>
                    <option value="MERCADO_PAGO">Mercado Pago</option>
                    <option value="OTHER">Otro</option>
                  </select>
                  <Input
                    value={payReference}
                    onChange={(event) => setPayReference(event.target.value)}
                    placeholder="Referencia (opcional)"
                  />
                  <Textarea
                    value={payNotes}
                    onChange={(event) => setPayNotes(event.target.value)}
                    placeholder="Nota opcional sobre este cobro"
                    className="min-h-[110px] resize-none"
                  />
                </div>
              </div>

              {saleForPayment?.payments?.length ? (
                <div className="rounded-2xl border bg-card p-5 shadow-sm">
                  <h3 className="text-sm font-bold uppercase tracking-[0.18em] text-muted-foreground">
                    Pagos ya registrados
                  </h3>
                  <div className="mt-4 space-y-2">
                    {saleForPayment.payments.map((payment, index) => (
                      <div
                        key={`${payment.id ?? index}`}
                        className="rounded-xl border bg-muted/20 p-3 text-sm"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-medium">
                              {getPaymentMethodLabel(payment.method)}
                            </p>
                            {payment.reference ? (
                              <p className="text-xs text-muted-foreground">
                                Ref: {payment.reference}
                              </p>
                            ) : null}
                            {payment.notes ? (
                              <p className="mt-1 text-xs text-muted-foreground">
                                Nota: {payment.notes}
                              </p>
                            ) : null}
                          </div>
                          <p className="font-semibold">
                            {formatMoney(payment.amount)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          <DialogFooter className="gap-2 border-t px-4 py-3 sm:flex-row sm:px-6 sm:py-4 sm:items-center sm:justify-between sm:space-x-0">
            <p className="text-sm text-muted-foreground">
              El pago se aplicará sobre el saldo pendiente actual.
            </p>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button
                variant="outline"
                onClick={() => {
                  setIsPayDialogOpen(false);
                  setSaleToPay(null);
                  setPayNotes("");
                }}
              >
                Cancelar
              </Button>
              <Button
                onClick={handleRegisterPayment}
                disabled={isSubmittingPayment}
              >
                {isSubmittingPayment ? "Registrando..." : "Registrar pago"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancelar venta</AlertDialogTitle>
            <AlertDialogDescription>
              Esta accion realiza cancelacion logica. La venta quedara marcada
              como cancelada.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Volver</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={handleCancelSale}
              disabled={isCancelling}
            >
              {isCancelling ? "Cancelando..." : "Confirmar cancelacion"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
