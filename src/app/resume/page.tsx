import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "@/components/seo/JsonLd";
import { breadcrumbNode, pageMetadata, pageNode } from "@/lib/seo";
import { siteConfig } from "@/data/site";

const description =
  "Resume status for Parth Khansali: currently being updated with new builds and achievements. Explore live engineering projects or get in touch.";

export const metadata: Metadata = pageMetadata({
  title: "Resume",
  description,
  path: "/resume",
});

const trail = [
  { name: "Home", path: "/" },
  { name: "Resume", path: "/resume" },
];

export default function ResumePage() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            pageNode({
              path: "/resume",
              name: "Resume: Parth Khansali",
              description,
              type: "AboutPage",
            }),
            breadcrumbNode(trail),
          ],
        }}
      />

      <div className="page-head" style={{ paddingBottom: "clamp(4rem, 9vw, 6.5rem)" }}>
        <div className="shell">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span className="crumbs__sep" aria-hidden="true">
              /
            </span>
            <span aria-current="page">Resume</span>
          </nav>

          <h1 className="display display--page">Resume</h1>
          <p className="lede" style={{ marginTop: "0.85rem" }}>
            Temporarily pulled down while new builds and milestones are in progress.
          </p>

          <div
            className="card"
            style={{
              marginTop: "1.75rem",
              padding: "clamp(1.25rem, 3vw, 1.85rem)",
              maxWidth: "42rem",
              display: "grid",
              gap: "0.85rem",
            }}
          >
            <p className="pill" style={{ justifySelf: "start" }}>
              <span className="pulse" aria-hidden="true" />
              Resume updating soon
            </p>
            <p className="body-copy" style={{ marginTop: 0, fontSize: "0.98rem" }}>
              I took my resume offline for now because new projects, achievements, and experiments are shipping almost every day. A fresh, updated resume will go up as soon as things pause long enough (or whenever I feel like locking a snapshot).
            </p>
            <p className="body-copy" style={{ marginTop: 0, fontSize: "0.94rem" }}>
              In the meantime, browse my work, test the live focus studio, or write directly to{" "}
              <a className="link" href={`mailto:${siteConfig.email}`}>
                {siteConfig.email}
              </a>
              .
            </p>
            <div className="btn-row" style={{ marginTop: "0.35rem" }}>
              <Link className="btn btn--primary" href="/projects/">
                Browse Work →
              </Link>
              <Link className="btn" href="/pomodoro/">
                Launch Study Studio
              </Link>
              <a className="btn" href={`mailto:${siteConfig.email}`}>
                Email Parth ↗
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
