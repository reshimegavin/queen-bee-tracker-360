import { motion } from "framer-motion";
import {
  Crown,
  Activity,
  Eye,
  Shield,
  Hexagon,
  Layers,
  Droplets,
  ClipboardCheck,
  MessageSquareQuote,
} from "lucide-react";
import {
  APPLICATIONS,
  FIELD_FEEDBACK_NOTES,
  FIELD_TRIALS,
  type ApplicationItem,
} from "../data/projectData";

const APP_ICONS: Record<ApplicationItem["icon"], typeof Crown> = {
  crown: Crown,
  activity: Activity,
  eye: Eye,
  shield: Shield,
  hexagon: Hexagon,
  layers: Layers,
  droplets: Droplets,
};

export function ApplicationsAndTrials() {
  const maxTrialMinutes = 30;

  return (
    <>
      {/* 11. APPLICATIONS */}
      <section id="applications" className="py-20 bg-[#FDF6E4] border-t border-[#ECE1C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-10 items-start mb-12">
            <div className="lg:col-span-7">
              <span className="text-xs font-bold uppercase tracking-widest text-[#C87B06]">
                Practical Applications
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#231B15] mt-2">
                How Queen Bee Tracker 360 Supports Apiary Work
              </h2>
              <p className="text-[#5C4F44] mt-3 max-w-2xl leading-relaxed">
                Designed to assist beekeepers across routine hive checks, seasonal colony
                management, brood observation, and honey production.
              </p>
            </div>
            <div className="lg:col-span-5 grid grid-cols-2 gap-3">
              <img
                src="/images/gallery/gkvk-field-trial-1.jpg"
                alt="Testing camera observation inside a blue hive box"
                className="rounded-2xl h-36 w-full object-cover border border-[#ECE1C8] shadow-xs"
              />
              <img
                src="/images/gallery/queen-cell-comb.jpg"
                alt="Examining queen cells on honeycomb"
                className="rounded-2xl h-36 w-full object-cover border border-[#ECE1C8] shadow-xs"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {APPLICATIONS.map((app, idx) => {
              const Icon = APP_ICONS[app.icon];
              return (
                <motion.div
                  key={app.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{ duration: 0.4, delay: idx * 0.04 }}
                  className="bg-white rounded-2xl p-6 border border-[#ECE1C8] hover:border-[#F5A623] shadow-xs transition-all"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#FEF4D8] flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5 text-[#C87B06]" />
                  </div>
                  <h3 className="font-display font-bold text-lg text-[#231B15]">{app.title}</h3>
                  <p className="text-sm text-[#5C4F44] mt-2 leading-relaxed">{app.description}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 12. FIELD TRIALS */}
      <section id="field-trials" className="py-20 bg-white border-t border-[#ECE1C8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#C87B06]">
                Field Trials &amp; Validation
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#231B15] mt-2">
                Tested in Real Beekeeping Conditions
              </h2>
              <p className="text-[#5C4F44] mt-2 max-w-2xl">
                Verified field observations recorded across 5 hive boxes (TN1–TN5), comparing the
                conventional method against Queen Bee Tracker 360.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FEF4D8] border border-[#ECE1C8] text-xs font-semibold text-[#231B15] self-start">
              <ClipboardCheck className="w-4 h-4 text-[#C87B06]" />
              5 Recorded Hive Trials (Box 1–5)
            </div>
          </div>

          {/* Summary Benchmark Cards + Charts (from Report Pages 15 & 19) */}
          <div className="grid lg:grid-cols-12 gap-6 mb-10">
            {/* Bar Chart 1: Box-by-Box Total Inspection Time */}
            <div className="lg:col-span-7 bg-[#FFFDF7] rounded-3xl border border-[#ECE1C8] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                <div>
                  <h3 className="font-display font-bold text-lg text-[#231B15]">
                    Total Inspection Time per Hive Box (Minutes)
                  </h3>
                  <p className="text-xs text-[#6B5D51]">
                    Recorded across Trials TN1–TN5 (Report Page 12)
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs font-semibold">
                  <span className="flex items-center gap-1.5 text-[#6B5D51]">
                    <span className="w-3 h-3 rounded-xs bg-[#8C7E72] inline-block" />
                    Traditional
                  </span>
                  <span className="flex items-center gap-1.5 text-[#231B15]">
                    <span className="w-3 h-3 rounded-xs bg-[#F5A623] inline-block" />
                    Tracker 360
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                {FIELD_TRIALS.map((t) => {
                  const tradWidth = (t.traditional.totalTimeMin / maxTrialMinutes) * 100;
                  const newWidth = (t.tracker360.totalTimeMin / maxTrialMinutes) * 100;
                  return (
                    <div key={t.trialId} className="space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold text-[#231B15]">
                        <span>
                          {t.boxLabel} ({t.trialId})
                        </span>
                        <span className="font-mono text-[#6B5D51]">
                          {t.traditional.totalTimeMin}m →{" "}
                          <strong className="text-[#C87B06]">{t.tracker360.totalTimeMin}m</strong>
                        </span>
                      </div>
                      <div className="space-y-1">
                        <div className="h-3.5 bg-[#FDF6E4] rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            whileInView={{ width: `${tradWidth}%` }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.6 }}
                            className="h-full bg-[#8C7E72] rounded-full"
                          />
                        </div>
                        <div className="h-3.5 bg-[#FDF6E4] rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            whileInView={{ width: `${newWidth}%` }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.6, delay: 0.1 }}
                            className="h-full bg-[#F5A623] rounded-full"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Report Page 15 Comparison Charts & Field Feedback */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              <div className="bg-[#FDF6E4] rounded-3xl border border-[#ECE1C8] p-6 space-y-5">
                <h3 className="font-display font-bold text-lg text-[#231B15]">
                  Reported Efficiency Benchmarks
                </h3>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-[#231B15] mb-1.5">
                    <span>Time Taken to Check One Bee Box</span>
                    <span className="font-mono text-[#C87B06]">15 min → 5 min</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-center">
                    <div className="bg-white rounded-xl p-3 border border-[#ECE1C8]">
                      <div className="text-[11px] text-[#6B5D51] uppercase font-semibold">
                        Old Method
                      </div>
                      <div className="font-display font-extrabold text-xl text-[#5C4F44] mt-0.5">
                        15 min
                      </div>
                    </div>
                    <div className="bg-[#231B15] rounded-xl p-3 text-white">
                      <div className="text-[11px] text-[#F9C94E] uppercase font-semibold">
                        Tracker 360
                      </div>
                      <div className="font-display font-extrabold text-xl mt-0.5">5 min</div>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-[#231B15] mb-1.5">
                    <span>Boxes Checked Per Day by One Labour</span>
                    <span className="font-mono text-[#C87B06]">~20 → ~100 boxes</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-center">
                    <div className="bg-white rounded-xl p-3 border border-[#ECE1C8]">
                      <div className="text-[11px] text-[#6B5D51] uppercase font-semibold">
                        Old Method
                      </div>
                      <div className="font-display font-extrabold text-xl text-[#5C4F44] mt-0.5">
                        ~20 boxes
                      </div>
                    </div>
                    <div className="bg-[#F5A623] rounded-xl p-3 text-[#231B15]">
                      <div className="text-[11px] uppercase font-bold">Tracker 360</div>
                      <div className="font-display font-extrabold text-xl mt-0.5">~100 boxes</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-[#FFFDF7] rounded-3xl border border-[#ECE1C8] p-6 flex-1">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#C87B06] mb-3">
                  <MessageSquareQuote className="w-4 h-4" />
                  Beekeeper Field Trial Feedback
                </div>
                <ul className="space-y-2.5 text-sm text-[#5C4F44]">
                  {FIELD_FEEDBACK_NOTES.map((note) => (
                    <li key={note} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#F5A623] mt-2 shrink-0" />
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Detailed 5-Box Trial Table (Page 12 exact numbers) */}
          <div className="bg-[#FFFDF7] rounded-3xl border border-[#ECE1C8] overflow-hidden">
            <div className="px-6 py-4 bg-[#FEF4D8] border-b border-[#ECE1C8] flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display font-bold text-base text-[#231B15]">
                Field Trial Log: Inspection Duration, Smoke &amp; Bee Behavior
              </h3>
              <span className="text-xs text-[#6B5D51]">Source: Project Field Trial Report (Page 12)</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#FDF6E4] text-[#231B15] font-display text-[11px] uppercase tracking-wider border-b border-[#ECE1C8]">
                  <tr>
                    <th className="px-4 py-3">Trial / Box</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Queen Detection</th>
                    <th className="px-4 py-3">Queen Cell</th>
                    <th className="px-4 py-3">Larva Check</th>
                    <th className="px-4 py-3">Total Time</th>
                    <th className="px-4 py-3">Smoking Period</th>
                    <th className="px-4 py-3">Smoke Level</th>
                    <th className="px-4 py-3">Bee Behavior</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE1C8]">
                  {FIELD_TRIALS.map((trial) => (
                    <>
                      <tr key={`${trial.trialId}-trad`} className="bg-white/60 text-[#5C4F44]">
                        <td
                          rowSpan={2}
                          className="px-4 py-3 font-display font-bold text-[#231B15] border-r border-[#ECE1C8] align-middle"
                        >
                          {trial.boxLabel}
                          <span className="block font-mono text-[11px] text-[#6B5D51]">
                            {trial.trialId}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 font-medium">Traditional</td>
                        <td className="px-4 py-2.5 font-mono">{trial.traditional.queenDetectionMin} min</td>
                        <td className="px-4 py-2.5 font-mono">{trial.traditional.queenCellMin} min</td>
                        <td className="px-4 py-2.5">{trial.traditional.larvaInspection}</td>
                        <td className="px-4 py-2.5 font-mono font-semibold">
                          {trial.traditional.totalTimeMin} min
                        </td>
                        <td className="px-4 py-2.5 font-mono">{trial.traditional.smokingMin} min</td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              trial.traditional.smokeAmount === "Excess"
                                ? "bg-red-100 text-red-700"
                                : "bg-stone-100 text-stone-700"
                            }`}
                          >
                            {trial.traditional.smokeAmount}
                          </span>
                        </td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              trial.traditional.beeBehavior === "Aggressive"
                                ? "bg-red-100 text-red-700"
                                : "bg-stone-100 text-stone-700"
                            }`}
                          >
                            {trial.traditional.beeBehavior}
                          </span>
                        </td>
                      </tr>
                      <tr
                        key={`${trial.trialId}-new`}
                        className="bg-[#FEF4D8]/35 text-[#231B15] font-medium"
                      >
                        <td className="px-4 py-2.5 font-bold text-[#C87B06]">Tracker 360</td>
                        <td className="px-4 py-2.5 font-mono">{trial.tracker360.queenDetectionMin} min</td>
                        <td className="px-4 py-2.5 font-mono">{trial.tracker360.queenCellMin} min</td>
                        <td className="px-4 py-2.5">{trial.tracker360.larvaInspection}</td>
                        <td className="px-4 py-2.5 font-mono font-bold text-[#C87B06]">
                          {trial.tracker360.totalTimeMin} min
                        </td>
                        <td className="px-4 py-2.5 font-mono">{trial.tracker360.smokingMin} min</td>
                        <td className="px-4 py-2.5">
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                            {trial.tracker360.smokeAmount}
                          </span>
                        </td>
                        <td className="px-4 py-2.5">
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                            {trial.tracker360.beeBehavior}
                          </span>
                        </td>
                      </tr>
                    </>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
