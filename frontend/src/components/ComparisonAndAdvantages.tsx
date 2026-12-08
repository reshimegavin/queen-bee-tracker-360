import { motion } from "framer-motion";
import {
  Check,
  X,
  Sparkles,
  Crown,
  Video,
  Wind,
  Hand,
  Luggage,
  Timer,
  Wallet,
  Leaf,
  AlertTriangle,
} from "lucide-react";
import { ADVANTAGES, COMPARISON_ROWS, type AdvantageItem } from "../data/projectData";

const ADV_ICONS: Record<AdvantageItem["icon"], typeof Sparkles> = {
  sparkles: Sparkles,
  crown: Crown,
  video: Video,
  wind: Wind,
  hand: Hand,
  luggage: Luggage,
  timer: Timer,
  wallet: Wallet,
  leaf: Leaf,
};

export function ComparisonAndAdvantages() {
  return (
    <>
      {/* 13. TRADITIONAL METHOD VS TRACKER 360 */}
      <section id="comparison" className="py-20 bg-[#FDF6E4] honeycomb-bg border-t border-[#ECE1C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-[#C87B06]">
              Method Comparison
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#231B15] mt-2">
              Conventional Method vs. Queen Bee Tracker 360
            </h2>
            <p className="text-[#5C4F44] mt-3">
              Side-by-side comparison of manual hive smoking and visual searching versus controlled
              electric smoke, camera observation, and AI-supported detection.
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-6 mb-8">
            {/* Conventional Method */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#ECE1C8]">
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-[#ECE1C8]">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#6B5D51]">
                    Traditional Practice
                  </span>
                  <h3 className="font-display text-2xl font-extrabold text-[#231B15]">
                    Conventional Method
                  </h3>
                </div>
                <span className="w-10 h-10 rounded-full bg-stone-100 flex items-center justify-center text-stone-600">
                  <X className="w-5 h-5" />
                </span>
              </div>
              <ul className="space-y-4">
                {[
                  "Manual hand-pump smoker",
                  "More physical effort during long inspections",
                  "Difficulty locating the queen (who may abscond when disturbed)",
                  "Less control over smoke release and temperature",
                  "Longer hive inspection time (~15–30 min per box)",
                  "More difficult to carry tools during field inspection",
                ].map((point) => (
                  <li key={point} className="flex items-start gap-3 text-sm text-[#5C4F44]">
                    <span className="w-5 h-5 rounded-full bg-red-50 border border-red-200 flex items-center justify-center shrink-0 mt-0.5">
                      <X className="w-3 h-3 text-red-600" />
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Queen Bee Tracker 360 */}
            <div className="bg-[#231B15] text-white rounded-3xl p-6 sm:p-8 border border-[#231B15] shadow-xl">
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/15">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#F9C94E]">
                    Smart Apiculture System
                  </span>
                  <h3 className="font-display text-2xl font-extrabold">Queen Bee Tracker 360</h3>
                </div>
                <span className="w-10 h-10 rounded-full bg-[#F5A623] flex items-center justify-center text-[#231B15]">
                  <Check className="w-5 h-5 stroke-[2.5]" />
                </span>
              </div>
              <ul className="space-y-4">
                {[
                  "Electrical smoker with continuous mild smoke output",
                  "Blower-assisted smoke without manual pumping",
                  "Regulated smoke release that keeps colonies calm",
                  "Camera-assisted observation of frames, brood, and eggs",
                  "AI-supported Queen Bee identification on uploaded frames",
                  "Portable battery-powered design with custom carry bag",
                ].map((point) => (
                  <li key={point} className="flex items-start gap-3 text-sm text-stone-100">
                    <span className="w-5 h-5 rounded-full bg-[#F5A623] flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3 h-3 text-[#231B15] stroke-[3]" />
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Detailed Aspect Table */}
          <div className="bg-white rounded-3xl border border-[#ECE1C8] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#FEF4D8] text-[#231B15] font-display text-xs uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-3.5">Comparison Aspect</th>
                    <th className="px-6 py-3.5">Conventional Method</th>
                    <th className="px-6 py-3.5">Queen Bee Tracker 360</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE1C8]">
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.aspect} className="hover:bg-[#FFFDF7]">
                      <td className="px-6 py-3.5 font-bold text-[#231B15]">{row.aspect}</td>
                      <td className="px-6 py-3.5 text-[#5C4F44]">{row.conventional}</td>
                      <td className="px-6 py-3.5 text-[#231B15] font-medium">{row.tracker360}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <p className="mt-4 text-xs text-[#6B5D51] flex items-center justify-center gap-1.5 text-center">
            <AlertTriangle className="w-3.5 h-3.5 text-[#C87B06]" />
            Note: AI-assisted detection supports the beekeeper alongside camera observation and is
            dependent on image clarity, lighting, and occlusion—it is not claimed to be 100%
            accurate in all conditions.
          </p>
        </div>
      </section>

      {/* 14. ADVANTAGES */}
      <section id="advantages" className="py-20 bg-white border-t border-[#ECE1C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-[#C87B06]">
              Key Advantages
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#231B15] mt-2">
              Why Queen Bee Tracker 360 Makes a Difference
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {ADVANTAGES.map((adv, idx) => {
              const Icon = ADV_ICONS[adv.icon];
              return (
                <motion.div
                  key={adv.title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{ duration: 0.4, delay: idx * 0.04 }}
                  className="bg-[#FFFDF7] rounded-2xl p-6 border border-[#ECE1C8] hover:border-[#F5A623] transition-all flex items-start gap-4"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#FEF4D8] border border-[#F5A623]/30 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5 text-[#C87B06]" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-base text-[#231B15]">{adv.title}</h3>
                    <p className="text-sm text-[#5C4F44] mt-1.5 leading-relaxed">
                      {adv.description}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
