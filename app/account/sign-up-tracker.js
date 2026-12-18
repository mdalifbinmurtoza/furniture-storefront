"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { consumeSignUpEvent } from "./sign-up-event";
import { readSignUpTrackingContact } from "./actions";
import { signUpCustomerTrackingData } from "../customer-tracking";

export default function SignUpTracker() {
  const pathname = usePathname();

  useEffect(() => {
    consumeSignUpEvent(async (eventId) => signUpCustomerTrackingData(await readSignUpTrackingContact(eventId)));
  }, [pathname]);

  return null;
}
