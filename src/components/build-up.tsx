import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionStyle,
  type MotionValue,
} from "framer-motion";
import { useRef, useState, type CSSProperties } from "react";
import { Reveal } from "./ui-bits";

/* ─────────────── "How I build": the parts assemble on scroll ───────────────
   Like the exploded battery/product diagrams: four layers of a product
   fly in and stack into one machine while you scroll, each layer lighting
   up its explanation. This is the anti-"only backend" section: every layer
   is something Vaishnav has actually shipped. */

const LAYERS = [
  {
    id: "experience",
    kicker: "Layer 04 · Experience",
    title: "Interfaces people enjoy",
    body: "React, TanStack, Tailwind, motion design. This page, ClearPitch's map UI, VASNOVA's dashboard — if a human touches it, it should feel fast and look deliberate.",
    tags: ["React", "TypeScript", "Tailwind", "Framer Motion"],
    accent: "#dcff1e",
  },
  {
    id: "intelligence",
    kicker: "Layer 03 · Intelligence",
    title: "AI that shows its work",
    body: "RAG with retrieved reasoning, clustering over $2.5B of transactions, forecasts that publish their own trust score. Models are easy; honest models are the job.",
    tags: ["Python", "TensorFlow", "Scikit-learn", "RAG"],
    accent: "#ff4438",
  },
  {
    id: "systems",
    kicker: "Layer 02 · Systems",
    title: "Backends that hold up",
    body: "A Redis-style store from scratch in C++, Node/MySQL APIs hardened across eight endpoints, schema validation at the edge. Boring error shapes, logs you can read.",
    tags: ["C++", "Node.js", "MySQL", "MongoDB"],
    accent: "#ffb020",
  },
  {
    id: "cloud",
    kicker: "Layer 01 · Cloud",
    title: "Deployed, not just demoed",
    body: "AWS Lambda, DynamoDB, EventBridge and Amplify running ClearPitch hourly; Cloudflare serving this site. Least-privilege IAM, publish gates, real uptime.",
    tags: ["AWS", "Cloudflare", "Lambda", "DynamoDB"],
    accent: "#57c7ff",
  },
] as const;

export function BuildUpSection() {
  const reduceMotion = useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ["start start", "end end"],
  });
  const progress = useSpring(scrollYProgress, { stiffness: 80, damping: 24, mass: 0.4 });

  useMotionValueEvent(progress, "change", (value) => {
    const next = Math.min(
      LAYERS.length - 1,
      Math.max(0, Math.floor(value * LAYERS.length)),
    );
    setActive((current) => (current === next ? current : next));
  });

  if (reduceMotion) {
    return (
      <section className="rd-buildup-static" aria-label="How I build">
        <div className="rd-container">
          <BuildUpHeading />
          <div className="grid gap-5 md:grid-cols-2">
            {LAYERS.map((layer) => (
              <article
                key={layer.id}
                className="rd-card p-7"
                style={{ "--accent": layer.accent } as CSSProperties}
              >
                <span className="rd-label" style={{ color: layer.accent }}>
                  {layer.kicker}
                </span>
                <h3 className="mt-3 text-2xl">{layer.title}</h3>
                <p className="mt-3 text-[16px]">{layer.body}</p>
                <p className="rd-stack mt-5">{layer.tags.join(" · ")}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section aria-label="How I build" className="rd-buildup">
      <div ref={trackRef} className="rd-buildup-track">
        <div className="rd-buildup-sticky">
          <div className="rd-container rd-buildup-grid">
            <div className="rd-buildup-copy">
              <BuildUpHeading />
              <div className="rd-buildup-detail" key={LAYERS[active]!.id}
                style={{ "--accent": LAYERS[active]!.accent } as CSSProperties}>
                <span className="rd-buildup-item-kicker">{LAYERS[active]!.kicker}</span>
                <span className="rd-buildup-detail-title">{LAYERS[active]!.title}</span>
                <p>{LAYERS[active]!.body}</p>
                <span className="rd-buildup-item-tags">{LAYERS[active]!.tags.join(" · ")}</span>
              </div>
              <div className="rd-buildup-rail" aria-hidden="true">
                {LAYERS.map((layer, index) => (
                  <span key={layer.id}
                    className={index <= active ? "rd-buildup-rail-on" : ""}
                    style={{ "--accent": layer.accent } as CSSProperties} />
                ))}
                <em>{String(active + 1).padStart(2, "0")} / 04</em>
              </div>
            </div>

            <div className="rd-buildup-stage" aria-hidden="true">
              <div className="rd-buildup-stack">
                {LAYERS.map((layer, index) => (
                  <LayerSlab
                    key={layer.id}
                    layer={layer}
                    index={index}
                    total={LAYERS.length}
                    progress={progress}
                    active={active === index}
                  />
                ))}
                <div className="rd-buildup-base">
                  <span>one engineer</span>
                  <strong>whole product</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function BuildUpHeading() {
  return (
    <Reveal>
      <span className="rd-label">How I build</span>
      <h2 className="rd-section-title mt-4">
        Every layer. <span className="text-rd-lime">One engineer.</span>
      </h2>
      <p className="rd-section-sub">
        Not just backend. Not just frontend. Scroll and watch the product
        assemble — I can own any layer of it, or all four.
      </p>
    </Reveal>
  );
}

function LayerSlab({
  layer,
  index,
  total,
  progress,
  active,
}: {
  layer: (typeof LAYERS)[number];
  index: number;
  total: number;
  progress: MotionValue<number>;
  active: boolean;
}) {
  // Layer 0 (top/experience) lands last visually but explains first;
  // slabs drop in explanation order, stacking downward.
  const start = index / total;
  const land = start + 0.55 / total;
  const y = useTransform(progress, [start, land], [-260 - index * 40, 0]);
  const rotate = useTransform(progress, [start, land], [index % 2 ? 7 : -7, 0]);
  const opacity = useTransform(progress, [start, start + 0.04 / total, land], [0, 1, 1]);
  const scale = useTransform(progress, [start, land], [0.92, 1]);

  return (
    <motion.div
      className={`rd-buildup-slab${active ? " rd-buildup-slab-active" : ""}`}
      style={
        {
          y,
          rotate,
          opacity,
          scale,
          zIndex: total - index,
          "--accent": layer.accent,
        } as MotionStyle
      }
    >
      <span className="rd-buildup-slab-kicker">{layer.kicker}</span>
      <span className="rd-buildup-slab-title">{layer.title}</span>
    </motion.div>
  );
}
