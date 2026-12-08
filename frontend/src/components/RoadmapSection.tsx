import { motion } from "framer-motion";
import { Compass, Milestone } from "lucide-react";
import { FUTURE_ROADMAP } from "../data/projectData";

export function RoadmapSection() {
  return (
    <section id="future-plan" className="py-20 bg-[#FDF6E4] border-t border-[#ECE1C8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-widest text-[#C87B06]">
              Future Development Roadmap
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#231B15] mt-2">
              Planned Next-Phase Enhancements
            </h2>
            <p className="text-[#5C4F44] mt-2">
              The items below represent future engineering and research goals beyond the current
              completed prototype and web AI detection system.
            </p>
          </div>
          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#ECE1C8] text-xs font-bold text-[#9B5D00] self-start">
            <Compass className="w-4 h-4 text-[#C87B06]" />
            Planned Goals (Not Yet Implemented)
          </span>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FUTURE_ROADMAP.map((item, idx) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.4, delay: idx * 0.05 }}
              className="bg-white rounded-3xl p-6 border border-[#ECE1C8] relative overflow-hidden"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#C87B06] bg-[#FEF4D8] px-3 py-1 rounded-full">
                  <Milestone className="w-3.5 h-3.5" />
                  {item.category}
                </span>
                <span className="font-mono text-xs font-semibold text-[#8E7F70]">
                  Phase 0{item.id}
                </span>
              </div>
              <h3 className="font-display font-bold text-lg text-[#231B15]">{item.title}</h3>
              <p className="text-sm text-[#5C4F44] mt-2 leading-relaxed">{item.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
