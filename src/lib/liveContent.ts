import { useEffect } from "react";
import type { QueryClient } from "@tanstack/react-query";
import axiosInstance from "@/api/axiosConfig";
import { safeStorage } from "@/lib/storage";

/**
 * Keeps every open page in step with the admin:
 * - the server has a "content version" that changes on every admin save (and every catalog change);
 * - pages check it on load, every 30 s while visible, and when the tab gets focus again;
 * - when it changed, all cached data is refetched (the old data stays on screen until the new arrives);
 * - an admin save also tells the other tabs of the same browser at once (BroadcastChannel).
 */
const STORAGE_KEY = "eon-content-version";
const CHANNEL = "eon-content";
const POLL_MS = 30_000;

// Writes that change what visitors see (same rules as the server's ContentVersionMiddleware)
const WATCHED = /^\/?(api\/)?(admin|store|companies|videos)\//;
const IGNORED = /activity|chat|messages|notes|wishlist|cart|reviews|orders\/create|contact|service-tickets|enquir|track|ai-recommend|upload/;

export function isContentWrite(method: string | undefined, url: string | undefined): boolean {
  if (!method || !url || method.toLowerCase() === "get") return false;
  const path = url.replace(/^https?:\/\/[^/]+/, "");
  return WATCHED.test(path) && !IGNORED.test(path);
}

let channel: BroadcastChannel | null = null;
const getChannel = () => {
  if (!channel && typeof BroadcastChannel !== "undefined") channel = new BroadcastChannel(CHANNEL);
  return channel;
};

/** Called after an admin save in this tab */
export function announceContentChange(queryClient: QueryClient) {
  // This tab: mark everything old, so the next page it shows loads fresh data
  queryClient.invalidateQueries({ refetchType: "none" });
  getChannel()?.postMessage("changed");
}

export function useLiveContent(queryClient: QueryClient) {
  useEffect(() => {
    let stopped = false;
    let busy = false;

    const check = async () => {
      if (busy || stopped || document.visibilityState !== "visible") return;
      busy = true;
      try {
        const { data } = await axiosInstance.get<{ version: string }>("/store/content-version/");
        const known = safeStorage.getItem(STORAGE_KEY);
        if (data?.version && data.version !== known) {
          safeStorage.setItem(STORAGE_KEY, data.version);
          // First visit has nothing old to replace; otherwise refetch what is on screen
          if (known) await queryClient.invalidateQueries();
        }
      } catch {
        // offline or server restarting: try again on the next tick
      } finally {
        busy = false;
      }
    };

    void check();
    const timer = window.setInterval(check, POLL_MS);
    const onVisible = () => { if (document.visibilityState === "visible") void check(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);

    // A save in another tab of this browser: refresh now
    const ch = getChannel();
    const onMessage = () => { void queryClient.invalidateQueries(); void check(); };
    ch?.addEventListener("message", onMessage);

    // A save in this tab
    const interceptor = axiosInstance.interceptors.response.use((response) => {
      if (isContentWrite(response.config.method, response.config.url)) announceContentChange(queryClient);
      return response;
    });

    return () => {
      stopped = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
      ch?.removeEventListener("message", onMessage);
      axiosInstance.interceptors.response.eject(interceptor);
    };
  }, [queryClient]);
}
