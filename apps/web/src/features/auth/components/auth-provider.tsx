"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { ApiError, apiRequest } from "../lib/api";
import type { SessionSnapshot, User } from "../types";

const SESSION_QUERY_KEY = ["auth", "me"];

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  csrfToken: string | null;
  setAuthenticatedSession: (user: User, csrfToken: string) => Promise<void>;
  updateCsrfToken: (csrfToken: string) => void;
  updateUser: (user: User) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function AuthStateProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const sessionQuery = useQuery<SessionSnapshot>({
    queryKey: SESSION_QUERY_KEY,
    queryFn: async () => {
      try {
        const result = await apiRequest<User>("/auth/me");
        if (!result.csrfToken) {
          throw new ApiError("The server did not provide a CSRF token.", 502);
        }
        return { user: result.data, csrfToken: result.csrfToken };
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          return { user: null, csrfToken: null };
        }
        throw error;
      }
    },
    retry: false,
    refetchOnWindowFocus: true,
  });
  const user = sessionQuery.data?.user ?? null;
  const csrfToken = sessionQuery.data?.csrfToken ?? null;

  useEffect(() => {
    const isProtectedPath =
      pathname === "/app" ||
      pathname.startsWith("/app/") ||
      pathname.startsWith("/settings");
    if (!sessionQuery.isLoading && !user && isProtectedPath) {
      const next = encodeURIComponent(pathname);
      router.replace(`/login?next=${next}`);
    }
  }, [pathname, router, sessionQuery.isLoading, user]);

  const setAuthenticatedSession = useCallback(
    async (authenticatedUser: User, token: string) => {
      await queryClient.cancelQueries({ queryKey: SESSION_QUERY_KEY });
      queryClient.setQueryData<SessionSnapshot>(SESSION_QUERY_KEY, {
        user: authenticatedUser,
        csrfToken: token,
      });
    },
    [queryClient],
  );

  const updateCsrfToken = useCallback(
    (token: string) => {
      queryClient.setQueryData<SessionSnapshot>(
        SESSION_QUERY_KEY,
        (current) => (current ? { ...current, csrfToken: token } : current),
      );
    },
    [queryClient],
  );

  const updateUser = useCallback(
    (updatedUser: User) => {
      queryClient.setQueryData<SessionSnapshot>(
        SESSION_QUERY_KEY,
        (current) =>
          current ? { ...current, user: updatedUser } : current,
      );
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    if (!csrfToken) {
      throw new ApiError("Your session has expired. Please sign in again.", 401);
    }
    await apiRequest<void>("/auth/logout", {
      method: "POST",
      csrfToken,
    });
    queryClient.setQueryData<SessionSnapshot>(SESSION_QUERY_KEY, {
      user: null,
      csrfToken: null,
    });
    router.replace("/login");
    router.refresh();
  }, [csrfToken, queryClient, router]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading: sessionQuery.isLoading,
      csrfToken,
      setAuthenticatedSession,
      updateCsrfToken,
      updateUser,
      logout,
    }),
    [
      user,
      sessionQuery.isLoading,
      csrfToken,
      setAuthenticatedSession,
      updateCsrfToken,
      updateUser,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 30_000 },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthStateProvider>{children}</AuthStateProvider>
    </QueryClientProvider>
  );
}

export function useAuth(): AuthContextValue {
  const auth = useContext(AuthContext);
  if (!auth) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return auth;
}
