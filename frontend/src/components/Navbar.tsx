import { motion } from "framer-motion";
import { ScanSearch, Compass } from "lucide-react";

export type ActivePage = "detection" | "project";

interface NavbarProps {
  activePage: ActivePage;
  onNavigate: (page: ActivePage) => void;
}

export function Navbar({ activePage, onNavigate }: NavbarProps) {
  return (
    <header className="sticky top-0 inset-x-0 z-50 bg-[#FFFDF7]/95 backdrop-blur-md border-b border-[#ECE1C8] shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between gap-4">
        {/* Official Brand Title + Uploaded Honeybee Hex Emblem */}
        <button
          type="button"
          onClick={() => onNavigate("detection")}
          className="flex items-center gap-3 group text-left cursor-pointer min-w-0"
        >
          <motion.div
            whileHover={{ rotate: 8, scale: 1.06 }}
            transition={{ type: "spring", stiffness: 320, damping: 18 }}
            className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 hex-badge overflow-hidden border border-[#F5A623] bg-[#FEF4D8] shadow-xs"
          >
            <img
              src="/images/honeycomb-bee-art.jpg"
              alt="Honeybee emblem"
              className="w-full h-full object-cover"
            />
          </motion.div>
          <div className="min-w-0 leading-tight">
            <span className="font-display font-extrabold text-sm sm:text-base lg:text-lg tracking-tight text-[#231B15] block truncate">
              Smart Electric Smoker with{" "}
              <span className="text-[#C87B06]">Hive Monitoring System</span>
            </span>
            <span className="text-[11px] font-medium text-[#6B5D51] tracking-wide uppercase hidden sm:block">
              Queen Bee Tracker 360 • AI Queen Bee Detection
            </span>
          </div>
        </button>

        {/* Minimal Navigation: Detection & Explore Project */}
        <nav className="flex items-center gap-2 shrink-0" aria-label="Primary navigation">
          <button
            type="button"
            onClick={() => onNavigate("detection")}
            className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activePage === "detection"
                ? "bg-[#F5A623] text-[#231B15] shadow-xs"
                : "text-[#5C4F44] hover:text-[#231B15] hover:bg-[#FEF4D8]"
            }`}
          >
            <ScanSearch className="w-4 h-4" />
            <span>Detection</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("project")}
            className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer border ${
              activePage === "project"
                ? "bg-[#231B15] text-white border-[#231B15] shadow-xs"
                : "bg-white text-[#231B15] border-[#DFD2B5] hover:bg-[#FDF6E4]"
            }`}
          >
            <Compass className="w-4 h-4 text-[#C87B06]" />
            <span>Explore Project</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
