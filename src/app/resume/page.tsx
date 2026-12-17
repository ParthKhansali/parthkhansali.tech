import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/seo/JsonLd";
import { leadershipTimeline } from "@/data/portfolioContent";
import { projects } from "@/data/projects";
import { projectContributions } from "@/data/resume";
import { outreach, siteConfig } from "@/data/site";
import { breadcrumbNode, pageMetadata, pageNode } from "@/lib/seo";
import styles from "./resume.module.css";

const description =
  "Parth Khansali took his static resume offline while shipping new software almost every week. Browse active projects, Plomodoro, engineering notes, and outreach.";

export const metadata: Metadata = pageMetadata({
  title: "Resume Status",
  description,
  path: "/resume/",
  type: "profile",
});

const trail = [
  { name: "Home", path: "/" },
  { name: "Resume Status", path: "/resume/" },
];

const shipped = projects.filter(({ tier }) => tier !== "ongoing");
const inProgress = projects.filter(({ tier }) => tier === "ongoing");

export default function ResumePage() {
  return (
    <article className={styles.resume}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            pageNode({
              path: "/resume/",
              name: `${siteConfig.name} | Resume Status`,
              description,
              type: "AboutPage",
            }),
            breadcrumbNode(trail),
          ],
        }}
      />

      <header className="page-head">
        <div className={`shell ${styles.sheet}`}>
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span className="crumbs__sep" aria-hidden="true">/</span>
            <span aria-current="page">Resume Status</span>
          </nav>

          <p className="pill" style={{ marginTop: "1rem", justifySelf: "start" }}>
            <span className="pulse" aria-hidden="true" />
            Resume offline for now
          </p>

          <h1 className="display display--page" style={{ marginTop: "0.85rem" }}>
            Building too fast for a static resume.
          </h1>
          <p className="lede" style={{ marginTop: "0.85rem", maxWidth: "62ch" }}>
            {siteConfig.role} in {siteConfig.location.city}, {siteConfig.location.country}.
          </p>

          <div
            className="card"
            style={{
              marginTop: "1.6rem",
              padding: "clamp(1.25rem, 3vw, 1.85rem)",
              display: "grid",
              gap: "0.9rem",
            }}
          >
            <p className="body-copy" style={{ marginTop: 0 }}>
              I had my resume posted here previously, and pulled it offline temporarily because new software, fixes, and case studies are shipping faster than a frozen PDF can keep up. I&apos;ll put the updated resume back up here soon, or if you need a direct snapshot right away, just shoot me an email.
            </p>
            <div className="btn-row">
              <Link className="btn btn--primary" href="/projects/">
                Browse all {projects.length} builds <span aria-hidden="true">→</span>
              </Link>
              <Link className="btn" href="/pomodoro/">
                Open Plomodoro
              </Link>
              <Link className="btn" href="/notes/">
                Engineering notes
              </Link>
              <a className="btn" href={`mailto:${siteConfig.email}`}>
                Email Parth ↗
              </a>
            </div>
          </div>

          <address className={styles.contacts}>
            <a className="link" href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a>
            <a className="link" href={siteConfig.links.github}>GitHub</a>
            <a className="link" href={siteConfig.links.linkedin}>LinkedIn</a>
          </address>
        </div>
      </header>

      <div className={`shell ${styles.sheet}`}>
        <section className="cv-section">
          <h2>What&apos;s shipping right now</h2>
          <div>
            {shipped.map(({ slug, name, status, summary }) => (
              <div className="cv-entry" key={slug}>
                <div className="cv-entry__top">
                  <h3 className="cv-entry__title">
                    <Link className="link" href={`/projects/${slug}/`}>{name}</Link>
                  </h3>
                  <span className="measured">{status}</span>
                </div>
                <p className="cv-entry__detail">{projectContributions[slug] ?? summary}</p>
              </div>
            ))}
            {inProgress.length > 0 && (
              <div className="cv-entry">
                <h3 className="cv-entry__title">Active research &amp; prototypes</h3>
                <ul className={styles.prototypes}>
                  {inProgress.map(({ slug, name, kind }) => (
                    <li key={slug}>
                      <Link className="link" href={`/projects/${slug}/`}>{name}</Link>{" "}
                      <span>({kind})</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>

        <section className="cv-section">
          <h2>Campus &amp; community outreach</h2>
          <div>
            {leadershipTimeline.slice(0, 1).map(({ title, org, period }) => (
              <div className="cv-entry" key={org}>
                <div className="cv-entry__top">
                  <h3 className="cv-entry__title">{title}</h3>
                  <span className="measured">{period}</span>
                </div>
                <p className="cv-entry__org">{org}</p>
                <p className="cv-entry__detail">
                  Model UN outreach has reached {outreach} through public-speaking and debate workshops.
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </article>
  );
}
