import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Images, X, ChevronLeft, ChevronRight, ZoomIn } from "lucide-react";
import { GALLERY_PHOTOS, type GalleryPhoto } from "../data/projectData";

const CATEGORIES: Array<"All" | GalleryPhoto["category"]> = [
  "All",
  "Hardware",
  "Field Trials",
  "Expert Guidance",
  "AI Detection",
];

export function GallerySection() {
  const [selectedCategory, setSelectedCategory] = useState<"All" | GalleryPhoto["category"]>("All");
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const filteredPhotos =
    selectedCategory === "All"
      ? GALLERY_PHOTOS
      : GALLERY_PHOTOS.filter((p) => p.category === selectedCategory);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIdx(null);
      if (e.key === "ArrowRight") {
        setLightboxIdx((prev) =>
          prev === null ? null : (prev + 1) % filteredPhotos.length
        );
      }
      if (e.key === "ArrowLeft") {
        setLightboxIdx((prev) =>
          prev === null
            ? null
            : (prev - 1 + filteredPhotos.length) % filteredPhotos.length
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIdx, filteredPhotos.length]);

  const activePhoto = lightboxIdx !== null ? filteredPhotos[lightboxIdx] : null;

  return (
    <section id="gallery" className="py-20 bg-white border-t border-[#ECE1C8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#C87B06]">
              Project Photo Gallery
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#231B15] mt-2">
              Real Hardware Builds, Field Trials &amp; Demonstrations
            </h2>
            <p className="text-[#5C4F44] mt-2 max-w-2xl">
              Authentic photographs documenting the fabrication, field testing at UAS GKVK
              Bangalore, beekeeping mentorship, and YOLOv8 detection output.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  setLightboxIdx(null);
                }}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? "bg-[#231B15] text-white"
                    : "bg-[#FDF6E4] text-[#5C4F44] hover:bg-[#FEF4D8] border border-[#ECE1C8]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Responsive Image Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filteredPhotos.map((photo, idx) => (
            <motion.button
              key={photo.id}
              type="button"
              onClick={() => setLightboxIdx(idx)}
              initial={{ opacity: 0, scale: 0.97 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.35 }}
              className="group text-left bg-[#FFFDF7] rounded-2xl overflow-hidden border border-[#ECE1C8] hover:border-[#F5A623] shadow-xs hover:shadow-md transition-all flex flex-col cursor-pointer"
            >
              <div className="relative h-52 w-full overflow-hidden bg-[#FDF6E4]">
                <img
                  src={photo.src}
                  alt={photo.title}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-[#231B15]/0 group-hover:bg-[#231B15]/30 transition-colors flex items-center justify-center">
                  <span className="opacity-0 group-hover:opacity-100 transition-opacity w-10 h-10 rounded-full bg-white/95 text-[#231B15] flex items-center justify-center shadow-md">
                    <ZoomIn className="w-5 h-5" />
                  </span>
                </div>
                <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-white/95 text-[10px] font-bold uppercase tracking-wider text-[#231B15] border border-[#ECE1C8]">
                  {photo.category}
                </span>
              </div>
              <div className="p-4 flex-1">
                <h3 className="font-display font-bold text-sm text-[#231B15] leading-snug">
                  {photo.title}
                </h3>
                <p className="text-xs text-[#6B5D51] mt-1 line-clamp-2">{photo.caption}</p>
              </div>
            </motion.button>
          ))}
        </div>

        <div className="mt-6 flex items-center justify-center gap-2 text-xs text-[#6B5D51]">
          <Images className="w-4 h-4 text-[#C87B06]" />
          Click any photograph to open the full-screen lightbox viewer.
        </div>
      </div>

      {/* Lightbox Modal */}
      {activePhoto && lightboxIdx !== null && (
        <div
          className="fixed inset-0 z-50 bg-[#231B15]/92 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-white rounded-3xl overflow-hidden shadow-2xl border border-[#ECE1C8]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#FDF6E4] border-b border-[#ECE1C8]">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#C87B06]">
                  {activePhoto.category} • {lightboxIdx + 1} / {filteredPhotos.length}
                </span>
                <h3 className="font-display font-bold text-base text-[#231B15]">
                  {activePhoto.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLightboxIdx(null)}
                className="p-2 rounded-full hover:bg-[#FEF4D8] text-[#231B15] cursor-pointer"
                aria-label="Close lightbox"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative bg-[#1E1814] flex items-center justify-center max-h-[70vh]">
              <img
                src={activePhoto.src}
                alt={activePhoto.title}
                className="max-h-[70vh] w-auto object-contain"
              />
              {filteredPhotos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIdx(
                        (lightboxIdx - 1 + filteredPhotos.length) % filteredPhotos.length
                      )
                    }
                    className="absolute left-3 p-2.5 rounded-full bg-white/90 hover:bg-white text-[#231B15] shadow-md cursor-pointer"
                    aria-label="Previous photo"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxIdx((lightboxIdx + 1) % filteredPhotos.length)}
                    className="absolute right-3 p-2.5 rounded-full bg-white/90 hover:bg-white text-[#231B15] shadow-md cursor-pointer"
                    aria-label="Next photo"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            <div className="px-6 py-4 bg-white text-sm text-[#5C4F44]">
              {activePhoto.caption}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
