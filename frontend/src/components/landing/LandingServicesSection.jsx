"use client";

import Link from "next/link";
import { m } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { ServiceIllustration } from "@/components/LandingVisuals";
import { LP_EASE, SERVICE_CARDS } from "./landingData";

export default function LandingServicesSection({ reduced, reveal }) {
  return (
    <section className="lp-section lp-services-section">
      <div className="lp-floating-pill" aria-hidden="true" />
      <div className="lp-container">
        <m.div className="lp-section-head-center" {...reveal}>
          <h2 className="lp-section-title">
            Empowering Cleaner, Safer Neighborhoods Across Every Service
          </h2>
          <p className="lp-section-subtitle">
            From everyday maintenance to community-wide priorities, CivicPulse
            connects residents directly with responsible municipal teams.
          </p>
        </m.div>

        <div className="lp-services-grid">
          {SERVICE_CARDS.map((card, idx) => (
            <m.article
              key={card.key}
              className="lp-service-card"
              initial={reduced ? false : { opacity: 0, y: 26 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.52, delay: idx * 0.08, ease: LP_EASE }}
            >
              <div className={`lp-service-media lp-service-media-${card.key}`}>
                <span className="lp-service-tilt-badge">{card.badge}</span>
                <ServiceIllustration variant={card.key} />
              </div>
              <div className="lp-service-body">
                <h3 className="lp-service-title">
                  <span className="lp-service-dot" aria-hidden="true" />
                  {card.title}
                </h3>
                <p className="lp-service-desc">{card.description}</p>
                <Link href={card.href} className="lp-service-link">
                  <span>{card.cta}</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            </m.article>
          ))}
        </div>
      </div>
    </section>
  );
}
