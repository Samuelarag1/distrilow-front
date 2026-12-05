// components/products/hooks/useProductSave.ts
import { useCallback, useState } from "react";
import { Product } from "@/lib/products";
import { useToast } from "@/hooks/use-toast";
import { backendApi } from "@/lib/backend-api";
import { getUserFacingErrorMessage } from "@/lib/user-feedback";
import { normalizeProductPayload } from "../utils/normalizePayload";
import { matchProductStockLinkingError } from "./useProductStockLinking";

export type ProductSaveInput = Partial<Product> & {
  imageFile?: File | null;
};

export function useProductSave(opts: {
  editingProduct: Product | null;
  activeBranchId: string | null;
  addProduct: (payload: any) => Promise<Product>;
  updateProduct: (id: string, payload: any) => Promise<Product | null>;
  mutate: () => Promise<any>;
  onCloseDialog: () => void;
  onClearEditing: () => void;
}) {
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = useCallback(
    async (productData: ProductSaveInput) => {
      setIsSaving(true);

      try {
        const imageFile = productData.imageFile ?? null;
        const rawProductData = { ...productData } as Record<string, unknown>;
        delete rawProductData.imageFile;
        const reviewFlags = {
          priceReviewPending:
            typeof (rawProductData as any).priceReviewPending === "boolean"
              ? Boolean((rawProductData as any).priceReviewPending)
              : undefined,
          costReviewPending:
            typeof (rawProductData as any).costReviewPending === "boolean"
              ? Boolean((rawProductData as any).costReviewPending)
              : undefined,
        };
        const baseProductData = { ...rawProductData } as Record<string, unknown>;
        delete baseProductData.priceReviewPending;
        delete baseProductData.costReviewPending;
        const resolvedBranchId =
          (baseProductData as any).branchId ??
          opts.activeBranchId ??
          opts.editingProduct?.branchId ??
          null;

        if (!resolvedBranchId) {
          throw new Error("Selecciona una sucursal antes de guardar.");
        }

        const payload = normalizeProductPayload({
          ...(baseProductData as Partial<Product>),
          branchId: resolvedBranchId,
        });

        let productId = opts.editingProduct?.id ?? null;

        if (opts.editingProduct) {
          const updated = await opts.updateProduct(opts.editingProduct.id, payload);
          productId = updated?.id ?? opts.editingProduct.id;
        } else {
          const created = await opts.addProduct(payload);
          productId = created?.id ?? null;
        }

        if (!productId) {
          throw new Error("No se pudo resolver el producto para subir la imagen.");
        }

        // El producto ya está guardado. Si falla un paso de acá en adelante
        // no se puede decir "no pudimos guardar": al reintentar, un alta
        // chocaría con su propio PLU.
        const followUpFailures: string[] = [];

        // Un alta nace sin revisiones pendientes: solo hace falta pedirlas si
        // se marcaron en el formulario.
        const needsReviewFlags = opts.editingProduct
          ? reviewFlags.priceReviewPending !== undefined ||
            reviewFlags.costReviewPending !== undefined
          : Boolean(
              reviewFlags.priceReviewPending || reviewFlags.costReviewPending
            );
        if (needsReviewFlags) {
          try {
            await backendApi.products.updateReviewFlags(productId, reviewFlags);
          } catch {
            followUpFailures.push("la marca de revisión");
          }
        }

        if (imageFile) {
          try {
            const uploadFormData = new FormData();
            uploadFormData.append("file", imageFile);
            await backendApi.products.uploadImageByProductId(
              productId,
              uploadFormData
            );
          } catch {
            followUpFailures.push("la imagen");
          }
        }

        if (followUpFailures.length > 0) {
          toast({
            variant: "destructive",
            title: opts.editingProduct
              ? "Producto guardado, con un problema"
              : "Producto creado, con un problema",
            description: `No pudimos guardar ${followUpFailures.join(
              " ni "
            )}. Abrí el producto con "Editar" y volvé a intentarlo.`,
          });
        } else if (opts.editingProduct) {
          toast({
            title: "Producto actualizado",
            description: imageFile
              ? "Se guardaron los cambios y se actualizo la imagen."
              : "Los cambios han sido guardados correctamente.",
          });
        } else {
          toast({
            title: "Producto creado",
            description: imageFile
              ? "El producto se creo y la imagen se subio correctamente."
              : "El nuevo producto ha sido agregado correctamente.",
          });
        }

        await opts.mutate();
        opts.onCloseDialog();
        opts.onClearEditing();
      } catch (err: any) {
        // Antes se mostraba siempre el texto crudo del backend, en inglés
        // ("Duplicate record", "Validation failed").
        const message =
          matchProductStockLinkingError(err) ??
          getUserFacingErrorMessage(
            err,
            "No pudimos guardar el producto. Revisa los datos e intenta nuevamente."
          );

        toast({
          variant: "destructive",
          title: "No pudimos guardar el producto",
          description: message,
        });
      } finally {
        setIsSaving(false);
      }
    },
    [opts, toast]
  );

  return { isSaving, handleSave };
}
