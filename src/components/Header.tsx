import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import { ArrowRight, ArrowUpRight, ChevronDown, Menu, Search, X } from 'lucide-react';
import { PRIMARY_NAV_MENUS, type MegaMenuConfig } from '../data/siteData';
import {
  resolveServiceTarget,
  scrollToCapabilityCard,
} from '../utils/serviceNavigation';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  onOpenContact: (topic?: string) => void;
  currentRoute?: 'home' | 'ai-search';
  onNavigateAiSearch?: () => void;
  onNavigateHome?: (hash?: string) => void;
}

export function Header({
  onOpenContact,
  currentRoute = 'home',
  onNavigateAiSearch,
  onNavigateHome,
}: HeaderProps) {
  const [scrolled, setScrolled] = useState(false);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [pinnedMenuId, setPinnedMenuId] = useState<string | null>(null);
  const [mobileOpenMenu, setMobileOpenMenu] = useState<string | null>('services');

  const headerRef = useRef<HTMLElement>(null);
  const drawerRef = useRef<HTMLDialogElement>(null);
  const closeTimerRef = useRef<number | null>(null);

  const activeMenu: MegaMenuConfig | undefined = PRIMARY_NAV_MENUS.find(
    (menu) => menu.id === activeMenuId,
  );

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && activeMenuId) {
        setActiveMenuId(null);
        setPinnedMenuId(null);
      }
    };

    const handleClickOutside = (event: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setActiveMenuId(null);
        setPinnedMenuId(null);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [activeMenuId]);

  const clearCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearCloseTimer();
  }, []);

  const scheduleClose = () => {
    if (pinnedMenuId) return;
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setActiveMenuId(null);
    }, 160);
  };

  const handleTriggerEnter = (id: string) => {
    if (!window.matchMedia('(hover: hover)').matches) return;
    clearCloseTimer();
    setActiveMenuId(id);
  };

  const handleTriggerClick = (id: string) => {
    clearCloseTimer();
    if (pinnedMenuId === id) {
      setPinnedMenuId(null);
      setActiveMenuId(null);
    } else {
      setPinnedMenuId(id);
      setActiveMenuId(id);
    }
  };

  const closeMegaMenu = () => {
    clearCloseTimer();
    setActiveMenuId(null);
    setPinnedMenuId(null);
  };

  const openMobileDrawer = () => {
    drawerRef.current?.showModal();
  };

  const closeMobileDrawer = () => {
    drawerRef.current?.close();
  };

  const goHomeHash = (event: ReactMouseEvent<HTMLAnchorElement>, hash: string) => {
    closeMegaMenu();
    closeMobileDrawer();
    if (currentRoute === 'ai-search' && onNavigateHome) {
      event.preventDefault();
      onNavigateHome(hash);
    }
  };

  const handleOpenAiSearchPage = (event: ReactMouseEvent<HTMLAnchorElement>) => {
    closeMegaMenu();
    closeMobileDrawer();
    if (onNavigateAiSearch) {
      event.preventDefault();
      onNavigateAiSearch();
    }
  };

  const handleNavAnchorClick = (
    event: ReactMouseEvent<HTMLAnchorElement>,
    href: string,
  ) => {
    closeMegaMenu();
    closeMobileDrawer();

    if (!href.startsWith('#')) return;

    if (currentRoute === 'ai-search' && onNavigateHome) {
      event.preventDefault();
      onNavigateHome(href);
      return;
    }

    const serviceTarget = resolveServiceTarget(href);
    if (serviceTarget) {
      event.preventDefault();
      if (window.location.hash !== href) {
        window.history.pushState(null, '', href);
      }
      window.requestAnimationFrame(() => {
        scrollToCapabilityCard(serviceTarget.cardId, 'smooth', headerRef.current);
      });
      return;
    }

    const target = document.getElementById(href.slice(1));
    if (!target) return;

    event.preventDefault();
    if (window.location.hash !== href) {
      window.history.pushState(null, '', href);
    }
    window.requestAnimationFrame(() => {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  return (
    <>
      <header
        ref={headerRef}
        className={`site-header ${scrolled ? 'is-scrolled' : ''}`}
        onMouseLeave={scheduleClose}
        onBlur={(event) => {
          if (
            activeMenuId &&
            headerRef.current &&
            event.relatedTarget &&
            !headerRef.current.contains(event.relatedTarget as Node)
          ) {
            closeMegaMenu();
          }
        }}
      >
        <div className="header-inner">
          <a href="#home" aria-label="DigitalZenX Home" onClick={(e) => goHomeHash(e, '#home')}>
            <BrandLogo />
          </a>

          <nav className="desktop-nav" aria-label="Primary">
            <a
              className={`nav-link${currentRoute === 'home' ? ' nav-link--active' : ''}`}
              href="#home"
              onClick={(e) => goHomeHash(e, '#home')}
            >
              Home
            </a>

            <a
              className={`nav-link${currentRoute === 'ai-search' ? ' nav-link--active' : ''}`}
              href="/ai-search"
              onClick={handleOpenAiSearchPage}
            >
              AI Search
            </a>

            {PRIMARY_NAV_MENUS.map((menu) => {
              const isOpen = activeMenuId === menu.id;
              if (menu.id === 'our-work') {
                return (
                  <a
                    key={menu.id}
                    className="nav-link"
                    href="#portfolio"
                    onClick={(e) => goHomeHash(e, '#portfolio')}
                  >
                    {menu.label}
                  </a>
                );
              }
              return (
                <div
                  key={menu.id}
                  className="nav-item"
                  onMouseEnter={() => handleTriggerEnter(menu.id)}
                >
                  <button
                    type="button"
                    className="nav-trigger"
                    aria-expanded={isOpen}
                    aria-controls={`mega-${menu.id}`}
                    onClick={() => handleTriggerClick(menu.id)}
                  >
                    <span>{menu.label}</span>
                    <ChevronDown aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </nav>

          <div className="header-actions">
            <a
              href="/ai-search"
              className="header-search-btn"
              aria-label="Open DigitalZenX AI Search"
              title="AI Search"
              onClick={handleOpenAiSearchPage}
            >
              <Search size={19} strokeWidth={1.9} aria-hidden="true" />
            </a>

            <button
              type="button"
              className="btn-red-pill header-cta"
              onClick={() => {
                closeMegaMenu();
                onOpenContact('Get in Touch');
              }}
            >
              <span>Get in Touch</span>
              <ArrowUpRight size={16} strokeWidth={2.2} aria-hidden="true" />
            </button>

            <button
              type="button"
              className="mobile-menu-btn"
              aria-label="Open navigation menu"
              onClick={openMobileDrawer}
            >
              <Menu size={20} aria-hidden="true" />
            </button>
          </div>
        </div>

        {activeMenu && (
          <div
            id={`mega-${activeMenu.id}`}
            className="mega-panel"
            onMouseEnter={clearCloseTimer}
            onMouseLeave={scheduleClose}
          >
            <div className={`mega-inner ${activeMenu.featured ? '' : 'mega-inner--two'}`}>
              <div className="mega-intro">
                <h3>{activeMenu.introTitle}</h3>
                <p>{activeMenu.introText}</p>
                <a
                  href={activeMenu.introCtaHref}
                  className="text-link text-link--dark"
                  onClick={(e) => handleNavAnchorClick(e, activeMenu.introCtaHref)}
                >
                  <span>{activeMenu.introCtaLabel}</span>
                  <ArrowRight aria-hidden="true" />
                </a>
              </div>

              <div className="mega-columns">
                {activeMenu.columns.map((col) => (
                  <div key={col.heading}>
                    <div className="mega-col-title">{col.heading}</div>
                    <ul className="mega-list">
                      {col.items.map((item) => (
                        <li key={item.label}>
                          <a
                            href={item.href}
                            className="mega-item-link"
                            onClick={(e) => handleNavAnchorClick(e, item.href)}
                          >
                            <span className="mega-item-head">
                              {item.label}
                              {item.badge && <span className="mega-item-badge">{item.badge}</span>}
                            </span>
                            <span className="mega-item-desc">{item.description}</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              {activeMenu.featured && (
                <div className="mega-featured">
                  <div className="mega-featured-eyebrow">{activeMenu.featured.eyebrow}</div>
                  <h4>{activeMenu.featured.title}</h4>
                  <p>{activeMenu.featured.text}</p>
                  <a
                    href={activeMenu.featured.href}
                    className="text-link text-link--dark"
                    onClick={(e) => handleNavAnchorClick(e, activeMenu.featured!.href)}
                  >
                    <span>{activeMenu.featured.ctaLabel}</span>
                    <ArrowRight aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <dialog
        ref={drawerRef}
        className="mobile-drawer"
        aria-label="Mobile Navigation"
        onClick={(e) => {
          if (e.target === drawerRef.current) closeMobileDrawer();
        }}
      >
        <div className="mobile-drawer-panel">
          <div className="mobile-drawer-head">
            <BrandLogo />
            <button
              type="button"
              className="mobile-drawer-close"
              aria-label="Close navigation menu"
              onClick={closeMobileDrawer}
              autoFocus
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>

          <nav aria-label="Mobile" className="mobile-nav-list">
            <a href="#home" className="mobile-nav-home" onClick={(e) => goHomeHash(e, '#home')}>
              Home
            </a>

            <a href="/ai-search" className="mobile-nav-home" onClick={handleOpenAiSearchPage}>
              AI Search
            </a>

            {PRIMARY_NAV_MENUS.map((menu) => {
              const expanded = mobileOpenMenu === menu.id;
              return (
                <div key={menu.id}>
                  <button
                    type="button"
                    className="mobile-accordion-btn"
                    aria-expanded={expanded}
                    aria-controls={`mobile-sub-${menu.id}`}
                    onClick={() => setMobileOpenMenu(expanded ? null : menu.id)}
                  >
                    <span>{menu.label}</span>
                    <ChevronDown aria-hidden="true" />
                  </button>
                  {expanded && (
                    <div id={`mobile-sub-${menu.id}`} className="mobile-submenu">
                      {menu.columns.map((col) => (
                        <div key={col.heading}>
                          <div className="mobile-submenu-heading">{col.heading}</div>
                          <ul>
                            {col.items.map((item) => (
                              <li key={item.label}>
                                <a
                                  href={item.href}
                                  onClick={(e) => handleNavAnchorClick(e, item.href)}
                                >
                                  {item.label}
                                </a>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          <div className="mobile-drawer-cta">
            <button
              type="button"
              className="btn-red-pill"
              onClick={() => {
                closeMobileDrawer();
                onOpenContact('Get in Touch');
              }}
            >
              <span>Get in Touch</span>
              <ArrowUpRight size={16} strokeWidth={2.2} aria-hidden="true" />
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
