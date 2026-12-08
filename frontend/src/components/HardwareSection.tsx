import { motion } from "framer-motion";
import { Cpu, IndianRupee } from "lucide-react";
import { HARDWARE_COMPONENTS, PROTOTYPE_BOM } from "../data/projectData";

export function HardwareSection() {
  return (
    <section id="hardware" className="py-20 bg-white border-t border-[#ECE1C8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-widest text-[#C87B06]">
              Hardware Architecture
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#231B15] mt-2">
              Core Hardware Components
            </h2>
            <p className="text-[#5C4F44] mt-2">
              Real physical components built and field-tested as part of the Queen Bee Tracker 360
              prototype, photographed directly from the project build.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FEF4D8] border border-[#ECE1C8] text-xs font-semibold text-[#231B15] self-start">
            <Cpu className="w-4 h-4 text-[#C87B06]" />
            6 Physical Subsystems + Custom Carry Bag
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {HARDWARE_COMPONENTS.map((comp, idx) => (
            <motion.article
              key={comp.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.4, delay: idx * 0.05 }}
              className="group bg-[#FFFDF7] rounded-3xl overflow-hidden border border-[#ECE1C8] hover:border-[#F5A623] shadow-xs hover:shadow-lg transition-all flex flex-col"
            >
              <div className="relative h-56 overflow-hidden bg-[#FDF6E4]">
                <img
                  src={comp.image}
                  alt={comp.name}
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                />
                <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-white/95 backdrop-blur-xs text-[#231B15] text-[11px] font-bold uppercase tracking-wide border border-[#ECE1C8]">
                  {comp.role}
                </span>
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <h3 className="font-display font-bold text-xl text-[#231B15]">{comp.name}</h3>
                <p className="text-sm text-[#5C4F44] mt-2 leading-relaxed">{comp.description}</p>
              </div>
            </motion.article>
          ))}
        </div>

        {/* Prototype Cost Table from Report Page 7 */}
        <div className="mt-14 bg-[#FDF6E4] rounded-3xl border border-[#ECE1C8] p-6 sm:p-8">
          <div className="grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#C87B06]">
                <IndianRupee className="w-4 h-4" />
                Prototype Bill of Materials
              </div>
              <h3 className="font-display text-2xl font-extrabold text-[#231B15]">
                Cost-Effective Hardware Build
              </h3>
              <p className="text-sm text-[#5C4F44] leading-relaxed">
                As documented in the project report, the physical prototype components were sourced
                and fabricated locally for a total recorded hardware cost of{" "}
                <strong className="text-[#231B15]">₹2,485.00 INR</strong>, alongside a custom-stitched
                carry bag for the lighter, knife, battery socket, charger, and camera.
              </p>
            </div>

            <div className="lg:col-span-7 overflow-x-auto bg-white rounded-2xl border border-[#ECE1C8]">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#FEF4D8] text-[#231B15] font-display text-xs uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Sl. No.</th>
                    <th className="px-4 py-3">Component</th>
                    <th className="px-4 py-3 text-right">Cost (INR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECE1C8]">
                  {PROTOTYPE_BOM.map((row) => (
                    <tr key={row.slNo} className="hover:bg-[#FFFDF7]">
                      <td className="px-4 py-2.5 font-mono text-xs text-[#6B5D51]">{row.slNo}</td>
                      <td className="px-4 py-2.5 font-medium text-[#231B15]">{row.item}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-[#231B15]">
                        ₹{row.costInr}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-[#FEF4D8]/60 font-bold text-[#231B15]">
                    <td className="px-4 py-3" />
                    <td className="px-4 py-3">Total Prototype Hardware Cost</td>
                    <td className="px-4 py-3 text-right font-mono text-[#C87B06]">₹2,485.00</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
