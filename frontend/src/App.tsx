import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ScanSearch } from "lucide-react";
import { Navbar, type ActivePage } from "./components/Navbar";
import { HeroSection } from "./components/HeroSection";
import { QueenDetectionStudio, type DetectionMode } from "./components/QueenDetectionStudio";
import { ExploreProjectBanner } from "./components/ExploreProjectBanner";
import { AboutAndObjectives } from "./components/AboutAndObjectives";
import { HardwareSection } from "./components/HardwareSection";
import { WorkingPrincipleSection } from "./components/WorkingPrincipleSection";
import { ApplicationsAndTrials } from "./components/ApplicationsAndTrials";
import { ComparisonAndAdvantages } from "./components/ComparisonAndAdvantages";
import { RoadmapSection } from "./components/RoadmapSection";
import { GallerySection } from "./components/GallerySection";
import { Footer } from "./components/Footer";

const SHOWCASE_ANCHORS = [
  { label: "About", id: "about" },
  { label: "Objectives", id: "objectives" },
  { label: "Hardware", id: "hardware" },
  { label: "Working Principle", id: "working" },
  { label: "Applications", id: "applications" },
  { label: "Field Trials", id: "field-trials" },
  { label: "Comparison", id: "comparison" },
  { label: "Advantages", id: "advantages" },
  { label: "Future Plan", id: "future-plan" },
  { label: "Gallery", id: "gallery" },
];

export function App() {
  const [activePage, setActivePage] = useState<ActivePage>(() =>
    window.location.hash === "#project" ? "project" : "detection"
  );
  const [detectionMode, setDetectionMode] = useState<DetectionMode>("live");
  const [uploadTriggerSignal, setUploadTriggerSignal] = useState(0);

  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === "#project") {
        setActivePage("project");
      } else if (window.location.hash === "#detection" || window.location.hash === "") {
        setActivePage("detection");
      }
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const navigateTo = (page: ActivePage, sectionId?: string) => {
    setActivePage(page);
    if (page === "project") {
      window.history.replaceState(null, "", "#project");
      window.setTimeout(() => {
        if (sectionId) {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      }, 60);
    } else {
      window.history.replaceState(null, "", "#detection");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF7] text-[#231B15]">
      <Navbar activePage={activePage} onNavigate={(page) => navigateTo(page)} />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          {activePage === "detection" ? (
            <motion.div
              key="detection-page"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <HeroSection
                onDetectClick={() => {
                  document
                    .getElementById("ai-detection")
                    ?.scrollIntoView({ behavior: "smooth" });
                  if (detectionMode === "upload") {
                    setUploadTriggerSignal((n) => n + 1);
                  }
                }}
                onExploreClick={() => navigateTo("project")}
              />
              <QueenDetectionStudio
                activeMode={detectionMode}
                onModeChange={setDetectionMode}
                uploadTriggerSignal={uploadTriggerSignal}
              />
              <ExploreProjectBanner onExploreClick={() => navigateTo("project")} />
            </motion.div>
          ) : (
            <motion.div
              key="project-showcase-page"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              {/* Dedicated Project Showcase Sub-Header */}
              <div className="bg-[#FDF6E4] border-b border-[#ECE1C8] py-4">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => navigateTo("detection")}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white hover:bg-[#FEF4D8] text-[#231B15] text-xs font-bold border border-[#DFD2B5] transition-colors cursor-pointer shrink-0"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 text-[#C87B06]" />
                      Back to Detection
                    </button>
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#C87B06] block">
                        Project Showcase
                      </span>
                      <span className="font-display font-bold text-sm text-[#231B15]">
                        Smart Electric Smoker with Hive Monitoring System
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
                    {SHOWCASE_ANCHORS.map((item) => (
                      <a
                        key={item.id}
                        href={`#${item.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          document
                            .getElementById(item.id)
                            ?.scrollIntoView({ behavior: "smooth" });
                        }}
                        className="px-3 py-1.5 rounded-full bg-white/90 hover:bg-[#F5A623] text-[#5C4F44] hover:text-[#231B15] text-xs font-semibold border border-[#ECE1C8] whitespace-nowrap transition-colors"
                      >
                        {item.label}
                      </a>
                    ))}
                  </div>
                </div>
              </div>

              <AboutAndObjectives />
              <HardwareSection />
              <WorkingPrincipleSection />
              <ApplicationsAndTrials />
              <ComparisonAndAdvantages />
              <RoadmapSection />
              <GallerySection />

              {/* Bottom CTA back to Queen Bee Detection */}
              <section className="py-14 bg-[#FDF6E4] border-t border-[#ECE1C8]">
                <div className="max-w-3xl mx-auto px-4 text-center space-y-4">
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#231B15]">
                    Ready to Test Queen Bee Detection?
                  </h2>
                  <p className="text-sm sm:text-base text-[#5C4F44]">
                    Return to the live AI Queen Bee Detection workspace to upload a hive frame and
                    locate the Queen Bee using the preserved YOLOv8 model.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigateTo("detection")}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#F5A623] hover:bg-[#E09212] text-[#231B15] font-extrabold text-sm sm:text-base shadow-md shadow-[#F5A623]/25 transition-all cursor-pointer"
                  >
                    <ScanSearch className="w-5 h-5" />
                    Detect Queen Bee
                  </button>
                </div>
              </section>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Footer onNavigate={navigateTo} />
    </div>
  );
}

export default App;
