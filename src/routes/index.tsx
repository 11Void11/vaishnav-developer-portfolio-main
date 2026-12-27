import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowUpRight,
  FileText,
  Github,
  Linkedin,
  Mail,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { portfolio, type Project } from "@/data/portfolio";
import coatPhoto from "@/assets/optimized/coat.svg";
import { BuildUpSection } from "@/components/build-up";
import { ChatWidget } from "@/components/chat-widget";
import { ProjectLinks, ProjectsSection, ProjectVisual } from "@/components/project-deck";
import { ResumeModal } from "@/components/resume-modal";
import { EASE, Reveal, SectionHeading } from "@/components/ui-bits";
import {
  siCplusplus, siCloudflare, siGit, siGithub, siLeaflet, siMongodb, siMysql,
  siN8n, siNodedotjs, siPython, siReact, siScikitlearn, siTanstack,
  siTensorflow, siTypescript, siVite,
} from "simple-icons";

const simpleIconMap = {
  siCplusplus, siCloudflare, siGit, siGithub, siLeaflet, siMongodb, siMysql,
  siN8n, siNodedotjs, siPython, siReact, siScikitlearn, siTanstack,
  siTensorflow, siTypescript, siVite,
};

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Vaishnav K | Software Engineer & AI/ML Developer" },
      { name: "description", content: "Vaishnav K builds whatever the problem needs — web, AI, backend systems, and cloud. ClearPitch live on AWS, a from-scratch Redis-style store, explainable RAG, and more." },
      { property: "og:title", content: "Vaishnav K | Software Engineer & AI/ML Developer" },
      { property: "og:description", content: "Whatever you need built, I build it. Web, AI, systems — projects you can open, run, and read." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PortfolioPage,
});

const desktopNav = portfolio.navigation.filter(({ id }) => id !== "home" && id !== "contact");

function PortfolioPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("home");
  const [caseStudy, setCaseStudy] = useState<Project | null>(null);
  const [resumeOpen, setResumeOpen] = useState(false);
  const reduceMotion = useReducedMotion();
  useHeroGridReveal();

  useEffect(() => {
    const sections = portfolio.navigation
      .map(({ id }) => document.getElementById(id))
      .filter((item): item is HTMLElement => item !== null);
    const observers = sections.map((section) => {
      const observer = new IntersectionObserver(
        ([entry]) => { if (entry?.isIntersecting) setActiveSection(section.id); },
        { rootMargin: "-32% 0px -58% 0px" },
      );
      observer.observe(section);
      return observer;
    });
    return () => observers.forEach((observer) => observer.disconnect());
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen || caseStudy || resumeOpen ? "hidden" : "";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setMenuOpen(false); setCaseStudy(null); setResumeOpen(false); }
    };
    const onResize = () => { if (window.innerWidth >= 1200) setMenuOpen(false); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [menuOpen, caseStudy, resumeOpen]);

  const navigateFromMenu = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    setMenuOpen(false);
    document.body.style.overflow = "";
    const headerHeight = document.querySelector<HTMLElement>(".rd-header")?.offsetHeight ?? 0;
    const destination = () =>
      id === "home" ? 0 : Math.max(0, target.getBoundingClientRect().top + window.scrollY - headerHeight);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const startY = window.scrollY;
        window.scrollTo({ top: destination(), behavior: reduceMotion ? "auto" : "smooth" });
        window.setTimeout(() => {
          if (Math.abs(window.scrollY - startY) < 2 && Math.abs(window.scrollY - destination()) > 8) {
            window.scrollTo({ top: destination(), behavior: "instant" as ScrollBehavior });
          }
        }, 400);
      }),
    );
  };

  return (
    <div className="min-h-screen bg-rd-bg text-white">
      <ScrollProgress />
      <aside className="rd-banner" aria-label="Status notice">
        <span className="rd-dot" />
        <span>{portfolio.personal.availability}</span>
      </aside>

      <header className="rd-header">
        <nav className="rd-container rd-nav" aria-label="Main navigation">
          <a className="rd-logo" href="#home" aria-label={`${portfolio.personal.name}, home`}>vaishnav</a>
          <a className="rd-pill" href="#projects"><span className="rd-dot" /> Portfolio</a>
          <div className="rd-nav-links">
            {desktopNav.map(({ id, label }) => (
              <a key={id} href={`#${id}`} className={`rd-nav-link ${activeSection === id ? "rd-nav-link-active" : ""}`}>{label}</a>
            ))}
          </div>
          <div className="rd-nav-right">
            <a className="rd-icon-btn" href={portfolio.personal.github} target="_blank" rel="noreferrer" aria-label="GitHub"><Github className="h-[18px] w-[18px]" /></a>
            <a className="rd-icon-btn" href={portfolio.personal.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn"><Linkedin className="h-[18px] w-[18px]" /></a>
            <a className="rd-btn rd-btn-red rd-btn-nav" href="#contact">Get in touch</a>
          </div>
          <button type="button" className="rd-menubtn" aria-label="Open menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}>
            <span className="rd-menubtn-label">Menu</span>
            <span className="rd-menubtn-icon" aria-hidden="true"><i /><i /><i /><i /></span>
          </button>
        </nav>
      </header>

      <div className={`rd-menu ${menuOpen ? "rd-menu-open" : ""}`} role="dialog" aria-modal="true" aria-label="Menu" aria-hidden={!menuOpen}>
        <div className="rd-menu-top">
          <a className="rd-logo" href="#home" onClick={(event) => navigateFromMenu(event, "home")}>vaishnav</a>
          <button type="button" className="rd-menubtn rd-menubtn-close" aria-label="Close menu" onClick={() => setMenuOpen(false)}>
            <span className="rd-menubtn-label">Close</span>
            <span className="rd-menubtn-icon rd-menubtn-icon-x" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </span>
          </button>
        </div>
        <nav className="rd-menu-links">
          {portfolio.navigation.map(({ id, label }, index) => (
            <a key={id} href={`#${id}`} onClick={(event) => navigateFromMenu(event, id)}
              style={{ transitionDelay: menuOpen ? `${80 + index * 45}ms` : "0ms" }}
              className={`rd-menu-link ${activeSection === id ? "rd-menu-link-active" : ""}`}>
              <span className="flex-1">{label}</span>
              <ArrowUpRight className="h-5 w-5" />
            </a>
          ))}
        </nav>
        <div className="rd-menu-foot">
          <a href="#contact" onClick={(event) => navigateFromMenu(event, "contact")} className="rd-btn rd-btn-red">Get in touch</a>
          <button type="button" className="rd-btn rd-btn-dark"
            onClick={() => { setMenuOpen(false); setResumeOpen(true); }}>
            <FileText className="h-4 w-4" /> View résumé
          </button>
          <div className="rd-menu-social">
            <a className="rd-icon-btn" href={portfolio.personal.github} target="_blank" rel="noreferrer" aria-label="GitHub"><Github className="h-[18px] w-[18px]" /></a>
            <a className="rd-icon-btn" href={portfolio.personal.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn"><Linkedin className="h-[18px] w-[18px]" /></a>
          </div>
        </div>
      </div>

      <Hero reduceMotion={!!reduceMotion} onOpenResume={() => setResumeOpen(true)} />

      <section className="pb-14 pt-4 md:pb-20" aria-label="Technologies and tools">
        <div className="rd-marquee-mask">
          <div className="rd-marquee-track">
            {[0, 1].map((copy) => (
              <div className="rd-marquee-group" key={copy} aria-hidden={copy > 0}>
                {portfolio.technologies.map((technology) => (
                  <div className="rd-marquee-item" key={`${copy}-${technology.name}`}>
                    <SimpleLogo iconName={technology.simpleIcon} />
                    <span>{technology.name}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
        <p className="mt-10 px-6 text-center text-base text-rd-sub">
          The stack behind the work below — every layer of it, one engineer.
        </p>
      </section>

      <BuildUpSection />

      <ProjectsSection onOpenCaseStudy={setCaseStudy} />

      <section className="bg-rd-deep py-16 md:py-24" id="about">
        <div className="rd-container grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <Reveal>
              <span className="rd-label">About</span>
              <h2 className="mt-4 text-4xl md:text-[48px] md:leading-[1.1]">
                Learn by building. <span className="text-rd-red">Ship what matters.</span>
              </h2>
            </Reveal>
          </div>
          <div className="lg:col-span-7">
            <div className="max-w-[640px] space-y-5">
              {portfolio.about.paragraphs.map((paragraph, index) => (
                <Reveal key={paragraph} delay={index * 0.08}>
                  <p className="text-[18px]">{paragraph}</p>
                </Reveal>
              ))}
            </div>
            <Reveal delay={0.15}>
              <dl className="rd-facts">
                <div><dt className="rd-label rd-label-mute">Degree</dt><dd>{portfolio.about.academic.course}</dd></div>
                <div><dt className="rd-label rd-label-mute">Years</dt><dd className="font-mono">{portfolio.about.academic.years}</dd></div>
                <div><dt className="rd-label rd-label-mute">CGPA</dt><dd className="font-mono">{portfolio.about.academic.cgpa} / 10</dd></div>
              </dl>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24" id="experience">
        <div className="rd-container">
          <SectionHeading>Proven in <span className="text-rd-lime">production</span>.</SectionHeading>
          <div className="grid gap-6 lg:grid-cols-2">
            {portfolio.experience.map((item, index) => (
              <Reveal key={item.company} delay={index * 0.1} className="h-full">
                <article className={`rd-card rd-experience-card flex h-full flex-col p-8 md:p-10 ${item.company.toLowerCase().includes("beau roi") ? "rd-experience-card-beau-roi" : "rd-experience-card-unified"}`}>
                  <span className="rd-exp-mark" aria-hidden="true">
                    {item.company.split(" ").map((word) => word[0]).join("").slice(0, 2)}
                  </span>
                  <div className="mb-6 flex flex-wrap items-baseline justify-between gap-4">
                    <span className="rd-label text-rd-red">{item.company}</span>
                    <span className="font-mono text-xs tracking-wider text-rd-lime">{item.status}</span>
                  </div>
                  <h3 className="text-2xl leading-tight">{item.role}</h3>
                  <p className="mb-5 mt-2 text-[16px] text-rd-mute">{item.location}</p>
                  <p className="mb-4 text-[16px] text-white">{item.project}</p>
                  <ul className="rd-points mb-8 text-rd-sub">
                    {item.contributions.map((contribution) => <li key={contribution}>{contribution}</li>)}
                  </ul>
                  <p className="rd-stack mt-auto border-t border-rd-line pt-6">{item.technologies.join(" · ")}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-rd-deep py-16 md:py-24" id="skills">
        <div className="rd-container">
          <SectionHeading className="mb-4">Skills, with <span className="text-rd-lime">receipts</span>.</SectionHeading>
          <Reveal>
            <p className="mb-12 max-w-2xl text-[18px]">
              No percentage bars, no “expert in everything”. Every group below names the project or job
              where the skill was actually used.
            </p>
          </Reveal>
          <div className="rd-skill-rows">
            {portfolio.skills.map((group, groupIndex) => (
              <Reveal key={group.title} delay={groupIndex * 0.05}>
                <div className="rd-skill-row">
                  <div>
                    <h3 className="rd-skill-title">{group.title}</h3>
                    <p className="rd-skill-proof">{group.proof}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {group.items.map((skill, index) => (
                      <motion.span key={skill} className="rd-chip"
                        initial={reduceMotion ? false : { opacity: 0, y: 14, scale: 0.92 }}
                        whileInView={{ opacity: 1, y: 0, scale: 1 }}
                        viewport={{ once: true, margin: "-40px" }}
                        transition={{ duration: 0.45, delay: index * 0.045, ease: EASE }}
                        whileHover={reduceMotion ? {} : { y: -3, scale: 1.05 }}>
                        {skill}
                      </motion.span>
                    ))}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24" id="certifications">
        <div className="rd-container">
          <SectionHeading>Credentials</SectionHeading>
          <ul className="rd-ledger">
            {portfolio.certifications.map((cert, index) => (
              <Reveal key={cert.name} delay={index * 0.05}>
                <li className="rd-ledger-row">
                  <div>
                    <h3 className="text-lg">{cert.name}</h3>
                    <p className="mt-1 text-[15px] text-rd-mute">{cert.issuer}</p>
                  </div>
                  {cert.date && <span className="whitespace-nowrap font-mono text-xs text-rd-mute">{cert.date}</span>}
                </li>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-rd-deep py-20 md:py-28" id="contact">
        <div className="rd-container text-center">
          <Reveal>
            <h2 className="font-sans text-[clamp(34px,5.4vw,80px)] font-bold uppercase leading-[1.02] tracking-[-0.03em]">
              {portfolio.contact.heading}
            </h2>
            <p className="mx-auto mb-10 mt-6 max-w-xl text-[19px] text-white">{portfolio.contact.body}</p>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="mb-12 flex flex-wrap items-center justify-center gap-4">
              <a href={`mailto:${portfolio.personal.email}`} className="rd-btn rd-btn-red">
                <Mail className="h-4 w-4" /> Start a conversation
              </a>
              <button type="button" onClick={() => setResumeOpen(true)} className="rd-btn rd-btn-dark">
                <FileText className="h-4 w-4" /> View résumé
              </button>
            </div>
            <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-center gap-x-8 gap-y-3 border-t border-rd-line pt-8 text-[15px] text-rd-sub">
              <a href={`mailto:${portfolio.personal.email}`} className="transition-colors hover:text-white">{portfolio.personal.email}</a>
              <a href={`tel:+91${portfolio.personal.phone}`} className="transition-colors hover:text-white">+91 {portfolio.personal.phone}</a>
              <a href={portfolio.personal.github} target="_blank" rel="noreferrer" className="transition-colors hover:text-white">GitHub</a>
              <a href={portfolio.personal.linkedin} target="_blank" rel="noreferrer" className="transition-colors hover:text-white">LinkedIn</a>
            </div>
          </Reveal>
        </div>
      </section>

      <footer className="border-t border-rd-line-soft bg-[#050f15] px-6 py-8 text-sm text-rd-mute">
        <div className="rd-container flex flex-col items-center justify-between gap-4 px-0 sm:flex-row">
          <div className="flex items-center gap-3">
            <span className="font-logo text-2xl text-rd-red">vaishnav</span>
            <span>React + TanStack on Cloudflare. Content lives in one JSON file.</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="/admin" className="transition-colors hover:text-white">Edit content</a>
            <a href="#home" className="transition-colors hover:text-white">Back to top ↑</a>
            <span>© {new Date().getFullYear()} {portfolio.personal.name}</span>
          </div>
        </div>
      </footer>

      <ChatWidget />

      <AnimatePresence>
        {resumeOpen && <ResumeModal onClose={() => setResumeOpen(false)} />}
        {caseStudy && (
          <motion.div className="rd-modal-backdrop"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setCaseStudy(null)} role="dialog" aria-modal="true"
            aria-label={`${caseStudy.title} case study`}>
            <motion.article className="rd-modal"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 60, scale: 0.96, rotateX: 6 }}
              animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 40, scale: 0.97 }}
              transition={{ duration: 0.5, ease: EASE }}
              onClick={(event) => event.stopPropagation()}>
              <button type="button" className="rd-modal-close" onClick={() => setCaseStudy(null)} aria-label="Close case study">
                <X className="h-5 w-5" />
              </button>
              <span className="rd-label">{caseStudy.category}{caseStudy.badge ? ` · ${caseStudy.badge}` : ""}</span>
              <h3 className="mt-4 text-3xl leading-tight md:text-4xl">{caseStudy.headline}</h3>
              <p className="mt-2 text-[15px] text-rd-mute">{caseStudy.title}</p>
              <ProjectVisual project={caseStudy} />
              <div className="mt-8 grid gap-8 md:grid-cols-2">
                <div>
                  <span className="rd-label text-rd-red">The problem</span>
                  <p className="mt-3 text-[16px]">{caseStudy.problem}</p>
                </div>
                <div>
                  <span className="rd-label text-rd-lime">How it works</span>
                  <p className="mt-3 text-[16px]">{caseStudy.architecture}</p>
                </div>
              </div>
              <ul className="rd-points mt-8">
                {caseStudy.highlights.map((highlight) => <li key={highlight}>{highlight}</li>)}
              </ul>
              {caseStudy.status && (
                <p className="rd-status-note">
                  <span className="rd-label rd-label-mute">Honest status</span><br />{caseStudy.status}
                </p>
              )}
              <p className="rd-stack mt-6 border-t border-rd-line pt-5">{caseStudy.technologies.join(" · ")}</p>
              <ProjectLinks project={caseStudy} />
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ───────────────────────── Hero ───────────────────────── */

function Hero({ reduceMotion, onOpenResume }: { reduceMotion: boolean; onOpenResume: () => void }) {
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const artY = useTransform(scrollYProgress, [0, 1], [0, 60]);
  const copyY = useTransform(scrollYProgress, [0, 1], [0, -40]);

  return (
    <section className="rd-hero" id="home" ref={heroRef}>
      <div className="rd-container rd-hero-grid">
        <motion.div className="rd-hero-copy"
          style={reduceMotion ? {} : { y: copyY }}>
          <motion.p className="rd-eyebrow"
            initial={reduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE }}>
            {portfolio.hero.eyebrow}
          </motion.p>

          <h1 className="rd-headline">
            {portfolio.hero.headlineLines.map((line, index) => (
              <span className="rd-line-mask" key={line}>
                <motion.span
                  className={`rd-line-inner ${index === 1 ? "text-rd-red" : index === 2 ? "text-rd-lime" : ""}`}
                  initial={reduceMotion ? false : { y: "112%", rotate: 2.5 }}
                  animate={{ y: "0%", rotate: 0 }}
                  transition={{ duration: 0.95, delay: 0.12 + index * 0.13, ease: EASE }}>
                  {line}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.p className="rd-hero-sub"
            initial={reduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.5, ease: EASE }}>
            {portfolio.hero.introduction}
          </motion.p>

          <motion.div className="rd-hero-ctas"
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.62, ease: EASE }}>
            <motion.a href="#projects" className="rd-btn rd-btn-red"
              whileHover={reduceMotion ? {} : { scale: 1.045 }} whileTap={{ scale: 0.97 }}>
              See the projects
            </motion.a>
            <motion.button type="button" onClick={onOpenResume} className="rd-btn rd-btn-dark"
              whileHover={reduceMotion ? {} : { scale: 1.045 }} whileTap={{ scale: 0.97 }}>
              <FileText className="h-4 w-4" /> View résumé
            </motion.button>
          </motion.div>

          <motion.dl className="rd-hero-stats"
            initial={reduceMotion ? false : { opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.78, ease: EASE }}>
            {portfolio.hero.stats.map((stat) => (
              <div key={stat.label}>
                <dd><CountUp value={stat.value} reduceMotion={reduceMotion} /></dd>
                <dt>{stat.label}</dt>
              </div>
            ))}
          </motion.dl>
        </motion.div>

        <motion.figure className="rd-hero-photo"
          style={reduceMotion ? {} : { y: artY }}
          initial={reduceMotion ? false : { opacity: 0, y: 50, rotate: 3 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          transition={{ duration: 1, delay: 0.25, ease: EASE }}>
          <div className="rd-hero-photo-frame">
            <img src={coatPhoto} alt={portfolio.personal.name}
              fetchPriority="high" decoding="async" width={760} height={988} />
            <span className="rd-hero-photo-shine" aria-hidden="true" />
          </div>
          <span className="rd-hero-chip rd-hero-chip-1" aria-hidden="true">Web · AI · Cloud</span>
          <span className="rd-hero-chip rd-hero-chip-2" aria-hidden="true">
            <i /> 2 projects live now
          </span>
          <span className="rd-hero-chip rd-hero-chip-3" aria-hidden="true">CGPA 9.55</span>
        </motion.figure>
      </div>
    </section>
  );
}

function CountUp({ value, reduceMotion }: { value: string; reduceMotion: boolean }) {
  const [display, setDisplay] = useState(reduceMotion ? value : "0");
  useEffect(() => {
    if (reduceMotion) return;
    const numeric = Number.parseFloat(value);
    if (Number.isNaN(numeric)) { setDisplay(value); return; }
    const decimals = value.includes(".") ? value.split(".")[1]!.length : 0;
    let frame = 0;
    const start = performance.now() + 800;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / 1300));
      const eased = 1 - Math.pow(1 - t, 4);
      setDisplay((numeric * eased).toFixed(decimals));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, reduceMotion]);
  return <span>{display}</span>;
}

/* ───────────────────────── Shared bits ───────────────────────── */

function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.3 });
  return <motion.div className="rd-scroll-progress" style={{ scaleX }} aria-hidden="true" />;
}

function SimpleLogo({ iconName }: { iconName: string }) {
  const icon = simpleIconMap[iconName as keyof typeof simpleIconMap];
  if (!icon) return null;
  return (
    <svg className="h-7 w-7 fill-current" role="img" aria-label={`${icon.title} logo`} viewBox="0 0 24 24">
      <path d={icon.path} />
    </svg>
  );
}

/* Writes the pointer position into --mouse-x / --mouse-y on .rd-hero. Visuals live in CSS. */
function useHeroGridReveal() {
  useEffect(() => {
    const hero = document.querySelector<HTMLElement>(".rd-hero");
    if (!hero) return;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!finePointer.matches || reducedMotion.matches) return;

    let frame = 0;
    let snapFrame1 = 0;
    let snapFrame2 = 0;
    let x = 0;
    let y = 0;

    const paint = () => {
      frame = 0;
      hero.style.setProperty("--mouse-x", `${x}px`);
      hero.style.setProperty("--mouse-y", `${y}px`);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const rect = hero.getBoundingClientRect();
      x = event.clientX - rect.left;
      y = event.clientY - rect.top;
      if (hero.getAttribute("data-grid-active") !== "true") {
        hero.setAttribute("data-grid-snap", "true");
        hero.style.setProperty("--mouse-x", `${x}px`);
        hero.style.setProperty("--mouse-y", `${y}px`);
        hero.setAttribute("data-grid-active", "true");
        snapFrame1 = requestAnimationFrame(() => {
          snapFrame2 = requestAnimationFrame(() => { hero.removeAttribute("data-grid-snap"); });
        });
        return;
      }
      if (!frame) frame = requestAnimationFrame(paint);
    };

    const onLeave = () => { hero.setAttribute("data-grid-active", "false"); };

    hero.addEventListener("pointermove", onMove, { passive: true });
    hero.addEventListener("pointerleave", onLeave);
    hero.addEventListener("pointercancel", onLeave);

    return () => {
      hero.removeEventListener("pointermove", onMove);
      hero.removeEventListener("pointerleave", onLeave);
      hero.removeEventListener("pointercancel", onLeave);
      if (frame) cancelAnimationFrame(frame);
      if (snapFrame1) cancelAnimationFrame(snapFrame1);
      if (snapFrame2) cancelAnimationFrame(snapFrame2);
      hero.removeAttribute("data-grid-active");
      hero.removeAttribute("data-grid-snap");
      hero.style.removeProperty("--mouse-x");
      hero.style.removeProperty("--mouse-y");
    };
  }, []);
}
