import { motion, useReducedMotion, useScroll, useTransform, type MotionStyle } from "framer-motion";
import { ArrowRight, ExternalLink, Github, Play } from "lucide-react";
import { useRef, type CSSProperties, type ReactNode } from "react";
import { portfolio, type Project } from "@/data/portfolio";
import clearpitchAppImage from "@/assets/optimized/clearpitch-app.svg";
import classifierImage from "@/assets/classifier.svg";
import drivenetCarImage from "@/assets/optimized/drivenet-car.svg";
import drivenetWorkflowImage from "@/assets/drivenet-workflow-neatly-arranged.svg";
import microgridWorkflowImage from "@/assets/optimized/microgrid-workflow.svg";
import industrialFaultImage from "@/assets/industrial-fault-diagnosis-rag.svg";
import redisStoreImage from "@/assets/redis-kv-store-minimal.svg";
import solarEnergyImage from "@/assets/optimized/vasnova-solar.svg";
import { ACCENTS, Reveal } from "./ui-bits";

/* Built-in project artwork. New projects added in /admin can paste any image
   URL instead of a key — no code change needed. */
const ARTWORK: Record<string, string[]> = {
  clearpitch: [clearpitchAppImage],
  redis: [redisStoreImage],
  industrial: [industrialFaultImage],
  drivenet: [drivenetCarImage, drivenetWorkflowImage],
  microgrid: [microgridWorkflowImage],
  vasnova: [solarEnergyImage],
  classifier: [classifierImage],
};

function projectImages(project: Project): string[] {
  if (/^https?:\/\//.test(project.image)) return [project.image];
  return ARTWORK[project.image] ?? [];
}

/* ───────────────────── Projects: the stacking deck ─────────────────────
   Redis-style product cards that stack as you scroll: each card pins,
   the next slides over it while the one beneath scales down and dims.
   Every visual is alive — shine sweep, floating chips, pulsing live dot,
   animated signal bars — like the little product GIFs on redis.io. */

export function ProjectsSection({
  onOpenCaseStudy,
}: {
  onOpenCaseStudy: (project: Project) => void;
}) {
  const projects = portfolio.projects;
  return (
    <section id="projects" aria-label="Projects" className="rd-deck-section">
      <div className="rd-container">
        <Reveal>
          <span className="rd-label">Projects</span>
          <h2 className="rd-section-title mt-4">
            Stop stitching. <span className="text-rd-red">Start shipping.</span>
          </h2>
          <p className="rd-section-sub">
            Seven builds across web, AI, systems, and cloud — each one a whole
            product, not a tutorial screenshot. Scroll: the deck stacks itself.
          </p>
        </Reveal>

        <div className="rd-deck">
          {projects.map((project, index) => (
            <DeckCard
              key={project.id}
              project={project}
              index={index}
              total={projects.length}
              onOpenCaseStudy={onOpenCaseStudy}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function DeckCard({
  project,
  index,
  total,
  onOpenCaseStudy,
}: {
  project: Project;
  index: number;
  total: number;
  onOpenCaseStudy: (project: Project) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: wrapRef,
    offset: ["start start", "end start"],
  });
  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.92]);
  const filter = useTransform(
    scrollYProgress,
    [0, 1],
    ["brightness(1) saturate(1)", "brightness(0.55) saturate(0.7)"],
  );
  const accent = ACCENTS[index % ACCENTS.length];

  return (
    <div ref={wrapRef} className="rd-deck-wrap">
      <motion.article
        className="rd-deck-card"
        style={
          {
            top: `calc(var(--deck-top) + ${index * 12}px)`,
            scale: reduceMotion ? 1 : scale,
            filter: reduceMotion ? undefined : filter,
            "--accent": accent,
          } as MotionStyle
        }
      >
        <span className="rd-deck-ghost" aria-hidden="true">
          {String(index + 1).padStart(2, "0")}
        </span>
        <div className="rd-deck-copy">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rd-deck-index">
              {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
            </span>
            <span className="rd-label">
              {project.category}
              {project.badge ? ` · ${project.badge}` : ""}
            </span>
            {project.links.live && (
              <span className="rd-live-pill">
                <i /> Live now
              </span>
            )}
          </div>
          <h3 className="rd-deck-headline">{project.headline}</h3>
          <p className="rd-deck-title">{project.title}</p>
          <p className="rd-deck-desc">{project.description}</p>
          <ul className="rd-points rd-deck-points">
            {project.highlights.slice(0, 3).map((highlight) => (
              <li key={highlight}>{highlight}</li>
            ))}
          </ul>
          <div className="rd-deck-actions">
            <button
              type="button"
              className="rd-learn"
              onClick={() => onOpenCaseStudy(project)}
            >
              Read the case study <ArrowRight className="h-4 w-4" />
            </button>
            <ProjectLinks project={project} compact />
          </div>
          <p className="rd-stack rd-deck-stack">{project.technologies.join(" · ")}</p>
        </div>
        <div className="rd-deck-visual">
          <ProjectVisual project={project} />
        </div>
      </motion.article>
    </div>
  );
}

export function ProjectLinks({
  project,
  compact = false,
}: {
  project: Project;
  compact?: boolean;
}) {
  const links = [
    project.links.live && {
      href: project.links.live,
      label: "Live site",
      icon: <ExternalLink className="h-4 w-4" />,
    },
    project.links.repo && {
      href: project.links.repo,
      label: "GitHub",
      icon: <Github className="h-4 w-4" />,
    },
    project.links.video && {
      href: project.links.video,
      label: "Watch demo",
      icon: <Play className="h-4 w-4" />,
    },
  ].filter(Boolean) as { href: string; label: string; icon: ReactNode }[];

  if (!links.length) return null;
  return (
    <div className={compact ? "rd-project-links rd-project-links-compact" : "rd-project-links"}>
      {links.map((link) => (
        <a
          key={link.label}
          href={link.href}
          target="_blank"
          rel="noreferrer"
          className="rd-project-link"
        >
          {link.icon} {link.label}
        </a>
      ))}
    </div>
  );
}

/* Animated "GIF" visual: artwork + shine sweep + floating metric chips +
   signal bars. Chips come from the project's own technologies/highlights. */
export function ProjectVisual({ project }: { project: Project }) {
  const images = projectImages(project);
  if (!images.length) return null;
  const chips = project.technologies.slice(0, 3);
  const visual = (
    <span
      className={`rd-project-visual rd-anim-visual${images.length > 1 ? " rd-project-visual-slideshow" : ""}`}
      data-image-count={images.length}
    >
      {images.map((src, imageIndex) => (
        <img
          key={src}
          src={src}
          alt={imageIndex === 0 ? project.imageAlt : `${project.imageAlt} — alternate view`}
          className={`rd-project-visual-img rd-project-visual-img-${imageIndex + 1}`}
          loading="lazy"
          decoding="async"
        />
      ))}
      <span className="rd-anim-shine" aria-hidden="true" />
      <span className="rd-anim-bars" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
      </span>
      {chips.map((chip, chipIndex) => (
        <span
          key={chip}
          className={`rd-anim-chip rd-anim-chip-${chipIndex + 1}`}
          aria-hidden="true"
        >
          {chip}
        </span>
      ))}
    </span>
  );
  return project.links.live ? (
    <a
      className="rd-project-visual-link"
      href={project.links.live}
      target="_blank"
      rel="noreferrer"
      aria-label={`Open ${project.title} live site`}
    >
      {visual}
    </a>
  ) : (
    visual
  );
}
