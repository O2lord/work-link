"use client";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";

export default function DashboardOrGetStarted() {
  const { isAuthenticated, role, loading } = useAuth();

  if (loading) return null;

  if (isAuthenticated) {
    const dashboardUrl =
      role === "admin"
        ? "/admin/dashboard"
        : role === "worker"
        ? "/worker/dashboard"
        : "/owner/dashboard";

    return (
      <a href={dashboardUrl} className="wl-nav-cta">
        Dashboard
      </a>
    );
  }

  return (
    <a href="/signup" className="wl-nav-cta">
      Get started
    </a>
  );
}