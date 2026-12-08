import { motion } from "framer-motion";
import { Compass, ArrowRight, Flame, Camera, ShieldCheck } from "lucide-react";

interface ExploreProjectBannerProps {
  onExploreClick: () => void;
}

export function ExploreProjectBanner({ onExploreClick }: ExploreProjectBannerProps) {
  return (
    <section className="py-12 bg-[#FDF6E4] honeycomb-bg border-t border-[#ECE1C8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.45 }}
          className="bg-white rounded-3xl border border-[#ECE1C8] p-6 sm:p-8 shadow-sm grid lg:grid-cols-12 gap-8 items-center"
        >
          <div className="lg:col-span-5">
            <div className="relative rounded-2xl overflow-hidden aspect-[16/10] border border-[#ECE1C8] bg-[#1E1814]">
              <img
                src="/images/hero-demo.jpg"
                alt="Smart Electric Smoker with Hive Monitoring System physical hardware prototype"
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-2.5 left-2.5 px-3 py-1 rounded-full bg-[#231B15]/85 text-[#F9C94E] text-[11px] font-bold">
                Physical Prototype • Field-Tested at GKVK Bangalore
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#C87B06]">
              Complete Physical Beekeeping System
            </div>

            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#231B15] leading-tight">
              Smart Electric Smoker with Hive Monitoring System
            </h2>

            <p className="text-sm sm:text-base text-[#5C4F44] leading-relaxed">
              This AI detection workspace is powered by the physical{" "}
              <strong className="text-[#231B15]">Queen Bee Tracker 360</strong> hardware platform—combining
              a regulated electric smoker, blower airflow control, portable camera display, and
              field-tested apiary ergonomics.
            </p>

            <div className="flex flex-wrap gap-3 text-xs font-semibold text-[#231B15]">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FDF6E4] border border-[#ECE1C8]">
                <Flame className="w-3.5 h-3.5 text-[#C87B06]" />
                Regulated Smoke
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FDF6E4] border border-[#ECE1C8]">
                <Camera className="w-3.5 h-3.5 text-[#C87B06]" />
                Camera Observation
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FDF6E4] border border-[#ECE1C8]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#C87B06]" />
                5 Recorded Field Trials
              </span>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={onExploreClick}
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-full bg-[#231B15] hover:bg-[#3A2D23] text-white font-bold text-sm sm:text-base transition-all hover:-translate-y-0.5 cursor-pointer shadow-sm"
              >
                <Compass className="w-4 h-4 text-[#F5A623]" />
                Explore the Project
                <ArrowRight className="w-4 h-4 text-[#F5A623]" />
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
