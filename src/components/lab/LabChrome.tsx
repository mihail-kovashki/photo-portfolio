"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { MotionConfig } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Lightbox } from "@/components/Lightbox";
import { GearModal } from "@/components/GearModal";
import { TripIndex } from "@/components/TripIndex";
import { Footer } from "@/components/Footer";
import { ALL_SERIES_ID, seriesPath, type Photo } from "@/data/photos";
import { captureMorphOrigin } from "@/lib/photoMorph";
import { useHistorySheet, useClearStaleSheetEntry } from "@/lib/dialog";
import { OpenPhotoContext } from "@/components/looks/LooksFrame";
import { VARIANTS } from "./variants";

// Shared frame for the look-page prototypes: the site's real header, trip index, gear
// modal, lightbox and footer, so each variant only draws the page itself. Places
// open as ordinary page loads (/prague-26).

const goTo = (seriesId: string) => {
  window.location.href = seriesPath(seriesId);
};

export function LabChrome({ variant, children }: { variant: string; children: React.ReactNode }) {
  const [isGearOpen, setIsGearOpen] = useState(false);
  const [isTripsOpen, setIsTripsOpen] = useState(false);
  const [lightbox, setLightbox] = useState<{ photo: Photo; list: Photo[] } | null>(null);
  useClearStaleSheetEntry();
  const tripsSheet = useHistorySheet(isTripsOpen, () => setIsTripsOpen(false));

  const openTrips = useCallback(() => {
    setIsTripsOpen(true);
    tripsSheet.open();
  }, [tripsSheet]);

  const openPhoto = useCallback((photo: Photo, list: Photo[]) => {
    captureMorphOrigin(photo.id);
    setLightbox({ photo, list });
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <OpenPhotoContext.Provider value={openPhoto}>
        <div className="relative min-h-screen bg-[#09090b] text-[#f4f4f5] flex flex-col justify-between">
          <div>
            <Navbar
              onOpenGear={() => setIsGearOpen(true)}
              activeSeries={ALL_SERIES_ID}
              onSelectSeries={(id) => (id === ALL_SERIES_ID ? window.scrollTo({ top: 0 }) : goTo(id))}
              onOpenTrips={openTrips}
            />
            <main>{children}</main>
          </div>

          <Lightbox
            photo={lightbox?.photo ?? null}
            photos={lightbox?.list ?? []}
            onClose={() => setLightbox(null)}
            onNavigate={(photo) => setLightbox((lb) => (lb ? { ...lb, photo } : lb))}
          />
          <GearModal isOpen={isGearOpen} onClose={() => setIsGearOpen(false)} />
          <TripIndex
            isOpen={isTripsOpen}
            onClose={tripsSheet.close}
            activeSeries={ALL_SERIES_ID}
            onSelectSeries={goTo}
          />
          <Footer />
          <LabSwitcher variant={variant} />
        </div>
      </OpenPhotoContext.Provider>
    </MotionConfig>
  );
}

/** Prototype-only: hop between variants without going back to the lab index. */
function LabSwitcher({ variant }: { variant: string }) {
  const i = VARIANTS.findIndex((v) => v.id === variant);
  const prev = VARIANTS[(i - 1 + VARIANTS.length) % VARIANTS.length];
  const next = VARIANTS[(i + 1) % VARIANTS.length];
  const btn = "p-1.5 rounded-full hover:bg-white/10 text-zinc-300";
  return (
    <div className="fixed bottom-3 right-3 z-30 glass-pill rounded-full flex items-center gap-1 pl-1 pr-3 py-1 text-[11px] font-mono text-zinc-300">
      <Link href={`/lab/${prev.id}`} className={btn} aria-label={`Previous: ${prev.name}`}>
        <ChevronLeft className="w-3.5 h-3.5" />
      </Link>
      <Link href={`/lab/${next.id}`} className={btn} aria-label={`Next: ${next.name}`}>
        <ChevronRight className="w-3.5 h-3.5" />
      </Link>
      <Link href="/lab" className="hover:text-white">
        Lab · {VARIANTS[i]?.letter} {VARIANTS[i]?.name}
      </Link>
    </div>
  );
}
