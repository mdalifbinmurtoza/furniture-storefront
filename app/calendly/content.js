"use client";

import { useRef } from "react";
import Link from "next/link";
import Script from "next/script";
import { ArrowUpRight, ChevronRight } from "lucide-react";

const schedulingUrl = "https://calendly.com/ajoydebgan14/30min?hide_event_type_details=1&hide_gdpr_banner=1";

export default function CalendlyContent() {
  const widget = useRef(null);

  function initializeCalendly() {
    const container = widget.current;
    if (container && !container.querySelector("iframe")) {
      window.Calendly?.initInlineWidget({ url: schedulingUrl, parentElement: container });
    }
  }

  return (
    <main className="calendly-page">
      <section className="calendly-hero">
        <div className="container">
          <nav className="contact-breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link><ChevronRight aria-hidden="true" /><span aria-current="page">Calendly</span></nav>
          <h1>Schedule a meeting</h1>
          <p>Choose a convenient time for a 30-minute appointment.</p>
        </div>
      </section>
      <section className="calendly-scheduling" aria-label="Schedule your appointment">
        <div ref={widget} className="calendly-embed" />
        <Script src="https://assets.calendly.com/assets/external/widget.js" strategy="afterInteractive" onReady={initializeCalendly} />
        <p className="calendly-fallback"><a href={schedulingUrl} target="_blank" rel="noopener noreferrer">Open Calendly directly <ArrowUpRight aria-hidden="true" /></a></p>
      </section>
    </main>
  );
}
