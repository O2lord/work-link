"use client";
import * as React from "react";
import {
  Globe2Icon,
  LeafyGreenIcon,
  LifeBuoy,
  PlusCircleIcon,
  Send,
  FileTextIcon,
  CreditCardIcon,
  WalletIcon,
  SettingsIcon,
  UsersIcon,
  HomeIcon,
} from "lucide-react";

import { NavMain } from "@/components/NavMain";
import { NavSecondary } from "@/components/NavSecondary";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { NavUser } from "./NavUser";
import { useAuth } from "@/hooks/useAuth";
import Image from "next/image";
import Link from "next/link";


const Logo = () => (
  <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground shrink-0">
    <Image src="/logo_2.png" alt="WorkLink Logo" className="size-4"  />
  </div>
);

const LogoText = () => (
  <div className="grid flex-1 text-left leading-tight">
    <span className="truncate font-bold text-base" style={{ fontFamily: 'var(--font-geist-sans)' }}>
      <Link href="/">
        Work<span style={{ color: '#c9993a' }}>Link</span>
      </Link>
    </span>
  </div>
);

const getNavigationByRole = (role: string | undefined) => {
  const baseNavSecondary = [
    { title: "Support", url: "#", icon: LifeBuoy },
    { title: "Feedback", url: "#", icon: Send },
  ];

  switch (role) {
    case 'owner':
      return {
        navMainSimulator: [
          { title: "Dashboard", url: "/owner/dashboard", icon: HomeIcon },
          { title: "My Account", url: "/owner/onboarding", icon: Globe2Icon },
          { title: "Earnings", url: "/owner/payments", icon: WalletIcon },
        ],
        navMain: [],
        navSecondary: baseNavSecondary,
      };

    case 'worker':
      return {
        navMainSimulator: [
          { title: "Dashboard", url: "/worker/dashboard", icon: HomeIcon },
          { title: "My Logs", url: "/worker/logs", icon: FileTextIcon },
          { title: "Earnings", url: "/worker/payments", icon: WalletIcon },
        ],
        navMain: [],
        navSecondary: baseNavSecondary,
      };

    case 'account_manager':
      return {
        navMainSimulator: [
          { title: "Dashboard", url: "/account_manager/dashboard", icon: HomeIcon },
          { title: "My Matches", url: "/account_manager/matches", icon: UsersIcon },
          { title: "Payments", url: "/account_manager/payments", icon: CreditCardIcon },
        ],
        navMain: [],
        navSecondary: baseNavSecondary,
      };
      case 'admin':
      return {
        navMainSimulator: [],
        navMain: [
          { title: "Dashboard", url: "/admin/dashboard", icon: HomeIcon },
          { title: "Users", url: "/admin/users", icon: UsersIcon },
          { title: "Matches", url: "/admin/matches", icon: PlusCircleIcon },
          { title: "Logs", url: "/admin/logs", icon: FileTextIcon },
          { title: "Payments", url: "/admin/payments", icon: CreditCardIcon },
          { title: "Testimonials", url: "/admin/testimonials", icon: FileTextIcon },
        ],
        navSecondary: baseNavSecondary,
      };

    default:
      return {
        navMainSimulator: [],
        navMain: [],
        navSecondary: baseNavSecondary,
      };
  }
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { role, loading } = useAuth();

  if (loading) {
    return (
      <Sidebar variant="inset" {...props}>
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" asChild className="hover:bg-transparent">
                <a href="#">
                  <Logo />
                  <LogoText />
                </a>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>
        <SidebarContent>
          <div className="flex items-center justify-center p-4">
            <span>Loading...</span>
          </div>
        </SidebarContent>
      </Sidebar>
    );
  }

  const navigation = getNavigationByRole(role);

  return (
    <Sidebar variant="inset" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild className="hover:bg-transparent active:bg-transparent">
              <a href="#">
                <Logo />
                <LogoText />
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        {navigation.navMainSimulator.length > 0 && (
          <NavMain label="List" items={navigation.navMainSimulator} />
        )}
        {navigation.navMain.length > 0 && (
          <NavMain label="ADMIN" items={navigation.navMain} />
        )}
        <NavSecondary items={navigation.navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  );
}
