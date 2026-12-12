"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { SWRConfig } from "swr";

import { BusinessProvider } from "./business-provider";
import { TransactionsProvider } from "./transactions-provider";
import { ProductProvider } from "./product-provider";
import { ActiveBranchBoundary, UserProvider } from "./user-provider";
import { OfflineProvider } from "./offline-provider";
import { BranchFrameSync } from "@/components/layout/branch-frame-sync";

export function AppProviders({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isPosRoute = pathname === "/pos" || pathname.startsWith("/pos/");

  // Página pública de enlaces: sin sesión ni datos de la app.
  if (pathname === "/links") return <>{children}</>;

  if (isPosRoute) {
    return (
      <SWRConfig
        value={{
          revalidateOnFocus: false,
          revalidateOnReconnect: false,
          shouldRetryOnError: false,
          dedupingInterval: 30_000,
        }}
      >
        <OfflineProvider>
          <UserProvider>
            <BranchFrameSync />
            <ActiveBranchBoundary>{children}</ActiveBranchBoundary>
          </UserProvider>
        </OfflineProvider>
      </SWRConfig>
    );
  }

  return (
    <SWRConfig
      value={{
        revalidateOnFocus: false,
        revalidateOnReconnect: false,
        shouldRetryOnError: false,
        dedupingInterval: 30_000,
      }}
    >
      <OfflineProvider>
        <UserProvider>
          <BranchFrameSync />
          <BusinessProvider>
            <ActiveBranchBoundary>
              <TransactionsProvider autoLoadSales={false}>
                <ProductProvider>{children}</ProductProvider>
              </TransactionsProvider>
            </ActiveBranchBoundary>
          </BusinessProvider>
        </UserProvider>
      </OfflineProvider>
    </SWRConfig>
  );
}
