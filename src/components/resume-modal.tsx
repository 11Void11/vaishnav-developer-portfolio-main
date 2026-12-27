import { motion, useReducedMotion } from "framer-motion";
import { Github, Linkedin, Mail, MapPin, Phone, X } from "lucide-react";
import { portfolio } from "@/data/portfolio";
import coatPhoto from "@/assets/optimized/coat.svg";
import { EASE } from "./ui-bits";

/* In-page résumé: a designed popup, not a file download. Everything is
   pulled from portfolio.json, so /admin edits update the résumé too.
   The panel scrolls internally — no overflow on any screen size. */

export function ResumeModal({ onClose }: { onClose: () => void }) {
  const reduceMotion = useReducedMotion();
  const { personal, about, experience, projects, skills, certifications } = portfolio;

  return (
    <motion.div
      className="rd-modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${personal.name} résumé`}
    >
      <motion.article
        className="rd-resume"
        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 70, scale: 0.96, rotateX: 5 }}
        animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
        exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 40, scale: 0.97 }}
        transition={{ duration: 0.5, ease: EASE }}
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="rd-modal-close"
          onClick={onClose}
          aria-label="Close résumé"
        >
          <X className="h-5 w-5" />
        </button>

        <header className="rd-resume-head">
          <div className="rd-resume-photo">
            <img src={coatPhoto} alt={personal.name} width={760} height={988} />
          </div>
          <div className="rd-resume-id">
            <span className="rd-label text-rd-lime">Résumé</span>
            <h3>{personal.name}</h3>
            <p className="rd-resume-role">{personal.role}</p>
            <p className="rd-resume-summary">
              Third-year B.Tech ECE (Data Science) engineer who builds across the
              whole stack — web, AI/ML, backend systems, and cloud. Two
              internships, seven projects, two live in production. I learn the
              tool the problem needs and ship the whole product, not one layer
              of it.
            </p>
            <ul className="rd-resume-contact">
              <li>
                <Mail className="h-4 w-4" />
                <a href={`mailto:${personal.email}`}>{personal.email}</a>
              </li>
              <li>
                <Phone className="h-4 w-4" />
                <a href={`tel:+91${personal.phone}`}>+91 {personal.phone}</a>
              </li>
              <li>
                <Github className="h-4 w-4" />
                <a href={personal.github} target="_blank" rel="noreferrer">
                  github.com/11Void11
                </a>
              </li>
              <li>
                <Linkedin className="h-4 w-4" />
                <a href={personal.linkedin} target="_blank" rel="noreferrer">
                  linkedin.com/in/vaishnav-ack
                </a>
              </li>
              <li>
                <MapPin className="h-4 w-4" /> Chennai / Palakkad, India
              </li>
            </ul>
          </div>
        </header>

        <div className="rd-resume-grid">
          <div className="rd-resume-main">
            <section>
              <h4>Experience</h4>
              {experience.map((item) => (
                <article key={item.company} className="rd-resume-entry">
                  <div className="rd-resume-entry-head">
                    <strong>{item.role}</strong>
                    <span>{item.status}</span>
                  </div>
                  <p className="rd-resume-entry-sub">
                    {item.company} · {item.location} — {item.project}
                  </p>
                  <ul className="rd-points">
                    {item.contributions.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                  <p className="rd-stack">{item.technologies.join(" · ")}</p>
                </article>
              ))}
            </section>

            <section>
              <h4>Selected projects</h4>
              {projects.map((project) => (
                <article key={project.id} className="rd-resume-entry">
                  <div className="rd-resume-entry-head">
                    <strong>{project.title}</strong>
                    {project.links.live && (
                      <a href={project.links.live} target="_blank" rel="noreferrer">
                        Live ↗
                      </a>
                    )}
                  </div>
                  <p>{project.description}</p>
                  <p className="rd-stack">{project.technologies.join(" · ")}</p>
                </article>
              ))}
            </section>
          </div>

          <aside className="rd-resume-side">
            <section>
              <h4>Education</h4>
              <p>
                <strong>{about.academic.course}</strong>
                <br />
                SRM Institute of Science and Technology, Ramapuram
                <br />
                {about.academic.years} · CGPA {about.academic.cgpa}/10
              </p>
            </section>

            <section>
              <h4>Skills</h4>
              {skills.map((group) => (
                <p key={group.title} className="rd-resume-skill">
                  <strong>{group.title}</strong>
                  <span>{group.items.join(", ")}</span>
                </p>
              ))}
            </section>

            <section>
              <h4>Certifications</h4>
              <ul className="rd-resume-certs">
                {certifications.map((cert) => (
                  <li key={cert.name}>
                    <strong>{cert.name}</strong>
                    <span>
                      {cert.issuer}
                      {cert.date ? ` · ${cert.date}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h4>What I bring</h4>
              <ul className="rd-points">
                <li>End-to-end ownership: UI to cloud, one engineer.</li>
                <li>AI with receipts — trust scores, retrieved reasoning, honest limits.</li>
                <li>Production habits: validation, IAM, publish gates, readable logs.</li>
                <li>Fast learner across stacks; ships in public.</li>
              </ul>
            </section>
          </aside>
        </div>
      </motion.article>
    </motion.div>
  );
}
