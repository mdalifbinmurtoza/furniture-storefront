"use client";

import { useEffect, useRef } from "react";
import { pushEcommerce } from "./ecommerce";

export function useEcommerceImpression(ref, event, ecommerce) {
  const sent = useRef("");
  const signature = JSON.stringify(ecommerce);

  useEffect(() => {
    const target = ref.current;
    const payload = JSON.parse(signature);
    if (!payload?.items?.length) {
      sent.current = "";
      return;
    }
    if (!target || sent.current === signature) return;

    function report() {
      if (sent.current !== signature && pushEcommerce(event, payload)) sent.current = signature;
    }
    if (typeof IntersectionObserver === "undefined") {
      report();
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some(({ isIntersecting }) => isIntersecting)) {
        report();
        observer.disconnect();
      }
    }, { threshold: 0.1 });
    observer.observe(target);
    return () => observer.disconnect();
  }, [ref, event, signature]);
}
