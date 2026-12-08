import { motion } from "framer-motion";
import { ScanSearch, Compass, Sparkles } from "lucide-react";

interface HeroSectionProps {
  onDetectClick: () => void;
  onExploreClick: () => void;
}

export function HeroSection({ onDetectClick, onExploreClick }: HeroSectionProps) {
  return (
    <section
      id="home"
      className="relative py-7 sm:py-9 overflow-hidden honeycomb-bg bg-[#FFFDF7] border-b border-[#ECE1C8]"
    >
      {/* Subtle Manukah-inspired warm amber right accent */}
      <div
        aria-hidden="true"
        className="hidden lg:block absolute top-0 right-0 w-[32%] h-full bg-[#F5A623]/12 -z-0"
        style={{ clipPath: "polygon(18% 0, 100% 0, 100% 100%, 0% 100%)" }}
      />

      {/* Animated floating honeycomb + honeybee accents */}
      <motion.div
        aria-hidden="true"
        animate={{ y: [0, -7, 0], rotate: [0, 3, 0] }}
        transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
        className="hidden xl:block absolute top-4 right-10 w-16 h-16 hex-mask overflow-hidden border-2 border-[#F5A623]/60 opacity-85 shadow-sm pointer-events-none"
      >
        <img
          src="/images/honeycomb-bee-art.jpg"
          alt=""
          className="w-full h-full object-cover"
        />
      </motion.div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid lg:grid-cols-12 gap-6 items-center">
          {/* Compact Left Hero Heading & CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-8 space-y-3.5"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FEF4D8] border border-[#F5A623]/40 text-[#9B5D00] text-[11px] font-bold tracking-wider uppercase">
              <Sparkles className="w-3.5 h-3.5 text-[#C87B06]" />
              Queen Bee Tracker 360 • Live AI Vision
            </div>

            <h1 className="font-display text-2xl sm:text-3xl lg:text-[2.45rem] font-extrabold text-[#231B15] leading-[1.14] tracking-tight">
              Intelligent Hive Monitoring.{" "}
              <span className="relative inline-block">
                <span className="relative z-10 text-[#C87B06]">Queen Bee Detection.</span>
                <span className="absolute bottom-0.5 left-0 w-full h-2.5 bg-[#F9C94E]/35 -z-0 rounded-xs" />
              </span>
            </h1>

            <p className="text-sm sm:text-base text-[#5C4F44] leading-relaxed max-w-2xl">
              A smart beekeeping system combining an electric smoker, controlled smoke release,
              camera-based hive observation, and AI-powered Queen Bee detection.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onDetectClick}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F5A623] hover:bg-[#E09212] text-[#231B15] font-bold text-sm shadow-sm shadow-[#F5A623]/25 transition-all hover:-translate-y-0.5 cursor-pointer"
              >
                <ScanSearch className="w-4 h-4" />
                Detect Queen Bee
              </button>

              <button
                type="button"
                onClick={onExploreClick}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-[#FDF6E4] text-[#231B15] font-semibold text-sm border border-[#DFD2B5] transition-all cursor-pointer"
              >
                <Compass className="w-4 h-4 text-[#C87B06]" />
                Explore the Project
              </button>
            </div>
          </motion.div>

          {/* Compact Right Visual Honeybee + Honeycomb Strip */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.08 }}
            className="hidden lg:flex lg:col-span-4 items-center justify-end gap-3"
          >
            <div className="relative flex items-center gap-3 bg-white/95 px-4 py-3 rounded-2xl border border-[#ECE1C8] shadow-sm">
              <motion.div
                animate={{ scale: [1, 1.04, 1] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="w-16 h-16 shrink-0 hex-mask overflow-hidden border border-[#F5A623]"
              >
                <img
                  src="/images/samples/sample-queen-1.jpg"
                  alt="Honeybee colony frame"
                  className="w-full h-full object-cover"
                />
              </motion.div>
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#C87B06]">
                  YOLOv8 Detection Engine
                </div>
                <p className="text-xs font-semibold text-[#231B15] mt-0.5 leading-snug">
                  Upload a multi-bee comb photo below to locate the Queen Bee immediately.
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
