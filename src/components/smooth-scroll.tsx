"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

export function SmoothScrollAndAnimations({
  children,
}: {
  children: ReactNode;
}) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let lenis: Lenis | null = null;
    let tickerCallback: ((time: number) => void) | null = null;

    if (!prefersReducedMotion) {
      lenis = new Lenis({
        lerp: 0.09,
        smoothWheel: true,
        wheelMultiplier: 0.95,
      });

      lenis.on("scroll", ScrollTrigger.update);

      tickerCallback = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(tickerCallback);
      gsap.ticker.lagSmoothing(0);
    }

    const handleAnchorClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!anchor) return;

      const href = anchor.getAttribute("href");
      if (!href || href === "#") return;

      const destination =
        href === "#top" ? document.body : document.querySelector<HTMLElement>(href);
      if (!destination) return;

      event.preventDefault();
      if (lenis) {
        lenis.scrollTo(destination, { offset: href === "#top" ? 0 : -64 });
      } else {
        destination.scrollIntoView({ behavior: "auto" });
      }
    };

    root.addEventListener("click", handleAnchorClick);

    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const ctx = gsap.context(() => {
        // Navbar scroll shadow state
        const nav = root.querySelector<HTMLElement>('[data-gsap="navbar"]');
        if (nav) {
          ScrollTrigger.create({
            start: 24,
            onEnter: () => nav.classList.add("shadow-[0_6px_24px_rgba(0,0,0,0.05)]"),
            onLeaveBack: () =>
              nav.classList.remove("shadow-[0_6px_24px_rgba(0,0,0,0.05)]"),
          });
        }

        // 1. Hero entrance sequence
        const heroTl = gsap.timeline({
          defaults: { ease: "power3.out", duration: 0.75 },
        });

        heroTl
          .from('[data-gsap="hero-title"]', { y: 28, opacity: 0 })
          .from('[data-gsap="hero-sub"]', { y: 18, opacity: 0 }, "-=0.52")
          .from('[data-gsap="hero-cta"]', { y: 16, opacity: 0, scale: 0.96 }, "-=0.5")
          .from(
            '[data-gsap="hero-frame"]',
            { y: 28, opacity: 0, scale: 0.96, duration: 0.85 },
            "-=0.45"
          )
          .from(
            '[data-gsap="hero-float"]',
            { y: 22, opacity: 0, scale: 0.94, stagger: 0.08, duration: 0.65 },
            "-=0.55"
          );

        // Hero floating cards subtle ScrollTrigger parallax (desktop only)
        if (window.innerWidth >= 768) {
          gsap.to('[data-gsap-parallax="up-slow"]', {
            y: -26,
            ease: "none",
            scrollTrigger: {
              trigger: '[data-gsap="hero-collage"]',
              start: "top 80%",
              end: "bottom top",
              scrub: 1,
            },
          });

          gsap.to('[data-gsap-parallax="up-fast"]', {
            y: -44,
            ease: "none",
            scrollTrigger: {
              trigger: '[data-gsap="hero-collage"]',
              start: "top 80%",
              end: "bottom top",
              scrub: 1,
            },
          });

          gsap.to('[data-gsap-parallax="down-subtle"]', {
            y: 18,
            ease: "none",
            scrollTrigger: {
              trigger: '[data-gsap="hero-collage"]',
              start: "top 80%",
              end: "bottom top",
              scrub: 1,
            },
          });
        }

        // Capability strip & 3 spec cards
        gsap.from('[data-gsap="cap-item"]', {
          y: 12,
          opacity: 0,
          stagger: 0.05,
          duration: 0.5,
          ease: "power2.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: '[data-gsap="cap-strip"]',
            start: "top 92%",
            once: true,
            fastScrollEnd: true,
          },
        });

        gsap.from('[data-gsap="stat-card"]', {
          y: 24,
          opacity: 0,
          stagger: 0.1,
          duration: 0.65,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: '[data-gsap="stat-grid"]',
            start: "top 92%",
            once: true,
            fastScrollEnd: true,
          },
        });

        // 2. Transparent Starting Rates header + initial rows
        gsap.from('[data-gsap="pricing-head"]', {
          y: 22,
          opacity: 0,
          duration: 0.65,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: "#pricing",
            start: "top 92%",
            once: true,
            fastScrollEnd: true,
          },
        });

        gsap.from('[data-gsap="pricing-tabs"]', {
          y: 16,
          opacity: 0,
          duration: 0.55,
          ease: "power2.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: '[data-gsap="pricing-tabs"]',
            start: "top 92%",
            once: true,
            fastScrollEnd: true,
          },
        });

        gsap.from('[data-gsap="price-row"]', {
          y: 18,
          opacity: 0,
          stagger: 0.07,
          duration: 0.55,
          ease: "power2.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: '[data-gsap="price-list"]',
            start: "top 92%",
            once: true,
            fastScrollEnd: true,
          },
        });

        // 4. Apple-style From fabric to finish section
        const processSection = root.querySelector<HTMLElement>("#process");
        if (processSection) {
          gsap.from('[data-gsap="process-head"]', {
            y: 22,
            opacity: 0,
            duration: 0.65,
            ease: "power3.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: processSection,
              start: "top 92%",
              once: true,
              fastScrollEnd: true,
            },
          });

          const processTl = gsap.timeline({
            scrollTrigger: {
              trigger: '[data-gsap="process-stage"]',
              start: "top 92%",
              once: true,
              fastScrollEnd: true,
            },
          });

          processTl
            .from('[data-gsap="process-row"]', {
              y: 20,
              opacity: 0,
              stagger: 0.1,
              duration: 0.55,
              ease: "power3.out",
              clearProps: "transform,opacity",
            })
            .from(
              '[data-gsap="process-visual"]',
              {
                y: 24,
                scale: 0.97,
                opacity: 0,
                duration: 0.7,
                ease: "power3.out",
                clearProps: "transform,opacity",
              },
              0.08
            );
        }

        // 5. Quote & Visit split
        gsap.from('[data-gsap="quote-info"]', {
          y: 24,
          opacity: 0,
          duration: 0.65,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: "#quote",
            start: "top 92%",
            once: true,
            fastScrollEnd: true,
          },
        });

        gsap.from('[data-gsap="quote-form"]', {
          y: 24,
          opacity: 0,
          duration: 0.65,
          delay: 0.1,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: "#quote",
            start: "top 92%",
            once: true,
            fastScrollEnd: true,
          },
        });
      }, root);

      return () => ctx.revert();
    });

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        ScrollTrigger.refresh();
      });
    }

    return () => {
      mm.revert();
      root.removeEventListener("click", handleAnchorClick);
      if (tickerCallback) {
        gsap.ticker.remove(tickerCallback);
      }
      lenis?.destroy();
    };
  }, []);

  return <div ref={rootRef}>{children}</div>;
}
