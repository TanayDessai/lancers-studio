import PageShell from './components/PageShell.jsx';
import Software from './components/Software.jsx';
import ClosingCTA from './components/ClosingCTA.jsx';
import content from './content.json';

// The landing menu, pointed back at the landing page. "Software" and "Contact"
// stay on this page, which has its own contact section.
const nav = {
  ...content.nav,
  home: { ...content.nav.home, href: '/' },
  menu: content.nav.menu.map((item) => ({
    ...item,
    href: item.href === '/software/'
        ? '#software'
        : item.href.startsWith('#') && item.href !== '#contact'
          ? `/${item.href}`
          : item.href,
  })),
};

export default function SoftwareApp() {
  return (
    <PageShell content={content} nav={nav}>
      <Software content={content.software} />
      <ClosingCTA content={content.software.cta} />
    </PageShell>
  );
}
