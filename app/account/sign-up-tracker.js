"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { consumeSignUpEvent } from "./sign-up-event";

export default function SignUpTracker() {
  const pathname = usePathname();

  useEffect(() => {
    consumeSignUpEvent();
  }, [pathname]);

  return null;
}
