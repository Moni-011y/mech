import Navbar from '../components/Navigation/Navbar';
import Footer from '../components/Navigation/Footer';
import ScrollVideoHero from '../components/Home/ScrollVideoHero';
import AboutLasakSection from '../components/Home/AboutLasakSection';

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-background text-text-primary">
      <Navbar />

      {/* Hero — scroll-driven cinematic engineering animation */}
      <ScrollVideoHero />

      {/* About LASAK EDU — institute introduction */}
      <AboutLasakSection />

      <Footer />
    </div>
  );
}
