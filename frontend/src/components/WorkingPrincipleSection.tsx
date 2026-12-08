import { useState } from "react";
import { motion } from "framer-motion";
import { Flame, Wind, Camera, ScanSearch, CheckCircle, Info } from "lucide-react";
import { WORKING_STEPS } from "../data/projectData";

const STEP_ICONS = [Flame, Wind, Camera, ScanSearch, CheckCircle];

export function WorkingPrincipleSection() {
  const [activeStep, setActiveStep] = useState<number>(1);

  return (
    <section id="working" className="py-20 bg-[#FDF6E4] honeycomb-bg border-t border-[#ECE1C8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-widest text-[#C87B06]">
            Working Principle
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#231B15] mt-2">
            5-Step Field &amp; AI Inspection Workflow
          </h2>
          <p className="text-[#5C4F44] mt-3">
            From lighting the eco-friendly smoker to AI-assisted Queen Bee identification and calm
            colony inspection.
          </p>
        </div>

        {/* Interactive Timeline */}
        <div className="grid lg:grid-cols-5 gap-4">
          {WORKING_STEPS.map((item, index) => {
            const Icon = STEP_ICONS[index];
            const isActive = activeStep === item.step;
            return (
              <motion.button
                key={item.step}
                type="button"
                onClick={() => setActiveStep(item.step)}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.4, delay: index * 0.06 }}
                className={`text-left rounded-3xl p-5 border transition-all flex flex-col justify-between relative ${
                  isActive
                    ? "bg-[#231B15] text-white border-[#231B15] shadow-xl -translate-y-1"
                    : "bg-white text-[#231B15] border-[#ECE1C8] hover:border-[#F5A623]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div
                      className={`w-11 h-11 hex-badge flex items-center justify-center font-display font-extrabold text-sm ${
                        isActive ? "bg-[#F5A623] text-[#231B15]" : "bg-[#FEF4D8] text-[#C87B06]"
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span
                      className={`text-xs font-mono font-semibold px-2.5 py-1 rounded-full ${
                        isActive
                          ? "bg-white/10 text-[#F9C94E]"
                          : "bg-[#FDF6E4] text-[#6B5D51]"
                      }`}
                    >
                      STEP {item.step}
                    </span>
                  </div>

                  <h3 className="font-display font-bold text-lg leading-snug">{item.title}</h3>
                  <p
                    className={`text-xs font-medium mt-1 ${
                      isActive ? "text-[#F9C94E]" : "text-[#C87B06]"
                    }`}
                  >
                    {item.subtitle}
                  </p>
                  <p
                    className={`text-sm mt-3 leading-relaxed ${
                      isActive ? "text-stone-200" : "text-[#5C4F44]"
                    }`}
                  >
                    {item.description}
                  </p>
                </div>

                <div
                  className={`mt-4 pt-3 border-t text-xs font-semibold ${
                    isActive
                      ? "border-white/15 text-[#F9C94E]"
                      : "border-[#ECE1C8] text-[#6B5D51]"
                  }`}
                >
                  {item.step < 5 ? "Next step →" : "Inspection complete"}
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Clear hardware-software boundary note */}
        <div className="mt-8 bg-white/90 border border-[#ECE1C8] rounded-2xl p-4 sm:px-6 flex items-start gap-3 max-w-4xl mx-auto">
          <Info className="w-5 h-5 text-[#C87B06] shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm text-[#5C4F44] leading-relaxed">
            <strong className="text-[#231B15]">System Scope Note:</strong> Steps 1–3 are operated
            physically by the beekeeper using the electrical smoker, blower regulator, and camera
            display in the apiary. This web platform performs Step 4—running AI Queen Bee detection
            on hive images via the preserved YOLOv8 model—without remotely actuating the physical
            smoker hardware.
          </p>
        </div>
      </div>
    </section>
  );
}
