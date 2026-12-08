import { Award, MapPin, BookOpen } from "lucide-react";
import type { ActivePage } from "./Navbar";

interface FooterProps {
  onNavigate: (page: ActivePage, sectionId?: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer id="contact" className="bg-[#231B15] text-stone-200 border-t border-[#3B2E24]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid md:grid-cols-12 gap-8 pb-8 border-b border-white/10">
          {/* Official Brand */}
          <div className="md:col-span-5 space-y-3.5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#F5A623] hex-badge overflow-hidden border border-[#F5A623]">
                <img
                  src="/images/honeycomb-bee-art.jpg"
                  alt="Honeybee emblem"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <h3 className="font-display font-extrabold text-base sm:text-lg text-white leading-snug">
                  Smart Electric Smoker with Hive Monitoring System
                </h3>
                <p className="text-xs text-[#F9C94E] font-medium">
                  &ldquo;An innovation in smart and efficient beekeeping.&rdquo;
                </p>
              </div>
            </div>

            <p className="text-sm text-stone-300 leading-relaxed max-w-md">
              Developed under the Queen Bee Tracker 360 project—combining controlled electric smoke,
              camera-assisted hive observation, and a preserved YOLOv8 Queen Bee detection model.
            </p>
          </div>

          {/* Minimal Navigation */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="font-display font-bold text-sm uppercase tracking-wider text-[#F9C94E]">
              Explore
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate("detection")}
                  className="text-stone-300 hover:text-[#F5A623] transition-colors cursor-pointer"
                >
                  AI Queen Bee Detection
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate("project", "about")}
                  className="text-stone-300 hover:text-[#F5A623] transition-colors cursor-pointer"
                >
                  Project Overview
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate("project", "hardware")}
                  className="text-stone-300 hover:text-[#F5A623] transition-colors cursor-pointer"
                >
                  Hardware Components
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate("project", "field-trials")}
                  className="text-stone-300 hover:text-[#F5A623] transition-colors cursor-pointer"
                >
                  Field Trials
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate("project", "gallery")}
                  className="text-stone-300 hover:text-[#F5A623] transition-colors cursor-pointer"
                >
                  Project Gallery
                </button>
              </li>
            </ul>
          </div>

          {/* Project Information */}
          <div className="md:col-span-4 space-y-3">
            <h4 className="font-display font-bold text-sm uppercase tracking-wider text-[#F9C94E]">
              Project Information
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-sm text-stone-300">
              <li className="flex items-start gap-2.5">
                <Award className="w-4 h-4 text-[#F5A623] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white">Student Innovator:</strong> Gavin Reshime
                  (Indraprastha Vidyalaya, Uppinangady) • Guide Teacher: Mrs. Renuka K.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <BookOpen className="w-4 h-4 text-[#F5A623] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white">Technical &amp; Apiculture Mentors:</strong> Dr.
                  Manujesh B.J. (VCET Puttur), Dr. K.T. Vijayakumar (UAS GKVK Bangalore), Mr.
                  Venkatesh, Mr. Manmohan Armbya &amp; Horticulture Dept. Puttur.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#F5A623] shrink-0 mt-0.5" />
                <span>Uppinangady &amp; Puttur, D.K., Karnataka • Field-tested at GKVK Bangalore</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-400">
          <span>
            Smart Electric Smoker with Hive Monitoring System • Queen Bee Tracker 360
          </span>
          <span>Powered by React, FastAPI &amp; Ultralytics YOLOv8 (best.pt)</span>
        </div>
      </div>
    </footer>
  );
}
