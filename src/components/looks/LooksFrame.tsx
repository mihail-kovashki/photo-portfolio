"use client";

import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { MotionConfig } from "framer-motion";
import { Navbar } from "@/components/Navbar";
import { Lightbox } from "@/components/Lightbox";
import { GearModal } from "@/components/GearModal";
import { TripIndex } from "@/components/TripIndex";
import { Footer } from "@/components/Footer";
import { photos, seriesPath, ALL_SERIES_ID, type Photo } from "@/data/photos";
import { looks } from "@/data/catalogue";
import { captureMorphOrigin } from "@/lib/photoMorph";
import { useHistorySheet, useClearStaleSheetEntry } from "@/lib/dialog";

// The frame around the looks pages: header, trip index, gear modal, footer and a lightbox
// that any photo on the page can open among the photos it's shown with. The open photo
// lives in the URL (?photo=id) as on the other pages, so Back closes it.

type OpenPhoto = (photo: Photo, list: Photo[]) => void;

export const OpenPhotoContext = createContext<OpenPhoto>(() => {});
export const useOpenPhoto = () => useContext(OpenPhotoContext);

const URL_CHANGE_EVENT = "look-url-change";

function subscribeToUrl(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  window.addEventListener(URL_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(URL_CHANGE_EVENT, onChange);
  };
}

const getServerPhotoParam = () => null;

function setPhotoParam(photoId: string | null, mode: "push" | "replace", state: object) {
  const url = new URL(window.location.href);
  if (photoId) url.searchParams.set("photo", photoId);
  else url.searchParams.delete("photo");
  if (mode === "push") window.history.pushState(state, "", url.toString());
  else window.history.replaceState(state, "", url.toString());
  window.dispatchEvent(new Event(URL_CHANGE_EVENT));
}

const NONE: Photo[] = [];

/** `browse` is what a shared or reloaded ?photo= link browses, before anything was clicked. */
export function LooksFrame({ browse = NONE, children }: { browse?: Photo[]; children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [isGearOpen, setIsGearOpen] = useState(false);
  const [isTripsOpen, setIsTripsOpen] = useState(false);
  const [opened, setOpened] = useState<Photo[]>(NONE);
  useClearStaleSheetEntry();
  const tripsSheet = useHistorySheet(isTripsOpen, () => setIsTripsOpen(false));
  const openTrips = useCallback(() => {
    setIsTripsOpen(true);
    tripsSheet.open();
  }, [tripsSheet]);

  // While a link moves to another page, that page first renders under the old URL: the
  // photo there belongs to the page being left
  const getPhotoParam = () => (window.location.pathname === pathname ? new URLSearchParams(window.location.search).get("photo") : null);
  const photoId = useSyncExternalStore(subscribeToUrl, getPhotoParam, getServerPhotoParam);
  const photo = useMemo(() => (photoId ? (photos.find((p) => p.id === photoId) ?? null) : null), [photoId]);
  const list = useMemo(() => {
    if (!photo) return NONE;
    // Reloaded or shared: the page's own photos, else those of the look the photo was made with
    return [opened, browse, ...looks.map((l) => l.photos)].find((l) => l.includes(photo)) ?? [photo];
  }, [photo, opened, browse]);

  const openPhoto = useCallback<OpenPhoto>((p, among) => {
    captureMorphOrigin(p.id);
    setOpened(among);
    setPhotoParam(p.id, "push", { lightbox: true, openedFromGrid: true });
  }, []);
  const navigatePhoto = useCallback((p: Photo) => {
    setPhotoParam(p.id, "replace", { lightbox: true, openedFromGrid: window.history.state?.openedFromGrid ?? false });
  }, []);
  const closePhoto = useCallback(() => {
    if (window.history.state?.openedFromGrid) window.history.back();
    else setPhotoParam(null, "replace", {});
  }, []);

  const goTo = useCallback((seriesId: string) => router.push(seriesPath(seriesId)), [router]);

  return (
    <MotionConfig reducedMotion="user">
      <OpenPhotoContext.Provider value={openPhoto}>
        <div className="relative min-h-screen bg-[#09090b] text-[#f4f4f5] flex flex-col justify-between">
          <div>
            {/* "all" lights nothing in the header: a look is neither home nor a trip */}
            <Navbar onOpenGear={() => setIsGearOpen(true)} activeSeries={ALL_SERIES_ID} onSelectSeries={goTo} onOpenTrips={openTrips} />
            <main>{children}</main>
          </div>
          <Lightbox photo={photo} photos={list} onClose={closePhoto} onNavigate={navigatePhoto} />
          <GearModal isOpen={isGearOpen} onClose={() => setIsGearOpen(false)} />
          <TripIndex isOpen={isTripsOpen} onClose={tripsSheet.close} activeSeries="" onSelectSeries={goTo} />
          <Footer />
        </div>
      </OpenPhotoContext.Provider>
    </MotionConfig>
  );
}
