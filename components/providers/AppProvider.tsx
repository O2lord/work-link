"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React, { PropsWithChildren } from "react";
import AppThemeProvider from "./AppThemeProvider";
import { SidebarInset, SidebarProvider } from "../ui/sidebar";
import { AppSidebar } from "../AppSidebar";
import { Toaster } from "../ui/sonner";
import { ToastContainer } from "react-toastify";
import NavHeader from "../NavHeader";

const queryClient = new QueryClient();

const AppProvider: React.FC<PropsWithChildren> = ({ children }) => {
  return (
    <QueryClientProvider client={queryClient}>
      <AppThemeProvider>
              <Toaster richColors position="bottom-right" />
              <SidebarProvider>
                <AppSidebar />
                <SidebarInset>
                  <NavHeader navs={[]} />
                  {children}
                </SidebarInset>
              </SidebarProvider>
              <ToastContainer />
      </AppThemeProvider>
    </QueryClientProvider>
  );
};

export default AppProvider;
