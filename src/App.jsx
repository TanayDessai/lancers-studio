import PageShell from './components/PageShell.jsx';
import Hero from './components/Hero.jsx';
import Statement from './components/Statement.jsx';
import About from './components/About.jsx';
import FacadeInstall from './components/FacadeInstall.jsx';
import Services from './components/Services.jsx';
import Systems from './components/Systems.jsx';
import Problems from './components/Problems.jsx';
import Capability from './components/Capability.jsx';
import Clients from './components/Clients.jsx';
import WhyUs from './components/WhyUs.jsx';
import Precision from './components/Precision.jsx';
import ClosingCTA from './components/ClosingCTA.jsx';
import content from './content.json';

export default function App() {
  return (
    <PageShell content={content}>
      <Hero content={content.hero} brand={content.brand} media={content.images.heroMedia} />
      <Statement content={content.intro} />
      <About content={content.about} />
      <FacadeInstall content={content.install} floors={26} reflect={1.6} />
      <Services content={content.services} />
      <Systems content={content.systems} />
      <Problems content={content.problems} />
      <Capability content={content.capability} />
      <Clients content={content.clients} />
      <WhyUs content={content.why} />
      <Precision content={content.precision} />
      <ClosingCTA content={content.cta} />
    </PageShell>
  );
}
