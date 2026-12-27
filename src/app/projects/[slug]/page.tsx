import DukePreview from "@/components/ui/DukePreview";
import DukeVideo from "@/components/ui/DukeVideo";
import { IconDownload, IconExternalLink } from "@/components/ui/Icons";
import Image from "next/image";
import { notes } from "@/data/notes";
import { duke } from "@/data/duke";
import { withBasePath } from "@/data/site";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import JsonLd from "@/components/seo/JsonLd";
import { breadcrumbNode, dukeVideoNode, pageMetadata, pageNode, projectNode } from "@/lib/seo";
import { getProject, projects, projectUrl } from "@/data/projects";

type PageProps = { params: Promise<{ slug: string }> };

/** Every project page is statically generated at build time. */
export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return {};

  return pageMetadata({
    title: project.seoTitle ?? `${project.name}: ${project.kind}`,
    description: project.summary,
    path: `/projects/${project.slug}`,
    image: project.slug === "duke-memory" ? duke.social : project.media?.src,
  });
}

export default async function ProjectPage({ params }: PageProps) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();

  const isDuke = project.slug === "duke-memory";
  const articles = notes.filter((note) => note.projectSlug === slug);
  const index = projects.indexOf(project);
  const nextProjects = [...projects.slice(index + 1), ...projects.slice(0, index)].slice(0, 3);
  const trail = [
    { name: "Home", path: "/" },
    { name: "Work", path: "/projects" },
    { name: project.name, path: `/projects/${project.slug}` },
  ];

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            pageNode({
              path: `/projects/${project.slug}`,
              name: project.seoTitle ?? `${project.name}: ${project.kind}`,
              description: project.summary,
              about: [{ "@id": `${projectUrl(project.slug)}#project` }],
            }),
            breadcrumbNode(trail),
            projectNode(project),
            ...(isDuke ? [dukeVideoNode()] : []),
          ],
        }}
      />

      <div className="page-head">
        <div className="shell">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span className="crumbs__sep" aria-hidden="true">
              /
            </span>
            <Link href="/projects">Work</Link>
            <span className="crumbs__sep" aria-hidden="true">
              /
            </span>
            <span aria-current="page">{project.name}</span>
          </nav>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "flex-end",
              justifyContent: "space-between",
              gap: "1.5rem 3rem",
            }}
          >
            <div style={{ minWidth: 0 }}>
              {isDuke ? (
                <div className="duke-heading">
                  <Image src={withBasePath(duke.icon)} alt="" width={88} height={88} loading="eager" />
                  <div>
                    <h1 className="display display--page">{project.name}</h1>
                    <p>Android 13+ · Version {duke.version} · Mac {duke.macVersion} · Apache 2.0</p>
                  </div>
                </div>
              ) : project.icon ? (
                <div className="duke-heading">
                  <Image src={project.icon} alt={`${project.name} app icon`} width={88} height={88} loading="eager" />
                  <div>
                    <h1 className="display display--page">{project.name}</h1>
                    <p>{project.metaLine ?? project.kind}</p>
                  </div>
                </div>
              ) : (
                <>
                  <p className="tag tag--dim">{project.kind}</p>
                  <h1 className="display display--page" style={{ marginTop: "0.6rem" }}>
                    {project.name}
                  </h1>
                </>
              )}
              <p className="lede" style={{ marginTop: "0.9rem" }}>
                {project.summary}
              </p>
            </div>

            {isDuke ? (
              <div className="duke-links">
                {project.links.map(({ href, label }) => (
                  <a
                    className={href === duke.release ? "btn btn--primary" : "btn"}
                    key={href}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {href === duke.release ? <IconDownload /> : <IconExternalLink />}
                    {label}
                  </a>
                ))}
              </div>
            ) : project.icon && project.links.length > 0 ? (
              <div className="duke-links">
                {project.links.map(({ href, label }) => {
                  const isDownload = /download|release/i.test(label);
                  return (
                    <a
                      className={isDownload ? "btn btn--primary" : "btn"}
                      key={href}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {isDownload ? <IconDownload /> : <IconExternalLink />}
                      {label}
                    </a>
                  );
                })}
              </div>
            ) : project.reading ? (
              <div style={{ flex: "0 0 auto" }}>
                <p className="reading">{project.reading.value}</p>
                <p className="tag tag--dim">
                  {project.reading.unit}: {project.reading.note}
                </p>
              </div>
            ) : null}
          </div>

          <div className="chip-list" style={{ marginTop: "1.35rem" }}>
            <span className="chip chip--person">{project.status}</span>
            {project.stack.map((item) => (
              <span className="chip chip--instrument" key={item}>
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>

      {isDuke ? (
        <div className="shell">
          <DukeVideo />
          <figure className="detail-media duke-gallery">
            <div className="detail-media__frame"><DukePreview gallery /></div>
            <figcaption className="duke-caption">
              <span>Android 5.1 emulator captures show a simulated headset, phone audio, saved devices and Settings.</span>
              <a className="link" href={`${duke.repository}/blob/main/docs/PRIVACY.md#android`}>Android permissions <span aria-hidden="true">↗</span></a>
            </figcaption>
          </figure>
          <section className="duke-mac" id="mac" aria-labelledby="mac-title">
            <div>
              <p className="eyebrow">macOS 13+ · Apple silicon</p>
              <h2 className="display" id="mac-title">Duke Memory for Mac</h2>
              <p>Choose your headphones in Sound settings, set the level you like and save it in My devices. Duke remembers a separate level for each Bluetooth output.</p>
              <p>Close the window and a headphones icon appears only while Duke is watching a saved output. You can hide it or turn on Open at login in Settings.</p>
              <div className="duke-links">
                <a className="btn btn--primary" href={duke.macRelease}>Mac {duke.macVersion} <IconDownload /></a>
                <a className="link" href={`${duke.repository}/blob/main/macos/README.md#free-local-install`}>Build locally for free <span aria-hidden="true">↗</span></a>
              </div>
              <small>The Mac app has an ad hoc signature and no Apple notarization ticket. If Gatekeeper blocks it, you can build the app on your Mac with Xcode Command Line Tools.</small>
            </div>
            <figure>
              <a href={withBasePath(duke.macScreen)}>
                <Image src={withBasePath(duke.macScreen)} width={780} height={1190} loading="lazy"
                  alt="Open the Mac preview showing a simulated headphone profile at 31%." />
              </a>
              <figcaption>Mac preview with a simulated headset</figcaption>
            </figure>
          </section>
        </div>
      ) : project.media ? (
        <div className="shell">
          <figure className="detail-media">
            <div className="detail-media__frame">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={project.media.src}
                srcSet={project.media.srcSet}
                sizes="(max-width: 900px) 100vw, 1180px"
                alt={project.media.alt}
                width={project.media.width}
                height={project.media.height}
                loading="lazy"
                decoding="async"
              />
            </div>
            <figcaption>
              <span>{project.media.caption}</span>
              <span aria-hidden="true">{project.stack[0]}</span>
            </figcaption>
          </figure>
          {project.gallery && project.gallery.length > 0 ? (
            <div className="shot-gallery" aria-label={`${project.name} screenshots`}>
              {project.gallery.map((shot) => (
                <figure key={shot.src} className="shot-gallery__item">
                  <a href={shot.src} target="_blank" rel="noopener noreferrer" className="shot-gallery__frame">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={shot.src}
                      alt={shot.alt}
                      width={shot.width}
                      height={shot.height}
                      loading="lazy"
                      decoding="async"
                    />
                  </a>
                  <figcaption>{shot.caption}</figcaption>
                </figure>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      <section className="section">
        <div className="shell">
          <div className="feature-grid">
            <div className="prose">
              {project.body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}

              {!isDuke && project.links.length > 0 ? (
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "0.6rem",
                    marginTop: "1.5rem",
                  }}
                >
                  {project.links.map((link) =>
                    link.href.startsWith("/") ? (
                      <Link
                        key={link.href}
                        className="btn btn--primary"
                        href={link.href}
                      >
                        {link.label} →
                      </Link>
                    ) : (
                      <a
                        key={link.href}
                        className="btn"
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {link.label} ↗
                      </a>
                    )
                  )}
                </div>
              ) : null}
              {articles.length > 0 && (
                <nav className="project-reading" aria-label="Related engineering notes">
                  <h2 className="tag tag--dim">Engineering notes</h2>
                  {articles.map((note) => (
                    <Link key={note.slug} className="link" href={`/notes/${note.slug}/`}>
                      {note.title} <span aria-hidden="true">→</span>
                    </Link>
                  ))}
                </nav>
              )}
            </div>

            <div>
              <h2 className="tag tag--dim" style={{ fontSize: "0.75rem" }}>How it works</h2>
              <dl className="spec spec--dark" style={{ marginTop: "0.75rem" }}>
                {project.details.map((detail) => (
                  <div className="spec__row" key={detail.label}>
                    <dt>{detail.label}</dt>
                    <dd>{detail.text}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>

      {project.caseStudy ? (
        <section className="section band">
          <div className="shell">
            <div className="section-head">
              <div>
                <p className="tag tag--dim">Engineering Case Study</p>
                <h2>Decisions, tradeoffs, and what broke.</h2>
              </div>
              <p className="section-note">
                What I tried, how I tested it and what still needs work.
              </p>
            </div>

            <div className="case-grid">
              <article className="card case-card">
                <h3>Problem &amp; Role</h3>
                <p>{project.caseStudy.problem}</p>
                <p style={{ marginTop: "0.75rem", color: "var(--ink-2)" }}>{project.caseStudy.role}</p>
              </article>

              <article className="card case-card">
                <h3>Architecture</h3>
                <ul className="case-list">
                  {project.caseStudy.architecture.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>

              <article className="card case-card">
                <h3>Technical Decisions</h3>
                <ul className="case-list">
                  {project.caseStudy.decisions.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>

              <article className="card case-card">
                <h3>What Broke</h3>
                <ul className="case-list">
                  {project.caseStudy.whatBroke.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>

              <article className="card case-card case-card--wide">
                <h3>Outcome &amp; What Next</h3>
                <p>{project.caseStudy.results}</p>
                <ul className="case-list" style={{ marginTop: "0.65rem" }}>
                  {project.caseStudy.whatNext.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                {project.caseStudy.honestLimits ? (
                  <p className="case-card__limit">{project.caseStudy.honestLimits}</p>
                ) : null}
              </article>
            </div>
          </div>
        </section>
      ) : null}

      <section className="section band">
        <div className="shell">
          <div className="section-head">
            <div>
              <p className="tag tag--dim">Keep reading</p>
              <h2>Other work.</h2>
            </div>
            <p className="section-note">
              {projects.length} projects in total, each with the constraints that shaped it.
            </p>
          </div>

          <div className="trail">
            <Link className="trail-row trail-row--link" href="/projects">
              <span className="trail-row__name">All work</span>
              <span className="trail-row__what">
                The full index, with each project&apos;s stage spelled out.
              </span>
              <span className="trail-row__meta">
                <span className="chip chip--person">Index</span>
              </span>
            </Link>

            {nextProjects.map((item) => (
                <Link
                  key={item.slug}
                  className="trail-row trail-row--link"
                  href={`/projects/${item.slug}`}
                >
                  <span className="trail-row__name">{item.name}</span>
                  <span className="trail-row__what">{item.summary}</span>
                  <span className="trail-row__meta">
                    <span className="chip chip--instrument">{item.status}</span>
                  </span>
                </Link>
              ))}
          </div>
        </div>
      </section>
    </>
  );
}
