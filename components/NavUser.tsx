"use client";
// components/nav-user.tsx — updated to use live NotificationBell

import {
  BadgeCheck,
  LogOut,
  User,
  ChevronsUpDown,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSupabaseClient, useUser } from "@/components/providers/SupabaseProvider";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useQuery } from "@tanstack/react-query";
import { SupabaseClient } from "@supabase/supabase-js";
import { NotificationBell } from "@/components/NotificationBell";

interface ExtendedProfile {
  id: string;
  full_name: string;
  role: "owner" | "worker" | "admin" | "account_manager";
  created_at?: string;
}

async function getExtendedProfileById(
  userId: string,
  supabase: SupabaseClient
): Promise<ExtendedProfile | null> {
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, full_name, role, created_at")
    .eq("id", userId)
    .single();

  if (profileError) {
    if (profileError.code === "PGRST116") return null;
    throw new Error(`Failed to fetch profile: ${profileError.message}`);
  }

  return {
    id: profile.id,
    full_name: profile.full_name,
    role: profile.role,
    created_at: profile.created_at,
  };
}

export function NavUser() {
  const { isMobile } = useSidebar();
  const supabaseClient = useSupabaseClient();
  const user = useUser();
  const router = useRouter();

  const { data: profile, isLoading: isProfileLoading } = useQuery({
    queryKey: ["extendedUserProfile", user?.id],
    queryFn: () => getExtendedProfileById(user!.id, supabaseClient),
    enabled: !!user?.id,
  });

  const handleLogout = async () => {
    try {
      await supabaseClient.auth.signOut();
      router.push("/");
    } catch (error) {
      console.error("Error logging out:", error);
    }
  };

  const getDisplaySubtitle = () => {
    if (isProfileLoading) return "Loading...";
    if (!profile) return user?.email || "User";
    switch (profile.role) {
      case "owner":           return "Account Owner";
      case "worker":          return "Worker";
      case "admin":           return "Administrator";
      case "account_manager": return "Account Manager";
      default:                return user?.email || "User";
    }
  };

  const displayName =
    user?.user_metadata?.full_name ||
    profile?.full_name ||
    user?.email?.split("@")[0] ||
    "User";

  const avatarFallback =
    user?.user_metadata?.full_name?.charAt(0) ||
    user?.email?.charAt(0) ||
    "U";

  const getProfileLink = () => {
    switch (profile?.role) {
      case "owner":           return "/owner/profile";
      case "worker":          return "/worker/profile";
      case "admin":           return "/admin/profile";
      case "account_manager": return "/account_manager/profile";
      default:                return "/profile";
    }
  };

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        {/* Bell sits outside the dropdown — always visible in the sidebar footer */}
        {user && (
          <div className="flex items-center justify-end px-2 pb-1">
            <NotificationBell />
          </div>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              {user ? (
                <>
                  <Avatar className="h-8 w-8 rounded-lg">
                    <AvatarImage
                      src={user.user_metadata?.avatar_url || ""}
                      alt={displayName}
                    />
                    <AvatarFallback className="rounded-lg">
                      {avatarFallback}
                    </AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-semibold">{displayName}</span>
                    <span className="truncate text-xs text-foreground-muted">
                      {getDisplaySubtitle()}
                    </span>
                  </div>
                  <ChevronsUpDown className="ml-auto size-4" />
                </>
              ) : (
                <>
                  <Avatar className="h-8 w-8 rounded-lg">
                    <AvatarFallback className="rounded-lg">
                      <User className="h-4 w-4" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-semibold">Login / Sign Up</span>
                    <span className="truncate text-xs text-foreground-muted">
                      Not authenticated
                    </span>
                  </div>
                  <ChevronsUpDown className="ml-auto size-4" />
                </>
              )}
            </SidebarMenuButton>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            {user ? (
              <>
                <DropdownMenuLabel className="p-0 font-normal">
                  <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                    <Avatar className="h-8 w-8 rounded-lg">
                      <AvatarImage
                        src={user.user_metadata?.avatar_url || ""}
                        alt={displayName}
                      />
                      <AvatarFallback className="rounded-lg">
                        {avatarFallback}
                      </AvatarFallback>
                    </Avatar>
                    <div className="grid flex-1 text-left text-sm leading-tight">
                      <span className="truncate font-semibold">{displayName}</span>
                      <span className="truncate text-xs text-foreground-muted">
                        {getDisplaySubtitle()}
                      </span>
                    </div>
                  </div>
                </DropdownMenuLabel>

                <DropdownMenuSeparator />

                <DropdownMenuGroup>
                  <DropdownMenuItem asChild>
                    <Link
                      href={getProfileLink()}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <BadgeCheck className="size-4" />
                      Profile
                    </Link>
                  </DropdownMenuItem>
                  {/* Notifications entry in dropdown — with live bell inline */}
                  <DropdownMenuItem asChild>
                    <Link
                      href="/notifications"
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <NotificationBell />
                      Notifications
                    </Link>
                  </DropdownMenuItem>
                </DropdownMenuGroup>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  onClick={handleLogout}
                  className="cursor-pointer text-red-600 focus:text-red-600 focus:bg-red-50"
                >
                  <LogOut className="size-4" />
                  Log out
                </DropdownMenuItem>
              </>
            ) : (
              <>
                <DropdownMenuLabel className="p-0 font-normal">
                  <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                    <Avatar className="h-8 w-8 rounded-lg">
                      <AvatarFallback className="rounded-lg">
                        <User className="h-4 w-4" />
                      </AvatarFallback>
                    </Avatar>
                    <div className="grid flex-1 text-left text-sm leading-tight">
                      <span className="truncate font-semibold">Not logged in</span>
                      <span className="truncate text-xs text-foreground-muted">
                        Please authenticate
                      </span>
                    </div>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link
                    href="/auth/login"
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <User className="size-4" />
                    Login / Sign Up
                  </Link>
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}