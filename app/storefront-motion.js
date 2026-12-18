"use client";

import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/dist/ScrollTrigger";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function useStorefrontMotion(scope, productId) {
  useGSAP(() => {
    const main = scope.current;
    if (!main) return;

    const media = gsap.matchMedia(main);

    media.add({
      motion: "(prefers-reduced-motion: no-preference)",
      desktop: "(min-width: 901px) and (hover: hover) and (pointer: fine)",
    }, ({ conditions: { motion, desktop } }) => {
      if (!motion) return;

      const title = main.querySelectorAll("[data-motion-title]");
      if (title.length && window.scrollY < 48 && !window.location.hash) {
        gsap.from(title, {
          y: desktop ? 22 : 10,
          opacity: 0.65,
          duration: desktop ? 0.65 : 0.4,
          stagger: desktop ? 0.09 : 0.045,
          ease: "power2.out",
          clearProps: "transform,opacity",
        });
      }

      main.querySelectorAll("[data-motion-reveal]").forEach((section) => {
        if (section.getBoundingClientRect().top < window.innerHeight * 0.94) return;

        gsap.fromTo(section, {
          y: desktop ? 20 : 10,
          opacity: 0.78,
        }, {
          y: 0,
          opacity: 1,
          duration: desktop ? 0.55 : 0.36,
          ease: "power2.out",
          clearProps: "transform,opacity",
          immediateRender: false,
          scrollTrigger: {
            trigger: section,
            start: desktop ? "top 91%" : "top 94%",
            once: true,
          },
        });
      });

      if (desktop) {
        const progress = main.querySelector("[data-motion-progress]");
        if (progress) {
          gsap.to(progress, {
            scaleX: 1,
            ease: "none",
            scrollTrigger: { start: 0, end: "max", scrub: true },
          });
        }

        main.querySelectorAll(".flash-photo img").forEach((photo) => {
          gsap.fromTo(photo, { scale: 1.07, yPercent: -2 }, {
            scale: 1.07,
            yPercent: 2,
            ease: "none",
            scrollTrigger: {
              trigger: photo.parentElement,
              start: "top bottom",
              end: "bottom top",
              scrub: true,
            },
          });
        });
      }

      // Refresh positions when responsive content or an expanded FAQ changes the page height.
      let refreshFrame;
      const observer = new ResizeObserver(() => {
        cancelAnimationFrame(refreshFrame);
        refreshFrame = requestAnimationFrame(() => ScrollTrigger.refresh());
      });
      observer.observe(main);
      return () => {
        observer.disconnect();
        cancelAnimationFrame(refreshFrame);
      };
    });

    return () => media.revert();
  }, { scope, dependencies: [productId], revertOnUpdate: true });
}
