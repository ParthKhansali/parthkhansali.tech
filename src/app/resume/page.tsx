import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/seo/JsonLd";
import { leadershipTimeline, skillGroups } from "@/data/portfolioContent";
import { projects } from "@/data/projects";
import { education, projectContributions } from "@/data/resume";
import { outreach, siteConfig } from "@/data/site";
import { breadcrumbNode, pageMetadata, pageNode } from "@/lib/seo";
import PrintResume from "./PrintResume";
import styles from "./resume.module.css";

const description = `Parth Khansali's resume covers GEHU Connect, Duke Memory for Android and Mac, Netwich for macOS, Study Studio and Model UN outreach to ${outreach}.`;

export const metadata: Metadata = pageMetadata({
  title: "Resume",
  description,
  path: "/resume/",
  type: "profile",
});

const trail = [
  { name: "Home", path: "/" },
  { name: "Resume", path: "/resume/" },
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
              name: `${siteConfig.name} | Resume`,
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
            <span aria-current="page">Resume</span>
          </nav>
          <div className={styles.intro}>
            <div>
              <h1 className="display display--page">{siteConfig.name}</h1>
              <p className="lede">
                {siteConfig.role} in {siteConfig.location.city}, {siteConfig.location.country}
              </p>
            </div>
            <PrintResume />
          </div>
          <address className={styles.contacts}>
            <a className="link" href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a>
            <a className="link" href={siteConfig.links.github}>GitHub</a>
            <a className="link" href={siteConfig.links.linkedin}>LinkedIn</a>
            <a className={styles.printUrl} href={siteConfig.url}>
              {new URL(siteConfig.url).hostname.replace(/^www\./, "")}
            </a>
          </address>
        </div>
      </header>

      <div className={`shell ${styles.sheet}`}>
        <section className="cv-section">
          <h2>Projects</h2>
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
                <h3 className="cv-entry__title">In progress</h3>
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
          <h2>Education</h2>
          <div>
            {education.map(({ title, org, period, detail }) => (
              <div className="cv-entry" key={org}>
                <div className="cv-entry__top">
                  <h3 className="cv-entry__title">{title}</h3>
                  <span className="measured">{period}</span>
                </div>
                <p className="cv-entry__detail">{org}. {detail}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="cv-section">
          <h2>Technical skills</h2>
          <dl className={styles.skills}>
            {skillGroups.map(({ area, items }) => (
              <div key={area}>
                <dt>{area}</dt>
                <dd>{items.join(", ")}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="cv-section">
          <h2>Leadership &amp; awards</h2>
          <div>
            {leadershipTimeline.map(({ title, org, period, detail }) => (
              <div className="cv-entry" key={org}>
                <div className="cv-entry__top">
                  <h3 className="cv-entry__title">{title}</h3>
                  <span className="measured">{period}</span>
                </div>
                <p className="cv-entry__org">{org}</p>
                <p className="cv-entry__detail">{detail}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </article>
  );
}
