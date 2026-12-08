import { useCallback, useLayoutEffect, useState } from 'react';
import SmoothScrollProvider, { useSmoothScroll } from '../lib/SmoothScroll.jsx';
import SiteFooter from './SiteFooter.jsx';
import NavPill from './NavPill.jsx';
import MenuOverlay from './MenuOverlay.jsx';

/** Chrome shared by every page: smooth scroll, nav pill, menu overlay, footer. */
export default function PageShell({ content, nav = content.nav, children }) {
  return (
    <SmoothScrollProvider>
      <Shell content={content} nav={nav}>
        {children}
      </Shell>
    </SmoothScrollProvider>
  );
}

function Shell({ content, nav, children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { lenis } = useSmoothScroll();

  // The overlay owns the scroll while it is up. This has to be a layout
  // effect: a menu link both closes the overlay and navigates, and the
  // delegated lenis.scrollTo runs as the click bubbles on to the document —
  // Lenis ignores scrollTo while stopped, so the restart must have already
  // committed by then.
  useLayoutEffect(() => {
    if (!lenis) return undefined;
    if (menuOpen) lenis.stop();
    else lenis.start();
  }, [lenis, menuOpen]);

  const openMenu = useCallback(() => setMenuOpen(true), []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  // A menu link both navigates and closes the overlay. It is handled here
  // rather than by the delegated handler in SmoothScrollProvider, because
  // closing the overlay detaches the anchor mid-click — and because Lenis
  // is stopped at that instant and would drop the scrollTo.
  const navigateFromMenu = useCallback(
    (event, href) => {
      // Only same-page anchors scroll; other pages and external links navigate normally.
      const target = href.startsWith('#') && document.getElementById(href.slice(1));
      setMenuOpen(false);
      if (!target || !lenis) return; // no Lenis: let the native anchor jump
      event.preventDefault();
      lenis.start();
      lenis.scrollTo(target, { duration: 1.6 });
    },
    [lenis]
  );

  return (
    <>
      <main>{children}</main>

      <SiteFooter content={content.footer} brand={content.brand} />

      <NavPill content={nav} onOpenMenu={openMenu} />
      <MenuOverlay
        content={nav}
        brand={content.brand}
        open={menuOpen}
        onClose={closeMenu}
        onNavigate={navigateFromMenu}
      />
    </>
  );
}
