import { useEffect, useMemo, useState, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { portfolioJson, type PortfolioContent, type Project } from "@/data/portfolio";

/**
 * Content Studio (/admin)
 * -----------------------
 * Edit every word on the portfolio without touching code. All content lives
 * in src/content/portfolio.json. Publishing commits that one file to GitHub,
 * which triggers the Cloudflare redeploy automatically.
 *
 * The GitHub token is kept only in this browser tab's session storage and is
 * sent only to api.github.com. Use a fine-grained token limited to this one
 * repository with Contents: read & write.
 */

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Content Studio | Vaishnav K" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminPage,
});

const DRAFT_KEY = "portfolio-content-draft-v1";
const TOKEN_KEY = "portfolio-github-token";
const IMAGE_KEYS = ["clearpitch", "redis", "industrial", "drivenet", "microgrid", "vasnova", "classifier"];

type Tab = "projects" | "skills" | "experience" | "certifications" | "site";

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "project";
}

function emptyProject(): Project {
  return {
    id: `project-${Date.now().toString(36)}`,
    tab: "New problem",
    headline: "One line that makes people stop scrolling.",
    title: "New Project",
    category: "Category",
    badge: "",
    description: "What it is, in two honest sentences.",
    problem: "The problem it solves.",
    architecture: "How it works under the hood.",
    highlights: ["First highlight", "Second highlight"],
    technologies: ["Python"],
    image: "classifier",
    imageAlt: "Project artwork",
    links: { live: "", repo: "", video: "" },
    status: "",
  };
}

function AdminPage() {
  const [content, setContent] = useState<PortfolioContent>(() => clone(portfolioJson) as PortfolioContent);
  const [tab, setTab] = useState<Tab>("projects");
  const [selected, setSelected] = useState(0);
  const [dirty, setDirty] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);
  const [status, setStatus] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [token, setToken] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [lockError, setLockError] = useState("");
  const [repo, setRepo] = useState("11Void11/vaishnav-developer-portfolio-main");
  const [branch, setBranch] = useState("main");

  useEffect(() => {
    try {
      const draft = window.localStorage.getItem(DRAFT_KEY);
      if (draft) {
        setContent(JSON.parse(draft) as PortfolioContent);
        setDraftRestored(true);
        setDirty(true);
      }
      const saved = window.sessionStorage.getItem(TOKEN_KEY) ?? "";
      setToken(saved);
      if (saved) void verifyToken(saved, true);
    } catch {
      /* storage unavailable — stay locked */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Owner-only gate: the studio unlocks only when GitHub confirms this
     token can write to the portfolio repository. Visitors without the
     owner's token see nothing but this lock screen. */
  const verifyToken = async (candidate: string, silent = false) => {
    if (!candidate.trim()) {
      if (!silent) setLockError("Paste your GitHub fine-grained token to unlock.");
      return;
    }
    setUnlocking(true);
    setLockError("");
    try {
      const response = await fetch(`https://api.github.com/repos/${repo.trim()}`, {
        headers: {
          Authorization: `Bearer ${candidate.trim()}`,
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
        },
      });
      if (!response.ok) throw new Error(`GitHub said ${response.status}`);
      const data = (await response.json()) as { permissions?: { push?: boolean } };
      if (data.permissions && data.permissions.push === false) {
        throw new Error("This token cannot write to the repository.");
      }
      window.sessionStorage.setItem(TOKEN_KEY, candidate.trim());
      setToken(candidate.trim());
      setUnlocked(true);
    } catch (error) {
      setUnlocked(false);
      if (!silent) {
        setLockError(
          `Could not unlock (${error instanceof Error ? error.message : "network error"}). ` +
            "Use a fine-grained token for only this repo with Contents: read & write.",
        );
      }
    } finally {
      setUnlocking(false);
    }
  };

  const update = (next: PortfolioContent) => {
    setContent(next);
    setDirty(true);
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const mutate = (fn: (draft: PortfolioContent) => void) => {
    const next = clone(content);
    fn(next);
    update(next);
  };

  const jsonText = useMemo(() => JSON.stringify(content, null, 2) + "\n", [content]);
  const project = content.projects[Math.min(selected, content.projects.length - 1)];

  const downloadJson = () => {
    const blob = new Blob([jsonText], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "portfolio.json";
    a.click();
    URL.revokeObjectURL(url);
    setStatus("Downloaded portfolio.json — replace src/content/portfolio.json with it and commit.");
  };

  const copyJson = async () => {
    await navigator.clipboard.writeText(jsonText);
    setStatus("Content JSON copied to clipboard.");
  };

  const importJson = (file: File) => {
    file.text().then((text) => {
      try {
        const parsed = JSON.parse(text) as PortfolioContent;
        if (!Array.isArray(parsed.projects)) throw new Error("missing projects array");
        update(parsed);
        setSelected(0);
        setStatus(`Imported ${parsed.projects.length} projects from ${file.name}. Review, then publish.`);
      } catch (error) {
        setStatus(`Import failed: ${error instanceof Error ? error.message : "invalid JSON"}`);
      }
    });
  };

  const publish = async () => {
    if (!token.trim()) {
      setStatus("Paste a GitHub fine-grained token first (Contents: read & write, this repo only).");
      return;
    }
    setPublishing(true);
    setStatus("Publishing to GitHub…");
    try {
      window.sessionStorage.setItem(TOKEN_KEY, token.trim());
      const path = "src/content/portfolio.json";
      const api = `https://api.github.com/repos/${repo.trim()}/contents/${path}`;
      const headers = {
        Authorization: `Bearer ${token.trim()}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      };
      const current = await fetch(`${api}?ref=${encodeURIComponent(branch)}`, { headers });
      let sha: string | undefined;
      if (current.ok) {
        sha = ((await current.json()) as { sha?: string }).sha;
      } else if (current.status !== 404) {
        throw new Error(`GitHub read failed (${current.status}). Check the token and repo name.`);
      }
      const bytes = new TextEncoder().encode(jsonText);
      let binary = "";
      for (let i = 0; i < bytes.length; i += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      }
      const encoded = btoa(binary);
      const response = await fetch(api, {
        method: "PUT",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({
          message: "content: update portfolio via Content Studio",
          content: encoded,
          branch,
          ...(sha ? { sha } : {}),
        }),
      });
      if (!response.ok) {
        const detail = (await response.json().catch(() => ({}))) as { message?: string };
        throw new Error(`GitHub publish failed (${response.status}) ${detail.message ?? ""}`);
      }
      setDirty(false);
      setDraftRestored(false);
      window.localStorage.removeItem(DRAFT_KEY);
      setStatus("Published. GitHub committed the content file — Cloudflare is redeploying the site now (usually under two minutes).");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Publish failed.");
    } finally {
      setPublishing(false);
    }
  };

  const discardDraft = () => {
    window.localStorage.removeItem(DRAFT_KEY);
    setContent(clone(portfolioJson) as PortfolioContent);
    setDirty(false);
    setDraftRestored(false);
    setSelected(0);
    setStatus("Draft discarded. Showing the currently published content.");
  };

  if (!unlocked) {
    return (
      <main className="rd-admin rd-admin-locked">
        <section className="rd-admin-lock">
          <a href="/" className="rd-logo">vaishnav</a>
          <span className="rd-admin-lock-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <rect x="4" y="10" width="16" height="10" rx="2" />
              <path d="M8 10V7a4 4 0 0 1 8 0v3" />
            </svg>
          </span>
          <h1>Owner only</h1>
          <p>
            This is Vaishnav's private Content Studio. It unlocks only with his
            GitHub token, verified against the portfolio repository — visitors
            cannot view or change anything here.
          </p>
          <label className="rd-admin-lock-field">
            <span>GitHub fine-grained token</span>
            <input
              type="password"
              value={token}
              autoComplete="off"
              placeholder="github_pat_…"
              onChange={(event) => setToken(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") void verifyToken(token);
              }}
            />
          </label>
          {lockError && <p className="rd-admin-lock-error">{lockError}</p>}
          <button
            type="button"
            className="rd-btn rd-btn-red"
            disabled={unlocking}
            onClick={() => void verifyToken(token)}
          >
            {unlocking ? "Verifying with GitHub…" : "Unlock Content Studio"}
          </button>
          <a href="/" className="rd-admin-lock-back">← Back to the portfolio</a>
        </section>
      </main>
    );
  }

  return (
    <main className="rd-admin">
      <header className="rd-admin-head">
        <div>
          <a href="/" className="rd-logo">vaishnav</a>
          <h1>Content Studio</h1>
          <p>
            Add a project, fix a typo, update a skill — no code. Everything on the site comes from one
            content file. Publish commits it to GitHub and Cloudflare redeploys automatically.
          </p>
          {draftRestored && <p className="rd-admin-note">Restored your unsaved draft from this browser.</p>}
          {dirty && <p className="rd-admin-note">Unsaved changes — draft auto-saves in this browser as you type.</p>}
        </div>
        <div className="rd-admin-actions">
          <button type="button" className="rd-btn rd-btn-dark" onClick={downloadJson}>Download JSON</button>
          <button type="button" className="rd-btn rd-btn-dark" onClick={copyJson}>Copy JSON</button>
          <label className="rd-btn rd-btn-dark rd-admin-import">
            Import JSON
            <input type="file" accept="application/json" hidden
              onChange={(event) => event.target.files?.[0] && importJson(event.target.files[0])} />
          </label>
          {dirty && (
            <button type="button" className="rd-btn rd-btn-dark" onClick={discardDraft}>Discard draft</button>
          )}
        </div>
      </header>

      <nav className="rd-admin-tabs" aria-label="Content sections">
        {(["projects", "skills", "experience", "certifications", "site"] as Tab[]).map((item) => (
          <button key={item} type="button" onClick={() => setTab(item)}
            className={tab === item ? "rd-admin-tab rd-admin-tab-active" : "rd-admin-tab"}>
            {item[0]!.toUpperCase() + item.slice(1)}
            {item === "projects" && ` (${content.projects.length})`}
          </button>
        ))}
      </nav>

      {tab === "projects" && (
        <div className="rd-admin-grid">
          <aside className="rd-admin-list">
            {content.projects.map((item, index) => (
              <button key={item.id} type="button" onClick={() => setSelected(index)}
                className={index === selected ? "rd-admin-list-item rd-admin-list-active" : "rd-admin-list-item"}>
                <span className="rd-admin-list-index">{String(index + 1).padStart(2, "0")}</span>
                <span>
                  <strong>{item.title}</strong>
                  <small>{item.tab}</small>
                </span>
              </button>
            ))}
            <button type="button" className="rd-btn rd-btn-red rd-admin-add"
              onClick={() => {
                mutate((draft) => { draft.projects.push(emptyProject()); });
                setSelected(content.projects.length);
              }}>
              + Add project
            </button>
            <p className="rd-admin-hint">
              Order here is the fly-through order on the site. First card is the one visitors land on.
            </p>
          </aside>

          {project && (
            <section className="rd-admin-editor" aria-label="Project editor">
              <div className="rd-admin-row-actions">
                <button type="button" disabled={selected === 0}
                  onClick={() => { mutate((d) => { const [p] = d.projects.splice(selected, 1); d.projects.splice(selected - 1, 0, p!); }); setSelected(selected - 1); }}>
                  ↑ Move up
                </button>
                <button type="button" disabled={selected === content.projects.length - 1}
                  onClick={() => { mutate((d) => { const [p] = d.projects.splice(selected, 1); d.projects.splice(selected + 1, 0, p!); }); setSelected(selected + 1); }}>
                  ↓ Move down
                </button>
                <button type="button"
                  onClick={() => mutate((d) => { const copy = clone(d.projects[selected]!); copy.id = `${copy.id}-copy`; copy.title += " (copy)"; d.projects.splice(selected + 1, 0, copy); })}>
                  Duplicate
                </button>
                <button type="button" className="rd-admin-danger"
                  onClick={() => {
                    if (!window.confirm(`Delete “${project.title}” from the portfolio?`)) return;
                    mutate((d) => { d.projects.splice(selected, 1); });
                    setSelected(Math.max(0, selected - 1));
                  }}>
                  Delete
                </button>
              </div>

              <Field label="Headline (the big line on the card)">
                <input value={project.headline} onChange={(e) => mutate((d) => { d.projects[selected]!.headline = e.target.value; })} />
              </Field>
              <div className="rd-admin-two">
                <Field label="Project title">
                  <input value={project.title}
                    onChange={(e) => mutate((d) => { d.projects[selected]!.title = e.target.value; d.projects[selected]!.id = slugify(e.target.value); })} />
                </Field>
                <Field label="Tab / ghost word">
                  <input value={project.tab} onChange={(e) => mutate((d) => { d.projects[selected]!.tab = e.target.value; })} />
                </Field>
                <Field label="Category">
                  <input value={project.category} onChange={(e) => mutate((d) => { d.projects[selected]!.category = e.target.value; })} />
                </Field>
                <Field label="Badge (e.g. Live on AWS)">
                  <input value={project.badge} onChange={(e) => mutate((d) => { d.projects[selected]!.badge = e.target.value; })} />
                </Field>
              </div>
              <Field label="Description (card copy)">
                <textarea rows={3} value={project.description} onChange={(e) => mutate((d) => { d.projects[selected]!.description = e.target.value; })} />
              </Field>
              <Field label="Highlights (one per line, first 4 show on the card)">
                <textarea rows={4} value={project.highlights.join("\n")}
                  onChange={(e) => mutate((d) => { d.projects[selected]!.highlights = e.target.value.split("\n").filter(Boolean); })} />
              </Field>
              <Field label="Technologies (comma separated)">
                <input value={project.technologies.join(", ")}
                  onChange={(e) => mutate((d) => { d.projects[selected]!.technologies = e.target.value.split(",").map((s) => s.trim()).filter(Boolean); })} />
              </Field>
              <div className="rd-admin-two">
                <Field label="Image — built-in key or paste any image URL">
                  <input value={project.image} list="image-keys" placeholder={IMAGE_KEYS.join(" / ")}
                    onChange={(e) => mutate((d) => { d.projects[selected]!.image = e.target.value; })} />
                  <datalist id="image-keys">{IMAGE_KEYS.map((key) => <option key={key} value={key} />)}</datalist>
                </Field>
                <Field label="Image alt text">
                  <input value={project.imageAlt} onChange={(e) => mutate((d) => { d.projects[selected]!.imageAlt = e.target.value; })} />
                </Field>
                <Field label="Live site URL">
                  <input value={project.links.live} placeholder="https://…"
                    onChange={(e) => mutate((d) => { d.projects[selected]!.links.live = e.target.value; })} />
                </Field>
                <Field label="GitHub repo URL">
                  <input value={project.links.repo} placeholder="https://github.com/…"
                    onChange={(e) => mutate((d) => { d.projects[selected]!.links.repo = e.target.value; })} />
                </Field>
                <Field label="Demo video URL">
                  <input value={project.links.video} placeholder="https://youtu.be/…"
                    onChange={(e) => mutate((d) => { d.projects[selected]!.links.video = e.target.value; })} />
                </Field>
              </div>
              <Field label="The problem (case study)">
                <textarea rows={3} value={project.problem} onChange={(e) => mutate((d) => { d.projects[selected]!.problem = e.target.value; })} />
              </Field>
              <Field label="How it works (case study)">
                <textarea rows={5} value={project.architecture} onChange={(e) => mutate((d) => { d.projects[selected]!.architecture = e.target.value; })} />
              </Field>
              <Field label="Novelty (what makes this project new — shown on card & case study)">
                <textarea rows={2} value={project.status} onChange={(e) => mutate((d) => { d.projects[selected]!.status = e.target.value; })} />
              </Field>

              <div className="rd-admin-preview">
                <span className="rd-label">Card preview</span>
                <h3>{project.headline}</h3>
                <p className="rd-fly-title">{project.title}</p>
                <p>{project.description}</p>
                <p className="rd-stack">{project.technologies.join(" · ")}</p>
              </div>
            </section>
          )}
        </div>
      )}

      {tab === "skills" && (
        <section className="rd-admin-editor rd-admin-wide">
          {content.skills.map((group, index) => (
            <div key={index} className="rd-admin-block">
              <div className="rd-admin-two">
                <Field label="Group title">
                  <input value={group.title} onChange={(e) => mutate((d) => { d.skills[index]!.title = e.target.value; })} />
                </Field>
                <Field label="Skills (comma separated)">
                  <input value={group.items.join(", ")}
                    onChange={(e) => mutate((d) => { d.skills[index]!.items = e.target.value.split(",").map((s) => s.trim()).filter(Boolean); })} />
                </Field>
              </div>
              <Field label="Proof — where you actually used these">
                <textarea rows={2} value={group.proof} onChange={(e) => mutate((d) => { d.skills[index]!.proof = e.target.value; })} />
              </Field>
              <button type="button" className="rd-admin-danger"
                onClick={() => mutate((d) => { d.skills.splice(index, 1); })}>Remove group</button>
            </div>
          ))}
          <button type="button" className="rd-btn rd-btn-red"
            onClick={() => mutate((d) => { d.skills.push({ title: "New group", proof: "Where it shows up…", items: ["Skill"] }); })}>
            + Add skill group
          </button>
        </section>
      )}

      {tab === "experience" && (
        <section className="rd-admin-editor rd-admin-wide">
          {content.experience.map((item, index) => (
            <div key={index} className="rd-admin-block">
              <div className="rd-admin-two">
                <Field label="Role"><input value={item.role} onChange={(e) => mutate((d) => { d.experience[index]!.role = e.target.value; })} /></Field>
                <Field label="Company"><input value={item.company} onChange={(e) => mutate((d) => { d.experience[index]!.company = e.target.value; })} /></Field>
                <Field label="Location"><input value={item.location} onChange={(e) => mutate((d) => { d.experience[index]!.location = e.target.value; })} /></Field>
                <Field label="Status badge"><input value={item.status} onChange={(e) => mutate((d) => { d.experience[index]!.status = e.target.value; })} /></Field>
              </div>
              <Field label="Project / summary">
                <input value={item.project} onChange={(e) => mutate((d) => { d.experience[index]!.project = e.target.value; })} />
              </Field>
              <Field label="Contributions (one per line)">
                <textarea rows={4} value={item.contributions.join("\n")}
                  onChange={(e) => mutate((d) => { d.experience[index]!.contributions = e.target.value.split("\n").filter(Boolean); })} />
              </Field>
              <Field label="Technologies (comma separated)">
                <input value={item.technologies.join(", ")}
                  onChange={(e) => mutate((d) => { d.experience[index]!.technologies = e.target.value.split(",").map((s) => s.trim()).filter(Boolean); })} />
              </Field>
              <button type="button" className="rd-admin-danger"
                onClick={() => mutate((d) => { d.experience.splice(index, 1); })}>Remove role</button>
            </div>
          ))}
          <button type="button" className="rd-btn rd-btn-red"
            onClick={() => mutate((d) => { d.experience.push({ role: "New role", company: "Company", location: "Remote", status: "INTERNSHIP", project: "What you worked on", contributions: ["What you did"], technologies: ["Python"] }); })}>
            + Add experience
          </button>
        </section>
      )}

      {tab === "certifications" && (
        <section className="rd-admin-editor rd-admin-wide">
          {content.certifications.map((cert, index) => (
            <div key={index} className="rd-admin-block">
              <div className="rd-admin-two">
                <Field label="Name"><input value={cert.name} onChange={(e) => mutate((d) => { d.certifications[index]!.name = e.target.value; })} /></Field>
                <Field label="Issuer"><input value={cert.issuer} onChange={(e) => mutate((d) => { d.certifications[index]!.issuer = e.target.value; })} /></Field>
                <Field label="Date (optional)"><input value={cert.date} onChange={(e) => mutate((d) => { d.certifications[index]!.date = e.target.value; })} /></Field>
              </div>
              <button type="button" className="rd-admin-danger"
                onClick={() => mutate((d) => { d.certifications.splice(index, 1); })}>Remove</button>
            </div>
          ))}
          <button type="button" className="rd-btn rd-btn-red"
            onClick={() => mutate((d) => { d.certifications.push({ name: "New certification", issuer: "Issuer", date: "" }); })}>
            + Add certification
          </button>
        </section>
      )}

      {tab === "site" && (
        <section className="rd-admin-editor rd-admin-wide">
          <div className="rd-admin-two">
            <Field label="Availability banner">
              <input value={content.personal.availability} onChange={(e) => mutate((d) => { d.personal.availability = e.target.value; })} />
            </Field>
            <Field label="Email">
              <input value={content.personal.email} onChange={(e) => mutate((d) => { d.personal.email = e.target.value; })} />
            </Field>
          </div>
          <Field label="Hero eyebrow">
            <input value={content.hero.eyebrow} onChange={(e) => mutate((d) => { d.hero.eyebrow = e.target.value; })} />
          </Field>
          <Field label="Hero headline (one line per row)">
            <textarea rows={3} value={content.hero.headlineLines.join("\n")}
              onChange={(e) => mutate((d) => { d.hero.headlineLines = e.target.value.split("\n").filter(Boolean); })} />
          </Field>
          <Field label="Hero introduction">
            <textarea rows={3} value={content.hero.introduction} onChange={(e) => mutate((d) => { d.hero.introduction = e.target.value; })} />
          </Field>
          <Field label="About paragraphs (blank line between paragraphs)">
            <textarea rows={8} value={content.about.paragraphs.join("\n\n")}
              onChange={(e) => mutate((d) => { d.about.paragraphs = e.target.value.split(/\n\s*\n/).filter(Boolean); })} />
          </Field>
          <div className="rd-admin-two">
            <Field label="Contact heading">
              <input value={content.contact.heading} onChange={(e) => mutate((d) => { d.contact.heading = e.target.value; })} />
            </Field>
            <Field label="CGPA">
              <input value={content.about.academic.cgpa} onChange={(e) => mutate((d) => { d.about.academic.cgpa = e.target.value; })} />
            </Field>
          </div>
          <Field label="Contact body">
            <textarea rows={2} value={content.contact.body} onChange={(e) => mutate((d) => { d.contact.body = e.target.value; })} />
          </Field>
        </section>
      )}

      <section className="rd-admin-publish">
        <h2>Publish</h2>
        <p>
          One click commits <code>src/content/portfolio.json</code> to GitHub; Cloudflare redeploys from
          that commit. Create the token once at GitHub → Settings → Developer settings → Fine-grained
          tokens: repository access = only this repo, permission <strong>Contents: Read and write</strong>.
          The token stays in this tab's session storage and is sent only to GitHub.
        </p>
        <div className="rd-admin-two">
          <Field label="Repository (owner/name)">
            <input value={repo} onChange={(e) => setRepo(e.target.value)} />
          </Field>
          <Field label="Branch">
            <input value={branch} onChange={(e) => setBranch(e.target.value)} />
          </Field>
        </div>
        <Field label="GitHub fine-grained token">
          <input type="password" value={token} autoComplete="off" placeholder="github_pat_…"
            onChange={(e) => setToken(e.target.value)} />
        </Field>
        <div className="rd-admin-actions">
          <button type="button" className="rd-btn rd-btn-red" onClick={publish} disabled={publishing}>
            {publishing ? "Publishing…" : "Publish to GitHub → Cloudflare redeploys"}
          </button>
          <button type="button" className="rd-btn rd-btn-dark"
            onClick={() => { setToken(""); window.sessionStorage.removeItem(TOKEN_KEY); setUnlocked(false); }}>
            Clear token
          </button>
        </div>
        {status && <p className="rd-admin-status" role="status">{status}</p>}
      </section>
    </main>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="rd-admin-field">
      <span>{label}</span>
      {children}
    </label>
  );
}
