"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import { useLinkStatus } from "next/link";
import PortfolioLink from "./PortfolioLink";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { siteConfig, withBasePath } from "@/data/site";
import type { SearchItem } from "@/data/search";
import ThemeToggle from "@/components/ui/ThemeToggle";
import SoundToggle from "@/components/ui/SoundToggle";
import { IconClose, IconFileText, IconInstagram } from "@/components/ui/Icons";

const navigation = [
  { href: "/", label: "Home" },
  { href: "/projects/", label: "Work" },
  { href: "/resume/", label: "Resume" },
  { href: "/lounge/", label: "Lounge" },
  { href: "/pomodoro/", label: "Pomodoro" },
  { href: "/#contact", label: "Contact" },
];

function LinkPendingDot() {
  const { pending } = useLinkStatus();
  return (
    <span
      className={`nav-link-pending ${pending ? "is-pending" : ""}`}
      aria-hidden="true"
    />
  );
}

function isCurrent(pathname: string, href: string) {
  if (href.startsWith("/#")) return false;
  if (href === "/") return pathname === "/";
  const normPath = pathname === "/" ? "/" : `${pathname.replace(/\/+$/, "")}/`;
  const normHref = href === "/" ? "/" : `${href.replace(/\/+$/, "")}/`;
  return normPath === normHref || normPath.startsWith(normHref);
}

export default function SiteHeader({ items }: { items: SearchItem[] }) {
  const pathname = usePathname();
  const isPomodoroRoute = pathname.startsWith("/pomodoro");
  const [modalOpen, setModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [indicatorStyle, setIndicatorStyle] = useState({ left: 0, width: 0, opacity: 0 });
  const [activeResultIdx, setActiveResultIdx] = useState(0);

  const navRef = useRef<HTMLElement>(null);
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const modalCardRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const restoreFocusOnCloseRef = useRef(true);
  const wasModalOpenRef = useRef(false);
  const resultRefs = useRef<(HTMLAnchorElement | null)[]>([]);

  const openModal = () => {
    restoreFocusOnCloseRef.current = true;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setActiveResultIdx(0);
    setModalOpen(true);
  };

  const closeModal = (restoreFocus = true) => {
    restoreFocusOnCloseRef.current = restoreFocus;
    setModalOpen(false);
    setSearchQuery("");
    setActiveResultIdx(0);
  };

  // Update sliding pill indicator position on desktop (including viewport resize)
  useEffect(() => {
    const updateIndicator = () => {
      const activeIndex = navigation.findIndex((item) => isCurrent(pathname, item.href));
      const targetIdx = hoveredIdx ?? activeIndex;
      const targetEl = linkRefs.current[targetIdx];
      const navEl = navRef.current;

      if (targetEl && navEl) {
        const navRect = navEl.getBoundingClientRect();
        const targetRect = targetEl.getBoundingClientRect();
        setIndicatorStyle({
          left: targetRect.left - navRect.left,
          width: targetRect.width,
          opacity: 1,
        });
      } else {
        setIndicatorStyle((prev) => ({ ...prev, opacity: 0 }));
      }
    };

    updateIndicator();
    window.addEventListener("resize", updateIndicator);
    document.fonts?.ready.then(updateIndicator).catch(() => undefined);
    return () => {
      window.removeEventListener("resize", updateIndicator);
    };
  }, [pathname, hoveredIdx]);

  // Lock body scroll and manage focus when modal opens/closes
  useEffect(() => {
    if (modalOpen && !isPomodoroRoute) {
      wasModalOpenRef.current = true;
      const previous = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      const rafId = window.requestAnimationFrame(() => {
        searchInputRef.current?.focus({ preventScroll: true });
      });
      return () => {
        window.cancelAnimationFrame(rafId);
        document.body.style.overflow = previous;
      };
    }

    if (wasModalOpenRef.current) {
      wasModalOpenRef.current = false;
      if (restoreFocusOnCloseRef.current && previousFocusRef.current?.isConnected) {
        previousFocusRef.current.focus({ preventScroll: true });
      }
      previousFocusRef.current = null;
      restoreFocusOnCloseRef.current = true;
    }

    return undefined;
  }, [modalOpen, isPomodoroRoute]);

  // Keyboard shortcuts: Cmd/Ctrl+K to toggle, Esc to close, Tab containment
  useEffect(() => {
    if (isPomodoroRoute) return;

    const getFocusableElements = () => {
      const container = modalCardRef.current;
      if (!container) return [];
      return Array.from(
        container.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.getClientRects().length > 0);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (modalOpen) {
          closeModal(true);
        } else {
          openModal();
        }
        return;
      }

      if (!modalOpen) return;

      if (e.key === "Escape") {
        e.preventDefault();
        closeModal(true);
        return;
      }

      if (e.key === "Tab") {
        const focusable = getFocusableElements();
        if (focusable.length === 0) {
          e.preventDefault();
          modalCardRef.current?.focus();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement as HTMLElement | null;
        if (!active || !modalCardRef.current?.contains(active)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        } else if (e.shiftKey && active === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    const handleFocusIn = (e: FocusEvent) => {
      if (!modalOpen || !modalCardRef.current) return;
      const target = e.target;
      if (target instanceof Node && !modalCardRef.current.contains(target)) {
        const focusable = getFocusableElements();
        (focusable[0] ?? modalCardRef.current).focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("focusin", handleFocusIn);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("focusin", handleFocusIn);
    };
  }, [modalOpen, isPomodoroRoute]);

  const filteredResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return [];
    const words = query.split(/\s+/);
    return items.filter(({ name, kind, terms }) => {
      const text = [name, kind, terms].join(" ").toLowerCase();
      return words.every((word) => text.includes(word));
    });
  }, [items, searchQuery]);

  const safeActiveIdx =
    filteredResults.length > 0
      ? Math.min(Math.max(activeResultIdx, 0), filteredResults.length - 1)
      : -1;

  useEffect(() => {
    if (!modalOpen || safeActiveIdx < 0) return;
    resultRefs.current[safeActiveIdx]?.scrollIntoView({ block: "nearest" });
  }, [modalOpen, safeActiveIdx, filteredResults.length]);

  // Hide portfolio top bar on /pomodoro/ so the studio feels native; back arrow returns here
  if (isPomodoroRoute) {
    return null;
  }

  return (
    <header className="site-header">

      <div className="shell site-header__inner">
        {/* Brand with real profile photo and active status indicator */}
        <PortfolioLink href="/" className="brand" aria-label="Parth Khansali home">
          <div className="brand__pfp-wrap">
            <Image
              src={withBasePath("/profile.jpg")}
              alt="Parth Khansali"
              width={34}
              height={34}
              className="brand__avatar"
              priority
            />
            <span className="brand__pulse" aria-hidden="true" />
          </div>
          <span className="brand__name">Parth</span>
        </PortfolioLink>

        {/* Desktop Floating Navbar */}
        <nav
          ref={navRef}
          className="nav-pill"
          aria-label="Primary navigation"
          onMouseLeave={() => setHoveredIdx(null)}
          onBlur={() => setHoveredIdx(null)}
        >
          <div className="nav-glow-beam" aria-hidden="true" />
          <div className="nav-glow-core" aria-hidden="true" />

          {/* Sliding highlight indicator pill */}
          <div
            className="nav-pill__indicator"
            style={{
              transform: `translateX(${indicatorStyle.left}px)`,
              width: `${indicatorStyle.width}px`,
              opacity: indicatorStyle.opacity,
            }}
            aria-hidden="true"
          />

          {navigation.map((item, idx) => {
            const active = isCurrent(pathname, item.href);
            return (
              <PortfolioLink
                key={item.href}
                href={item.href}
                ref={(el) => {
                  linkRefs.current[idx] = el;
                }}
                className={`nav-pill__link ${active ? "is-active" : ""}`}
                aria-current={active ? "page" : undefined}
                onMouseEnter={() => setHoveredIdx(idx)}
                onFocus={() => setHoveredIdx(idx)}
              >
                {item.label}
                {!item.href.startsWith("/#") && <LinkPendingDot />}
              </PortfolioLink>
            );
          })}
        </nav>

        {/* Actions, Quick Search button, & Mobile Trigger */}
        <div className="site-header__actions">
          {/* Desktop Search / Command Menu Button */}
          <button
            type="button"
            className="nav-search-btn"
            onClick={openModal}
            title="Open command menu (⌘K)"
            aria-label="Search and menu"
            aria-haspopup="dialog"
            aria-expanded={modalOpen}
          >
            <svg
              className="nav-search-icon"
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <span className="nav-search-key">⌘K</span>
          </button>

          {/* Theme Switcher with Circular Reveal */}
          <ThemeToggle className="nav-theme-btn" />

          {/* Opt-in Interface Sound Toggle */}
          <SoundToggle className="nav-sound-btn" />

          {/* Say Hi Link */}
          <PortfolioLink
            href="/#contact"
            className="btn btn--primary btn--small nav-say-hi"
          >
            Say hi
          </PortfolioLink>
        </div>
      </div>

      {/* Navigation & Command Sheet Modal */}
      {modalOpen && (
        <div className="awrs-modal-backdrop" onClick={() => closeModal(true)}>
          <div
            ref={modalCardRef}
            tabIndex={-1}
            className="awrs-modal-card"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Site Navigation and Jump"
          >
            {/* Top Toolbar: Search + Reach Out + Theme + Close */}
            <div className="awrs-modal-top">
              <div className="awrs-search-bar">
                <svg
                  className="awrs-search-icon"
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="Search work, notes and more"
                  aria-label="Search the portfolio"
                  role="combobox"
                  aria-autocomplete="list"
                  aria-expanded={Boolean(searchQuery && filteredResults.length > 0)}
                  aria-controls={filteredResults.length ? "awrs-search-listbox" : undefined}
                  aria-activedescendant={
                    searchQuery && safeActiveIdx >= 0
                      ? `awrs-search-option-${safeActiveIdx}`
                      : undefined
                  }
                  onKeyDown={(event) => {
                    if (event.key === "ArrowDown" && filteredResults.length > 0) {
                      event.preventDefault();
                      setActiveResultIdx((prev) => (prev + 1) % filteredResults.length);
                      return;
                    }
                    if (event.key === "ArrowUp" && filteredResults.length > 0) {
                      event.preventDefault();
                      setActiveResultIdx(
                        (prev) => (prev - 1 + filteredResults.length) % filteredResults.length
                      );
                      return;
                    }
                    if (
                      event.key === "Enter" &&
                      !event.nativeEvent.isComposing &&
                      filteredResults.length > 0
                    ) {
                      event.preventDefault();
                      resultRefs.current[safeActiveIdx]?.click();
                    }
                  }}
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setActiveResultIdx(0);
                  }}
                  className="awrs-search-input"
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="awrs-search-clear"
                    onClick={() => {
                      setSearchQuery("");
                      setActiveResultIdx(0);
                      searchInputRef.current?.focus();
                    }}
                    aria-label="Clear search"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                )}
              </div>

              <PortfolioLink
                href="/#contact"
                className="awrs-reachout-btn"
                onClick={() => closeModal(false)}
              >
                Reach out
              </PortfolioLink>

              <ThemeToggle className="awrs-icon-btn" />

              <button
                type="button"
                className="awrs-icon-btn awrs-close-btn"
                onClick={() => closeModal(true)}
                aria-label="Close menu"
                title="Close menu (Esc)"
              >
                <IconClose size={15} />
              </button>
            </div>

            {/* Instant Search Results Dropdown */}
            {searchQuery.trim() && (
              <div
                id="awrs-search-listbox"
                role={filteredResults.length > 0 ? "listbox" : undefined}
                aria-label={filteredResults.length > 0 ? "Search results" : undefined}
                className="awrs-search-results"
                onKeyDown={(event) => {
                  if (event.key === "ArrowDown" && filteredResults.length > 0) {
                    event.preventDefault();
                    const next = (safeActiveIdx + 1) % filteredResults.length;
                    setActiveResultIdx(next);
                    resultRefs.current[next]?.focus();
                  } else if (event.key === "ArrowUp" && filteredResults.length > 0) {
                    event.preventDefault();
                    const next = (safeActiveIdx - 1 + filteredResults.length) % filteredResults.length;
                    setActiveResultIdx(next);
                    resultRefs.current[next]?.focus();
                  }
                }}
              >
                {filteredResults.length > 0 ? (
                  filteredResults.map((item, idx) => (
                    <PortfolioLink
                      key={item.href}
                      id={`awrs-search-option-${idx}`}
                      ref={(el) => {
                        resultRefs.current[idx] = el;
                      }}
                      href={item.href}
                      role="option"
                      aria-selected={idx === safeActiveIdx}
                      className={`awrs-search-item${idx === safeActiveIdx ? " is-active" : ""}`}
                      onMouseEnter={() => setActiveResultIdx(idx)}
                      onFocus={() => setActiveResultIdx(idx)}
                      onClick={() => closeModal(false)}
                    >
                      <div className="awrs-search-item__info">
                        <span className="awrs-search-item__name">{item.name}</span>
                        <span className="awrs-search-item__kind">{item.kind}</span>
                      </div>
                      <span className="awrs-search-item__arrow" aria-hidden="true">↗</span>
                    </PortfolioLink>
                  ))
                ) : (
                  <p role="status" className="awrs-search-empty">No matches for &quot;{searchQuery}&quot;</p>
                )}
              </div>
            )}

            {/* PAGES Section */}
            <div className="awrs-section awrs-section--pages">
              <p className="awrs-section-label">PAGES</p>
              <div className="awrs-pages-grid">
                <PortfolioLink
                  href="/"
                  className={`awrs-page-tile ${pathname === "/" ? "is-active" : ""}`}
                  onClick={() => closeModal(false)}
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                    <polyline points="9 22 9 12 15 12 15 22" />
                  </svg>
                  <span className="awrs-tile-label">Home</span>
                </PortfolioLink>

                <PortfolioLink
                  href="/projects/"
                  className={`awrs-page-tile ${pathname.startsWith("/projects") ? "is-active" : ""}`}
                  onClick={() => closeModal(false)}
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                  </svg>
                  <span className="awrs-tile-label">Projects</span>
                </PortfolioLink>

                <PortfolioLink
                  href="/notes/"
                  className={`awrs-page-tile ${pathname.startsWith("/notes") ? "is-active" : ""}`}
                  onClick={() => closeModal(false)}
                >
                  <IconFileText size={17} />
                  <span className="awrs-tile-label">Notes</span>
                </PortfolioLink>

                <PortfolioLink
                  href="/resume/"
                  className={`awrs-page-tile ${pathname.startsWith("/resume") ? "is-active" : ""}`}
                  onClick={() => closeModal(false)}
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                    <line x1="9" y1="7" x2="15" y2="7" />
                    <line x1="9" y1="11" x2="13" y2="11" />
                  </svg>
                  <span className="awrs-tile-label">Resume</span>
                </PortfolioLink>

                <PortfolioLink
                  href="/lounge/"
                  className={`awrs-page-tile ${pathname.startsWith("/lounge") ? "is-active" : ""}`}
                  onClick={() => closeModal(false)}
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="2" y="6" width="20" height="12" rx="2" />
                    <line x1="6" y1="12" x2="10" y2="12" />
                    <line x1="8" y1="10" x2="8" y2="14" />
                    <circle cx="15" cy="11" r="1" fill="currentColor" />
                    <circle cx="18" cy="13" r="1" fill="currentColor" />
                  </svg>
                  <span className="awrs-tile-label">Lounge</span>
                </PortfolioLink>

                <PortfolioLink
                  href="/pomodoro/"
                  className={`awrs-page-tile ${pathname.startsWith("/pomodoro") ? "is-active" : ""}`}
                  onClick={() => closeModal(false)}
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="13" r="8" />
                    <path d="M12 9v4l2.5 1.5" />
                    <path d="M9 2h6" />
                  </svg>
                  <span className="awrs-tile-label">Pomodoro</span>
                </PortfolioLink>

                <PortfolioLink
                  href="/#contact"
                  className="awrs-page-tile"
                  style={{ gridColumn: "1 / -1" }}
                  onClick={() => closeModal(false)}
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                    <circle cx="9" cy="10" r="1" fill="currentColor" />
                    <circle cx="12" cy="10" r="1" fill="currentColor" />
                    <circle cx="15" cy="10" r="1" fill="currentColor" />
                  </svg>
                  <span className="awrs-tile-label">Contact</span>
                </PortfolioLink>
              </div>
            </div>

            {/* CONNECT Section */}
            <div className="awrs-section awrs-section--connect">
              <p className="awrs-section-label">CONNECT</p>
              <div className="awrs-connect-grid">
                <a
                  href={siteConfig.links.github}
                  target="_blank"
                  rel="me noopener noreferrer"
                  className="awrs-connect-tile"
                  onClick={() => closeModal(false)}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                  </svg>
                  <span>GitHub</span>
                  <span className="awrs-tile-ext">↗</span>
                </a>

                <a
                  href={siteConfig.links.linkedin}
                  target="_blank"
                  rel="me noopener noreferrer"
                  className="awrs-connect-tile"
                  onClick={() => closeModal(false)}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                  </svg>
                  <span>LinkedIn</span>
                  <span className="awrs-tile-ext">↗</span>
                </a>

                <a
                  href={siteConfig.links.instagram}
                  target="_blank"
                  rel="me noopener noreferrer"
                  className="awrs-connect-tile"
                  onClick={() => closeModal(false)}
                >
                  <IconInstagram size={15} />
                  <span>Instagram</span>
                  <span className="awrs-tile-ext">↗</span>
                </a>

                <a
                  href={`mailto:${siteConfig.email}`}
                  className="awrs-connect-tile"
                  onClick={() => closeModal(false)}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                    <polyline points="22,6 12,13 2,6" />
                  </svg>
                  <span>Email</span>
                  <span className="awrs-tile-ext">↗</span>
                </a>
              </div>
            </div>

            {/* LEGAL Section directly matching awrs.me */}
            <div className="awrs-section awrs-section--legal">
              <p className="awrs-section-label">LEGAL</p>
              <div className="awrs-legal-row">
                <PortfolioLink
                  href="/privacy"
                  className="awrs-legal-tile"
                  onClick={() => closeModal(false)}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    <path d="M9 12l2 2 4-4" />
                  </svg>
                  <span>Privacy Policy</span>
                </PortfolioLink>

                <PortfolioLink
                  href="/terms"
                  className="awrs-legal-tile"
                  onClick={() => closeModal(false)}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                    <polyline points="10 9 9 9 8 9" />
                  </svg>
                  <span>Terms of Use</span>
                </PortfolioLink>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
