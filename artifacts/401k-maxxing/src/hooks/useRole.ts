import { useUser } from "@clerk/react";
import { useQuery } from "@tanstack/react-query";

export const ADMIN_EMAIL = "linhdieudang.work@gmail.com";

export type UserRole = "admin" | "client" | "unauthenticated";

export interface MyClientInfo {
  role: "client";
  clientId: number;
  fullName: string;
  email: string;
  portfolioName: string;
}

export interface RoleResult {
  role: UserRole | null;
  myClient: MyClientInfo | null;
  isLoading: boolean;
}

export function useRole(): RoleResult {
  const { user, isLoaded } = useUser();
  const email = user?.primaryEmailAddress?.emailAddress;
  const isAdmin = email === ADMIN_EMAIL;

  const { data: meData, isLoading: loadingMe } = useQuery<MyClientInfo | null>({
    queryKey: ["me", "client", user?.id],
    queryFn: async () => {
      const base = import.meta.env.BASE_URL.replace(/\/$/, "");
      const res = await fetch(`${base}/api/me/client`);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch client info");
      return res.json();
    },
    enabled: isLoaded && !!user && !isAdmin,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  if (!isLoaded) {
    return { role: null, myClient: null, isLoading: true };
  }
  if (!user) {
    return { role: "unauthenticated", myClient: null, isLoading: false };
  }
  if (isAdmin) {
    return { role: "admin", myClient: null, isLoading: false };
  }

  return {
    role: "client",
    myClient: meData ?? null,
    isLoading: loadingMe,
  };
}
