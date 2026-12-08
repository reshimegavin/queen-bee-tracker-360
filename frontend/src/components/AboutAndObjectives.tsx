import { motion } from "framer-motion";
import { Flame, Camera, Shield, Clock, Backpack, CheckCircle2, Leaf } from "lucide-react";
import { OBJECTIVES, type ObjectiveItem } from "../data/projectData";

const ICON_MAP: Record<ObjectiveItem["icon"], typeof Flame> = {
  flame: Flame,
  camera: Camera,
  shield: Shield,
  clock: Clock,
  backpack: Backpack,
};

export function AboutAndObjectives() {
  return (
    <>
      {/* 2. ABOUT THE PROJECT */}
      <section id="about" className="py-20 bg-white border-t border-[#ECE1C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            {/* Visual collage using authentic project photos */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-6 grid grid-cols-12 gap-4 items-center"
            >
              <div className="col-span-7 space-y-4">
                <div className="rounded-3xl overflow-hidden border border-[#ECE1C8] shadow-md bg-[#FDF6E4]">
                  <img
                    src="/images/hardware/complete-setup.jpg"
                    alt="Complete Queen Bee Tracker 360 prototype setup"
                    className="w-full h-64 sm:h-72 object-cover"
                  />
                </div>
                <div className="bg-[#FEF4D8] border border-[#F5A623]/30 rounded-2xl p-4 flex items-start gap-3">
                  <Leaf className="w-5 h-5 text-[#C87B06] shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-display font-bold text-sm text-[#231B15]">
                      Mild Eco-Friendly Smoke Blend
                    </h4>
                    <p className="text-xs text-[#5C4F44] mt-1 leading-relaxed">
                      Uses dried cow dung cakes, wood powder, and coconut coir to burn slowly and
                      produce clean, gentle smoke.
                    </p>
                  </div>
                </div>
              </div>

              <div className="col-span-5 space-y-4">
                <div className="rounded-3xl overflow-hidden border border-[#ECE1C8] shadow-md bg-[#FDF6E4]">
                  <img
                    src="/images/gallery/live-camera-hive.jpg"
                    alt="Camera display observing live hive activity outdoors"
                    className="w-full h-80 sm:h-96 object-cover"
                  />
                </div>
              </div>
            </motion.div>

            {/* Narrative */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.5 }}
              className="lg:col-span-6 space-y-6"
            >
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-[#C87B06]">
                  About the Project
                </span>
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#231B15] mt-2 leading-tight">
                  Smart Electric Smoker with Hive Monitoring System
                </h2>
              </div>

              <p className="text-[#5C4F44] leading-relaxed text-base sm:text-lg">
                The{" "}
                <strong className="text-[#231B15]">
                  Smart Electric Smoker with Hive Monitoring System
                </strong>{" "}
                (Queen Bee Tracker 360) is a smart beekeeping system designed to improve hive
                inspection. Traditional beekeeping involves manually operating hand-pump smokers
                without regulators and visually opening frames to search for the queen bee—which is
                strainful, time-consuming, and can agitate the colony or cause bees to abscond.
              </p>

              <p className="text-[#5C4F44] leading-relaxed">
                Developed by <strong className="text-[#231B15]">Gavin Reshime</strong> (Indraprastha
                Vidyalaya, Uppinangady) with mentorship from beekeeping experts and engineering
                faculty, the system integrates physical smoke control with visual and AI-assisted
                queen identification:
              </p>

              <ul className="grid sm:grid-cols-2 gap-3 pt-1">
                {[
                  "An electrical smoker",
                  "A controlled smoke system",
                  "A camera with display",
                  "A portable battery-powered setup",
                  "An AI Queen Bee detection system",
                ].map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2.5 bg-[#FDF6E4] border border-[#ECE1C8] rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#231B15]"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#C87B06] shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <p className="text-sm text-[#6B5D51] border-l-4 border-[#F5A623] pl-4 py-1 italic">
                Intended to help beekeepers observe hive activity, locate the queen bee, inspect
                female eggs and brood, and manage colonies more safely and efficiently.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 3. PROJECT OBJECTIVES */}
      <section id="objectives" className="py-20 bg-[#FDF6E4] honeycomb-bg border-t border-[#ECE1C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-[#C87B06]">
              Project Objectives
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#231B15] mt-2">
              Designed Around Practical Beekeeper Needs
            </h2>
            <p className="text-[#5C4F44] mt-3">
              Five core engineering and apiculture goals guiding the Queen Bee Tracker 360 system.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {OBJECTIVES.map((obj, idx) => {
              const Icon = ICON_MAP[obj.icon];
              return (
                <motion.div
                  key={obj.id}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{ duration: 0.4, delay: idx * 0.06 }}
                  className="bg-white rounded-2xl p-6 border border-[#ECE1C8] shadow-xs hover:shadow-md hover:border-[#F5A623]/60 transition-all flex flex-col"
                >
                  <div className="w-12 h-12 rounded-2xl bg-[#FEF4D8] border border-[#F5A623]/30 flex items-center justify-center mb-4">
                    <Icon className="w-6 h-6 text-[#C87B06]" />
                  </div>
                  <span className="text-[11px] font-mono font-semibold text-[#C87B06] mb-1">
                    0{idx + 1}
                  </span>
                  <h3 className="font-display font-bold text-base text-[#231B15] mb-2">
                    {obj.title}
                  </h3>
                  <p className="text-sm text-[#5C4F44] leading-relaxed">{obj.description}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
