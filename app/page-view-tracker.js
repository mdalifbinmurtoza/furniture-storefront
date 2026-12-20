"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

function analyticsLocation(pathname, origin) {
  const path = pathname.replace(/^\/account\/orders\/[^/]+\/?$/, "/account/orders/[id]");
  return { path, location: new URL(path, origin).href };
}

function firstReferrer(origin) {
  if (!document.referrer) return "";
  try {
    const referrer = new URL(document.referrer);
    if (!["http:", "https:"].includes(referrer.protocol)) return "";
    if (referrer.origin !== origin) return referrer.origin;
    if (referrer.pathname === "/admin" || referrer.pathname.startsWith("/admin/")) return "";
    return analyticsLocation(referrer.pathname, origin).location;
  } catch {
    return "";
  }
}

export default function PageViewTracker() {
  const pathname = usePathname();
  const previous = useRef(null);

  useEffect(() => {
    if (!pathname || pathname === previous.current?.pathname) return;
    if (pathname === "/admin" || pathname.startsWith("/admin/")) {
      previous.current = { pathname, location: "" };
      return;
    }

    const frame = requestAnimationFrame(() => {
      const { origin } = window.location;
      const { path, location } = analyticsLocation(pathname, origin);
      const referrer = previous.current?.location ?? firstReferrer(origin);
      previous.current = { pathname, location };
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
        event: "page_view",
        page_title: document.title,
        page_path: path,
        page_location: location,
        page_referrer: referrer,
        ecommerce: null,
      });
    });

    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  return null;
}
