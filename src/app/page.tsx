import type { Metadata } from "next";
import Link from "next/link";
import PortfolioLink from "@/components/layout/PortfolioLink";
import Image from "next/image";
import JsonLd from "@/components/seo/JsonLd";
import Marquee from "@/components/ui/Marquee";
import Magnetic from "@/components/ui/Magnetic";
import CopyEmail from "@/components/ui/CopyEmail";
import ClockCard from "@/components/ui/ClockCard";
import CountUp from "@/components/ui/CountUp";
import HeroAsciiReveal from "@/components/ui/HeroAsciiReveal";
import ExperienceTimeline from "@/components/ui/ExperienceTimeline";
import ProjectsShowcase from "@/components/ui/ProjectsShowcase";
import { homeGraph, pageMetadata } from "@/lib/seo";
import { siteConfig, socialLinks, withBasePath } from "@/data/site";
import { projects, flagship, profileDescription } from "@/data/projects";
import { education } from "@/data/resume";
import {
  bugMuseumItems,
  heroContent,
  journeyBeats,
  leadershipTimeline,
  offDutyItems,
  skillGroups,
  workbenchItems,
} from "@/data/portfolioContent";

const title = "Parth Khansali | Computer Science Student & Software Developer";
const description = profileDescription;

export const metadata: Metadata = {
  ...pageMetadata({
    title,
    description,
    path: "/",
    type: "profile",
  }),
  title: { absolute: title },
};

const ribbonA = projects.map(({ name }) => name);

const ribbonB = [
  "React Native",
  "Spring Boot",
  "Native Android",
  "Swift 6",
  "Geospatial data",
  "Optical tracking",
  "Model United Nations",
];

const stats = [
  { value: projects.length, label: "Projects built" },
  { value: projects.filter((project) => project.tier === "flagship").length, label: "Flagship with users" },
  { value: projects.filter((project) => project.tier === "ongoing").length, label: "In progress" },
  { value: 1000, label: "Students on GEHU Connect", prefix: "~", animate: true },
];

export default function HomePage() {
  return (
    <>
      <JsonLd data={homeGraph()} />

      {/* Hero ----------------------------------------------------------- */}
      <section className="hero">
        <div className="hero__glow" aria-hidden="true" />
        <HeroAsciiReveal />
        <div className="shell hero__inner">
          <p className="hero__hi">Hi, I&apos;m</p>
          <h1 className="hero__name">{siteConfig.name}</h1>
          <p className="hero__role">
            Computer science student <span aria-hidden="true">·</span> Software developer
          </p>

          <p className="hero__intro">
            {heroContent.tagline} {heroContent.proofLine}
          </p>

          <div className="hero__actions">
            <Magnetic strength={5}>
              <a className="btn btn--primary" href="#work">
                View Work <span aria-hidden="true">→</span>
              </a>
            </Magnetic>
            <a
              className="btn"
              href={siteConfig.links.github}
              target="_blank"
              rel="me noopener noreferrer"
            >
              GitHub <span aria-hidden="true">↗</span>
            </a>
          </div>

          <div className="hero__meta">
            <span className="pill">
              <span className="pulse" aria-hidden="true" />
              Open to internships
            </span>
            <span className="pill pill--quiet">{siteConfig.location.city}, {siteConfig.location.country}</span>
            <span className="pill pill--quiet">B.Tech CSE · {siteConfig.education.period}</span>
          </div>
        </div>

        <a className="hero__cue" href="#about" aria-label="Scroll to about section">
          <span>Explore</span>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="hero__cue-arrow"
            aria-hidden="true"
          >
            <path d="M12 5v14M19 12l-7 7-7-7" />
          </svg>
        </a>
      </section>

      {/* Crossed ribbons ------------------------------------------------ */}
      <div className="ribbons">
        <Marquee items={ribbonA} className="marquee--solid" />
        <Marquee items={ribbonB} className="marquee--ghost" />
      </div>

      {/* About & Engineering Journey ------------------------------------ */}
      <section className="section" id="about">
        <div className="shell">
          <h2 className="section-label">About Me</h2>

          <div className="bento">
            <article className="card bio-card reveal">
              <div className="bio-card__head">
                <Image
                  src={withBasePath("/profile.jpg")}
                  alt=""
                  width={56}
                  height={56}
                  className="avatar avatar--photo"
                />
                <div>
                  <h3 className="bio-card__name">{siteConfig.name}</h3>
                  <p className="card-role">Software developer · {siteConfig.location.city}</p>
                </div>
              </div>

              <p className="bio-card__text">
                I study computer science at {siteConfig.education.institution}. My classmates use{" "}
                <Link className="link" href={`/projects/${flagship.slug}/`}>{flagship.name}</Link>{" "}
                to share notes, find housing and talk to each other. Patchy hostel Wi-Fi taught me a lot about
                what happens when a file upload stalls halfway through.
              </p>
              <p className="bio-card__text">
                Two of my open-source projects started with my own devices.{" "}
                <Link className="link" href="/projects/netwich/">Netwich</Link>{" "}
                lets my Mac share downloads across networks.{" "}
                <Link className="link" href="/projects/duke-memory/">Duke Memory</Link>{" "}
                remembers how loud I like each pair of Bluetooth headphones on Android and Mac.
              </p>
              <p className="bio-card__text">
                Away from the keyboard, I lead the university&apos;s{" "}
                <a className="link" href="#leadership">Model UN club</a>{" "}
                and help students practise speaking in front of a room.
              </p>

              <div className="chip-list">
                <span className="chip">Full-stack</span>
                <span className="chip">Native Android</span>
                <span className="chip">Native macOS</span>
                <span className="chip">Simulation &amp; GIS</span>
                <span className="chip">Model UN</span>
              </div>

              <p className="card-meta">Open to remote and on-site software engineering internships</p>
            </article>

            <article className="card edu-card reveal">
              <p className="card-kicker">Education</p>
              <h3 className="edu-card__school">{siteConfig.education.institution}</h3>
              <p className="edu-card__degree">{siteConfig.education.degree}</p>
              <p className="edu-card__courses">
                {education[0].detail}
              </p>
              <p className="card-meta">{education[0].period}</p>
            </article>

            <article className="card quote-card reveal">
              <h3 className="quote">Plomodoro</h3>
              <p className="edu-card__degree">
                Pick a Pomodoro or Flowtime session, drag the paper water bottle to track sips, mix ambient sounds, and get to work.
              </p>
              <div>
                <Link className="link" href="/pomodoro/" prefetch={false}>
                  Open Plomodoro timer <span aria-hidden="true">→</span>
                </Link>
              </div>
            </article>

            <article className="card vision-card reveal">
              <h3 className="vision-card__title">Building things fast and shipping almost every week.</h3>
              <Magnetic strength={6}>
                <Link className="btn btn--dark" href="/projects/">
                  See all {projects.length} builds <span aria-hidden="true">→</span>
                </Link>
              </Magnetic>
            </article>

            <ClockCard />

            <div className="stats-row">
              {stats.map((stat) => (
                <div className="card stat-card" key={stat.label}>
                  <p className="stat-card__value">
                    {stat.animate ? (
                      <CountUp value={stat.value} prefix={stat.prefix} />
                    ) : (
                      <span>{stat.value}</span>
                    )}
                  </p>
                  <p className="stat-card__label">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="journey-block" id="journey">
            <div className="journey-head">
              <h3 className="journey-head__title">How I got here</h3>
              <span className="measured">Dehradun · 2024 to 2026</span>
            </div>
            <div className="journey-grid">
              {journeyBeats.map((beat) => (
                <article className="card journey-card reveal" key={beat.title}>
                  <span className="journey-card__period">{beat.period}</span>
                  <h4 className="journey-card__title">{beat.title}</h4>
                  <p className="journey-card__summary">{beat.summary}</p>
                  <div className="journey-card__link">
                    <PortfolioLink className="link" href={beat.link.href}>
                      {beat.link.label} <span aria-hidden="true">→</span>
                    </PortfolioLink>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Featured projects (primary emphasis above leadership) ----------- */}
      <section className="section" id="work">
        <div className="shell">
          <div className="section-head">
            <div>
              <p className="section-label">Selected Projects</p>
              <h2>{projects.length} builds, from campus apps to audio tools.</h2>
            </div>
            <Link className="link section-head__link" href="/projects/">
              View all project details <span aria-hidden="true">→</span>
            </Link>
          </div>

          <ProjectsShowcase projects={projects} />
        </div>
      </section>

      {/* Practical Skills Matrix ---------------------------------------- */}
      <section className="section" id="skills">
        <div className="shell">
          <div className="section-head">
            <div>
              <p className="section-label">Skills &amp; Stack</p>
              <h2>What I used and where.</h2>
            </div>
            <Link className="link section-head__link" href="/notes/">
              Read engineering notes <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div className="skill-domains">
            {skillGroups.map((group) => (
              <article className="card skill-domain-card reveal" key={group.area}>
                <h3 className="skill-domain-card__title">{group.area}</h3>
                <div className="chip-list">
                  {group.items.map((item) => (
                    <span className="chip" key={item}>
                      {item}
                    </span>
                  ))}
                </div>
                <p className="skill-domain-card__used">
                  Used in{" "}
                  {group.usedIn.map((ref, idx) => (
                    <span key={ref.href}>
                      <Link className="link" href={ref.href}>
                        {ref.label}
                      </Link>
                      {idx < group.usedIn.length - 1 ? ", " : ""}
                    </span>
                  ))}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* On My Workbench & Bug Museum ----------------------------------- */}
      <section className="section band" id="workbench">
        <div className="shell">
          <div className="workbench-split">
            <div>
              <h2 className="workbench-heading">On my workbench</h2>
              <div className="workbench-stack">
                {workbenchItems.map((item) => (
                  <article className="card workbench-card reveal" key={item.title}>
                    <p className="card-kicker">{item.label}</p>
                    <h3 className="workbench-card__title">{item.title}</h3>
                    <p className="workbench-card__detail">{item.detail}</p>
                    <div className="workbench-card__link">
                      {item.links.map(({ label, href }, index) => (
                        <span key={href}>
                          {index > 0 ? " · " : ""}
                          <Link className="link" href={href}>
                            {label} <span aria-hidden="true">→</span>
                          </Link>
                        </span>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </div>

            <div>
              <h2 className="workbench-heading" id="bug-museum">Things that broke</h2>
              <div className="workbench-stack">
                {bugMuseumItems.map((bug) => (
                  <Link className="card bug-card reveal" href={bug.href} key={bug.title}>
                    <div className="bug-card__top">
                      <span className="tag">{bug.project}</span>
                      <span className="arrow" aria-hidden="true">
                        →
                      </span>
                    </div>
                    <h3 className="bug-card__title">{bug.title}</h3>
                    <p className="bug-card__detail">{bug.detail}</p>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Consolidated Leadership, MUN & Recognition --------------------- */}
      <section className="section" id="leadership">
        <div className="shell">
          <div className="section-head">
            <div>
              <h2>Model UN &amp; hackathons</h2>
            </div>
            <Link className="link section-head__link" href="/notes/">
              Read engineering notes <span aria-hidden="true">→</span>
            </Link>
          </div>

          <ExperienceTimeline items={leadershipTimeline} />
        </div>
      </section>

      {/* Beyond the Build + The Lounge Teaser --------------------------- */}
      <section className="section" id="misc">
        <div className="shell">
          <h2 className="section-label">Outside my projects</h2>

          <div className="offduty-strip" aria-label="Interests outside coding">
            {offDutyItems.map((facet) => (
              <div className="card offduty-chip-card" key={facet.id}>
                <p className="offduty-chip-card__title">
                  {facet.href ? (
                    <a
                      href={facet.href}
                      target="_blank"
                      rel="me noopener noreferrer"
                      className="link"
                    >
                      {facet.label} ↗
                    </a>
                  ) : (
                    facet.label
                  )}
                </p>
                <p className="offduty-chip-card__detail">{facet.detail}</p>
              </div>
            ))}
          </div>

          <article className="misc-card reveal" style={{ marginTop: "1.25rem" }}>
            <div className="misc-card__body">
              <h3 className="misc-card__title">Leave a note or a sketch</h3>
              <p className="misc-card__text">
                Pin a message to the visitor board in the Lounge. The old CRT next to it plays lo-fi beats, Snake and Pong.
              </p>
            </div>
            <div className="misc-card__actions">
              <Link className="btn btn--primary" href="/lounge/">
                Visit the Lounge <span aria-hidden="true">→</span>
              </Link>
              <Link className="btn" href="/notes/">
                Engineering notes
              </Link>
            </div>
          </article>
        </div>
      </section>

      {/* Connect -------------------------------------------------------- */}
      <section className="connect" id="contact">
        <div className="shell">
          <div className="connect__card reveal">
            <div className="connect__glow" aria-hidden="true" />

            <h2 className="connect__title">Get in <em>touch.</em></h2>
            <p className="connect__sub">
              Have an internship opening, a question about a project or a bug I can reproduce?
            </p>

            <div className="connect__actions">
              <Magnetic>
                <a className="btn btn--light" href={`mailto:${siteConfig.email}`}>
                  Email me <span aria-hidden="true">↗</span>
                </a>
              </Magnetic>
              <Link className="btn btn--ghost" href="/projects/">
                Browse my work
              </Link>
              <Link className="btn btn--ghost" href="/resume/">
                Resume (updating soon)
              </Link>
            </div>

            <CopyEmail email={siteConfig.email} />

            <div className="connect__links">
              {socialLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="me noopener noreferrer"
                >
                  {link.label} <span aria-hidden="true">↗</span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
