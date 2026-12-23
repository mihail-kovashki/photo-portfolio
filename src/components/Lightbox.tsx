"use client";

import { useState, useEffect, useLayoutEffect, useRef, useCallback } from "react";
import Image from "next/image";
import { motion, AnimatePresence, type Variants } from "framer-motion";
import {
  X,
  ChevronLeft,
  ChevronRight,
  Info,
  Camera,
  Aperture,
  Clock,
  Zap,
  RotateCcw,
  ChevronDown,
  SlidersHorizontal,
  ArrowRight
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Photo } from "@/data/photos";
import { lookOf, recipeSettings, recipePath } from "@/data/looks";
import { findFilm, findLook, lookPath } from "@/data/catalogue";
import { ChangeSliders } from "@/components/looks/PresetSliders";
import { formatSeasonYear, shortLensName, exposureSummary } from "@/lib/utils";
import { useBodyScrollLock, useDialogFocus } from "@/lib/dialog";
import { morphIntoLightbox, morphIntoGrid } from "@/lib/photoMorph";

interface LightboxProps {
  photo: Photo | null;
  photos: Photo[];
  onClose: () => void;
  onNavigate: (photo: Photo) => void;
}

// Directional slide variants: starts completely off-screen with opacity 0 to eliminate flicker
const slideVariants: Variants = {
  enter: (dir: number) => ({
    x: dir > 0 ? "100%" : dir < 0 ? "-100%" : 0,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
    transition: {
      x: { type: "spring", stiffness: 350, damping: 35 },
      opacity: { duration: 0.25 },
    },
  },
  exit: (dir: number) => ({
    x: dir > 0 ? "-100%" : dir < 0 ? "100%" : 0,
    opacity: 0,
    transition: {
      x: { type: "spring", stiffness: 350, damping: 35 },
      opacity: { duration: 0.2 },
    },
  }),
};

export function Lightbox({ photo, photos, onClose, onNavigate }: LightboxProps) {
  const [showInfo, setShowInfo] = useState(true);
  // The look (recipe or edit) is the expert path: closed by default, and once opened it
  // stays open from photo to photo, since whoever opened it wants it
  const [showLook, setShowLook] = useState(false);
  const [showDesktopHint, setShowDesktopHint] = useState(false);

  const isOpen = photo !== null;
  const photoId = photo?.id;
  const dialogRef = useRef<HTMLDivElement>(null);

  // Lock background body scroll & remove scrollbar when Lightbox is open, preserving exact scroll position
  useBodyScrollLock(isOpen);
  useDialogFocus(dialogRef, isOpen);

  // Thumbnail <-> lightbox morph. Opening runs before paint so the real image never
  // flashes; closing runs after the scroll lock is released so the grid is back in place.
  const shownPhotoRef = useRef<Photo | null>(null);
  useLayoutEffect(() => {
    if (photo && !shownPhotoRef.current) morphIntoLightbox(photo.id, photo.aspectRatio);
  }, [photo]);
  useEffect(() => {
    const previous = shownPhotoRef.current;
    if (!photo && previous) morphIntoGrid(previous.id, previous.aspectRatio);
    shownPhotoRef.current = photo;
  }, [photo]);

  // First-time ephemeral zoom hint for desktop: only triggers when a photo is actually open
  useEffect(() => {
    if (!photoId) return;
    try {
      const hasSeen = sessionStorage.getItem("lightbox_zoom_hint_seen");
      if (!hasSeen) {
        setShowDesktopHint(true);
        const timer = setTimeout(() => {
          setShowDesktopHint(false);
          sessionStorage.setItem("lightbox_zoom_hint_seen", "true");
        }, 20000);
        return () => clearTimeout(timer);
      }
    } catch {}
  }, [photoId]);

  // Pinch-to-zoom & pan state
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isPinching, setIsPinching] = useState(false);
  const [isPanning, setIsPanning] = useState(false);

  // Synchronous refs to prevent stale closures during rapid touch events.
  // Always updated together with state through applyZoom.
  const scaleRef = useRef(1);
  const positionRef = useRef({ x: 0, y: 0 });

  const applyZoom = useCallback((nextScale: number, nextPosition = positionRef.current) => {
    scaleRef.current = nextScale;
    positionRef.current = nextPosition;
    setScale(nextScale);
    setPosition(nextPosition);
  }, []);

  const resetZoom = useCallback(() => applyZoom(1, { x: 0, y: 0 }), [applyZoom]);

  // Zoom state can also be reset during render (below), which must not touch refs
  useLayoutEffect(() => {
    scaleRef.current = scale;
    positionRef.current = position;
  }, [scale, position]);

  const isZoomed = scale > 1.05;

  // Touch & pan tracking refs
  const pinchStartRef = useRef<{
    dist: number;
    startScale: number;
    midX: number;
    midY: number;
    startPosX: number;
    startPosY: number;
  } | null>(null);

  const panStartRef = useRef<{
    startX: number;
    startY: number;
    startPosX: number;
    startPosY: number;
  } | null>(null);

  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const lastTapRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const lastDoubleTapTimeRef = useRef<number>(0);
  const mousePanStartRef = useRef<{
    startX: number;
    startY: number;
    startPosX: number;
    startPosY: number;
    hasMoved: boolean;
  } | null>(null);

  // Reset zoom on photo change (adjusting state during render, not in an effect)
  const [zoomPhotoId, setZoomPhotoId] = useState(photoId);
  if (zoomPhotoId !== photoId) {
    setZoomPhotoId(photoId);
    setScale(1);
    setPosition({ x: 0, y: 0 });
    setIsPinching(false);
    setIsPanning(false);
  }

  const [direction, setDirection] = useState(0);

  const currentIndex = photos.findIndex((p) => p.id === photo?.id);
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < photos.length - 1;

  const handlePrev = useCallback(() => {
    if (hasPrev) {
      setDirection(-1);
      onNavigate(photos[currentIndex - 1]);
    }
  }, [hasPrev, currentIndex, photos, onNavigate]);

  const handleNext = useCallback(() => {
    if (hasNext) {
      setDirection(1);
      onNavigate(photos[currentIndex + 1]);
    }
  }, [hasNext, currentIndex, photos, onNavigate]);

  // Proactively prefetch adjacent photos into browser cache for instantaneous swipe transitions
  useEffect(() => {
    if (!photo || typeof window === "undefined" || currentIndex < 0) return;

    const indicesToPreload = [currentIndex + 1, currentIndex + 2, currentIndex - 1];
    indicesToPreload.forEach((idx) => {
      if (idx >= 0 && idx < photos.length) {
        const targetPhoto = photos[idx];
        if (targetPhoto?.displayUrl) {
          const img = new window.Image();
          img.src = targetPhoto.displayUrl;
        }
      }
    });
  }, [currentIndex, photo, photos]);

  // Double tap / double click to toggle zoom
  const handleDoubleTap = useCallback((clientX: number, clientY: number) => {
    const currentScale = scaleRef.current;
    if (currentScale > 1.05) {
      // When already in zoom mode (via pinch or prior double tap), double-tap resets back to 1.0x (full view)
      resetZoom();
    } else {
      // When at normal view, double-tap zooms in (2.5x) smoothly focused on the tapped point
      const targetScale = 2.5;
      const centerX = window.innerWidth / 2;
      const centerY = window.innerHeight / 2;
      const maxPanX = (window.innerWidth * (targetScale - 1)) / 2;
      const maxPanY = (window.innerHeight * (targetScale - 1)) / 2;
      const offsetX = Math.min(Math.max((centerX - clientX) * 1.5, -maxPanX), maxPanX);
      const offsetY = Math.min(Math.max((centerY - clientY) * 1.5, -maxPanY), maxPanY);

      applyZoom(targetScale, { x: offsetX, y: offsetY });
      setShowDesktopHint(false);
      try {
        sessionStorage.setItem("lightbox_zoom_hint_seen", "true");
      } catch {}
    }
  }, [applyZoom, resetZoom]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      // 2 fingers: pinch-to-zoom start
      setIsPinching(true);
      setIsPanning(false);
      touchStartRef.current = null;
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      pinchStartRef.current = {
        dist,
        startScale: scaleRef.current,
        midX: (t1.clientX + t2.clientX) / 2,
        midY: (t1.clientY + t2.clientY) / 2,
        startPosX: positionRef.current.x,
        startPosY: positionRef.current.y,
      };
    } else if (e.touches.length === 1) {
      const touch = e.touches[0];
      touchStartRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        time: Date.now(),
      };

      // Pan tracking if zoomed in
      if (scaleRef.current > 1.05) {
        setIsPanning(true);
        panStartRef.current = {
          startX: touch.clientX,
          startY: touch.clientY,
          startPosX: positionRef.current.x,
          startPosY: positionRef.current.y,
        };
      }
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchStartRef.current) {
      e.preventDefault();
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const currentDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      const factor = currentDist / pinchStartRef.current.dist;
      const newScale = Math.min(Math.max(pinchStartRef.current.startScale * factor, 0.9), 4.5);

      const currentMidX = (t1.clientX + t2.clientX) / 2;
      const currentMidY = (t1.clientY + t2.clientY) / 2;
      const maxPanX = (window.innerWidth * (newScale - 1)) / 2;
      const maxPanY = (window.innerHeight * (newScale - 1)) / 2;
      const dx = currentMidX - pinchStartRef.current.midX;
      const dy = currentMidY - pinchStartRef.current.midY;

      const newPos = {
        x: Math.min(Math.max(pinchStartRef.current.startPosX + dx, -maxPanX), maxPanX),
        y: Math.min(Math.max(pinchStartRef.current.startPosY + dy, -maxPanY), maxPanY),
      };
      applyZoom(newScale, newPos);
    } else if (e.touches.length === 1 && panStartRef.current && scaleRef.current > 1.05) {
      e.preventDefault();
      const touch = e.touches[0];
      const dx = touch.clientX - panStartRef.current.startX;
      const dy = touch.clientY - panStartRef.current.startY;
      const maxPanX = (window.innerWidth * (scaleRef.current - 1)) / 2;
      const maxPanY = (window.innerHeight * (scaleRef.current - 1)) / 2;

      const newPos = {
        x: Math.min(Math.max(panStartRef.current.startPosX + dx, -maxPanX), maxPanX),
        y: Math.min(Math.max(panStartRef.current.startPosY + dy, -maxPanY), maxPanY),
      };
      applyZoom(scaleRef.current, newPos);
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const wasPinching = pinchStartRef.current !== null;

    if (e.touches.length === 0) {
      setIsPinching(false);
      setIsPanning(false);
      pinchStartRef.current = null;
      panStartRef.current = null;

      // Only snap scale boundaries if the user was actively pinching
      if (wasPinching) {
        if (scaleRef.current < 1.05) {
          resetZoom();
        } else if (scaleRef.current > 4) {
          applyZoom(4);
        }
      }

      // Double tap detector (evaluated on tap release)
      if (e.changedTouches.length === 1 && touchStartRef.current) {
        const touch = e.changedTouches[0];
        const tapDuration = Date.now() - touchStartRef.current.time;
        const tapMoveDist = Math.hypot(
          touch.clientX - touchStartRef.current.x,
          touch.clientY - touchStartRef.current.y
        );

        // Valid quick tap (short duration, minimal finger movement)
        if (tapDuration < 280 && tapMoveDist < 15) {
          const now = Date.now();
          const lastTap = lastTapRef.current;

          if (
            lastTap &&
            now - lastTap.time < 320 &&
            Math.hypot(touch.clientX - lastTap.x, touch.clientY - lastTap.y) < 35
          ) {
            // Confirmed second tap: execute double-tap toggle
            lastTapRef.current = null;
            lastDoubleTapTimeRef.current = now;
            handleDoubleTap(touch.clientX, touch.clientY);
          } else {
            // First tap recorded
            lastTapRef.current = { x: touch.clientX, y: touch.clientY, time: now };
          }
        }
        touchStartRef.current = null;
      }
    } else if (e.touches.length === 1 && scaleRef.current > 1.05) {
      setIsPinching(false);
      setIsPanning(true);
      const touch = e.touches[0];
      panStartRef.current = {
        startX: touch.clientX,
        startY: touch.clientY,
        startPosX: positionRef.current.x,
        startPosY: positionRef.current.y,
      };
      pinchStartRef.current = null;
    }
  };

  // Desktop mouse drag panning when in zoom mode
  const handleMouseDown = (e: React.MouseEvent) => {
    // Only handle primary (left) button and only when zoomed in
    if (e.button !== 0 || scaleRef.current <= 1.05) return;

    e.preventDefault();
    setIsPanning(true);
    mousePanStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startPosX: positionRef.current.x,
      startPosY: positionRef.current.y,
      hasMoved: false,
    };

    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!mousePanStartRef.current) return;
      const dx = moveEvent.clientX - mousePanStartRef.current.startX;
      const dy = moveEvent.clientY - mousePanStartRef.current.startY;
      if (Math.hypot(dx, dy) > 4) {
        mousePanStartRef.current.hasMoved = true;
      }

      const currentScale = scaleRef.current;
      const maxPanX = (window.innerWidth * (currentScale - 1)) / 2;
      const maxPanY = (window.innerHeight * (currentScale - 1)) / 2;

      const newPos = {
        x: Math.min(Math.max(mousePanStartRef.current.startPosX + dx, -maxPanX), maxPanX),
        y: Math.min(Math.max(mousePanStartRef.current.startPosY + dy, -maxPanY), maxPanY),
      };
      applyZoom(scaleRef.current, newPos);
    };

    const handleMouseUp = () => {
      setIsPanning(false);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      setTimeout(() => {
        mousePanStartRef.current = null;
      }, 80);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
  };

  // Scroll wheel & trackpad pinch zooming
  const handleWheel = useCallback((e: WheelEvent) => {
    // Allow zoom via trackpad pinch (ctrlKey/metaKey) OR mouse wheel when already zoomed in
    const isPinchGesture = e.ctrlKey || e.metaKey;
    const isAlreadyZoomed = scaleRef.current > 1.05;

    if (!isPinchGesture && !isAlreadyZoomed) {
      // Normal unzoomed view: keep page stable and prevent accidental zoom jumps
      return;
    }

    e.preventDefault();
    const currentScale = scaleRef.current;
    // Smoother sensitivity for wheel vs trackpad pinch
    const sensitivity = isPinchGesture ? 0.01 : 0.0025;
    const zoomFactor = -e.deltaY * sensitivity;
    const targetScale = Math.min(Math.max(currentScale + zoomFactor, 1), 4.5);

    if (targetScale <= 1.05) {
      resetZoom();
    } else {
      // Smooth zoom centered towards mouse cursor position
      const ratio = targetScale / currentScale;
      const centerX = window.innerWidth / 2;
      const centerY = window.innerHeight / 2;
      const mouseRelX = e.clientX - centerX - positionRef.current.x;
      const mouseRelY = e.clientY - centerY - positionRef.current.y;

      const maxPanX = (window.innerWidth * (targetScale - 1)) / 2;
      const maxPanY = (window.innerHeight * (targetScale - 1)) / 2;

      const newPos = {
        x: Math.min(Math.max(positionRef.current.x - mouseRelX * (ratio - 1), -maxPanX), maxPanX),
        y: Math.min(Math.max(positionRef.current.y - mouseRelY * (ratio - 1), -maxPanY), maxPanY),
      };

      applyZoom(targetScale, newPos);
    }
  }, [applyZoom, resetZoom]);

  // React registers wheel listeners as passive, where preventDefault() is ignored and
  // a trackpad pinch would zoom the whole page. A native listener can opt out.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!isOpen || !dialog) return;
    dialog.addEventListener("wheel", handleWheel, { passive: false });
    return () => dialog.removeEventListener("wheel", handleWheel);
  }, [isOpen, handleWheel]);

  // Keyboard navigation (only while open: the listener is global)
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (scaleRef.current > 1.05) {
          resetZoom();
        } else {
          onClose();
        }
      }
      if (scaleRef.current <= 1.05) {
        if (e.key === "ArrowLeft") handlePrev();
        if (e.key === "ArrowRight") handleNext();
      }
      if (e.key === "i" || e.key === "I") setShowInfo((prev) => !prev);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handlePrev, handleNext, onClose, resetZoom]);

  const displayTitle = photo ? photo.title || photo.placeName : "";
  const look = photo ? lookOf(photo) : undefined;
  const start = look?.kind === "edit" ? look.edit.start : undefined;
  const startLook = start && findLook(start.preset);
  const pathname = usePathname();
  // A film simulation has a page of its own; Adobe's profiles don't
  const film = look?.kind === "edit" ? findFilm(look.edit.base) : undefined;
  const filmPath = film && lookPath(film.id);

  // The early return lives inside AnimatePresence so the closing fade can play
  return (
    <AnimatePresence>
      {photo && (
      <motion.div
        key="lightbox"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={`${displayTitle}, photo ${currentIndex + 1} of ${photos.length}`}
        tabIndex={-1}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-2xl touch-none select-none overflow-hidden outline-none"
      >
        {/* Top Control Bar */}
        <div className="absolute top-0 left-0 right-0 z-50 flex items-center justify-between p-4 sm:p-6 bg-gradient-to-b from-black/80 via-black/40 to-transparent">
          {/* Index Counter */}
          <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
            <span className="text-white font-medium">{currentIndex + 1}</span>
            <span>/</span>
            <span>{photos.length}</span>
            <span className="hidden sm:inline text-zinc-600">·</span>
            <span className="hidden sm:inline text-zinc-400">{photo.placeName}</span>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowInfo(!showInfo)}
              aria-label="Photo details"
              aria-pressed={showInfo}
              className={`relative tap flex items-center gap-2 p-2.5 sm:px-4 rounded-full border text-sm backdrop-blur-md transition-colors ${
                showInfo
                  ? "bg-white text-zinc-950 border-white"
                  : "bg-black/40 text-zinc-100 hover:bg-black/60 border-white/25"
              }`}
              title="Toggle EXIF & Recipe Info (Press 'i')"
            >
              <Info className="w-4 h-4" />
              <span className="hidden sm:inline">Details</span>
            </button>
            <button
              onClick={onClose}
              data-autofocus
              aria-label="Close"
              className="relative tap flex items-center gap-2 p-2.5 sm:px-4 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md border border-white/25 text-sm text-white transition-colors"
              title="Close (Escape)"
            >
              <X className="w-4 h-4" />
              <span className="hidden sm:inline">Close</span>
            </button>
          </div>
        </div>

        {/* First-time Zoom Hint (ephemeral, disappears after 3.5s or on zoom) */}
        <AnimatePresence>
          {showDesktopHint && !isZoomed && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3 }}
              className="flex absolute top-14 sm:top-20 left-1/2 -translate-x-1/2 z-40 items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/70 backdrop-blur-md border border-white/15 text-xs font-mono text-zinc-300 pointer-events-none select-none shadow-lg"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#e59866] animate-pulse" />
              <span className="pointer-fine-only">Double-click to zoom</span>
              <span className="pointer-coarse-only whitespace-nowrap">Swipe for more · pinch to zoom</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Floating Zoom Indicator & Reset Control */}
        <AnimatePresence>
          {isZoomed && (
            <motion.button
              type="button"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute top-14 sm:top-20 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/80 backdrop-blur-md border border-white/20 text-xs font-mono text-white shadow-xl cursor-pointer hover:bg-black/95 transition-colors"
              onClick={resetZoom}
              aria-label="Reset zoom"
              title="Click or double-tap to reset zoom"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#e59866]" />
              {/* Touchscreen label: compact & touch-accurate */}
              <span className="pointer-coarse-only">{Math.round(scale * 10) / 10}× · Tap to reset</span>
              {/* Desktop (Mouse/Trackpad) label: rich control legend */}
              <span className="pointer-fine-only inline-flex items-center gap-2">
                <span className="text-[#e59866] font-semibold">{Math.round(scale * 10) / 10}×</span>
                <span className="text-zinc-600">·</span>
                <span>Scroll to zoom</span>
                <span className="text-zinc-600">·</span>
                <span className="text-zinc-300 underline decoration-white/20 underline-offset-2">Click to reset</span>
              </span>
            </motion.button>
          )}
        </AnimatePresence>

        {/* Previous Navigation Button (from sm, tablets too: not everyone knows to swipe; hidden when zoomed) */}
        {hasPrev && !isZoomed && (
          <button
            onClick={handlePrev}
            aria-label="Previous photo"
            className="hidden sm:flex absolute left-3 md:left-6 top-1/2 -translate-y-1/2 z-40 p-3.5 rounded-full bg-black/45 hover:bg-black/70 backdrop-blur-md border border-white/25 text-white shadow-lg transition-all duration-200 hover:scale-110"
            title="Previous (Left Arrow)"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}

        {/* Next Navigation Button (from sm, hidden when zoomed) */}
        {hasNext && !isZoomed && (
          <button
            onClick={handleNext}
            aria-label="Next photo"
            className="hidden sm:flex absolute right-3 md:right-6 top-1/2 -translate-y-1/2 z-40 p-3.5 rounded-full bg-black/45 hover:bg-black/70 backdrop-blur-md border border-white/25 text-white shadow-lg transition-all duration-200 hover:scale-110"
            title="Next (Right Arrow)"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        )}

        {/* Main Image Stage Wrapper */}
        <div className="relative max-w-6xl md:max-w-7xl lg:max-w-[1400px] 2xl:max-w-[1850px] max-h-[74vh] sm:max-h-[84vh] md:max-h-[86vh] 2xl:max-h-[88vh] w-[92vw] 2xl:w-[90vw] h-[74vh] sm:h-[84vh] md:h-[86vh] 2xl:h-[88vh] landscape-stage-wrapper flex items-center justify-center overflow-hidden">
          <AnimatePresence initial={false} custom={direction}>
            <motion.div
              key={photo.id}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              drag={!isZoomed ? "x" : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={{
                left: hasNext ? 0.35 : 0.06,
                right: hasPrev ? 0.35 : 0.06,
              }}
              onDragEnd={(_, info) => {
                if (isZoomed) return;
                const swipeThreshold = 50;
                const velocityThreshold = 250;

                // Swiping right (prev photo)
                if (info.offset.x > swipeThreshold || info.velocity.x > velocityThreshold) {
                  if (hasPrev) handlePrev();
                }
                // Swiping left (next photo)
                else if (info.offset.x < -swipeThreshold || info.velocity.x < -velocityThreshold) {
                  if (hasNext) handleNext();
                }
              }}
              className={`absolute inset-x-0 top-0 bottom-12 sm:bottom-0 landscape-compact-stage flex items-center justify-center p-2 ${
                isZoomed
                  ? isPanning
                    ? "cursor-grabbing"
                    : "cursor-grab"
                  : "cursor-default"
              }`}
              onMouseDown={handleMouseDown}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              onDoubleClick={(e) => {
                // Avoid triggering double-click zoom toggle if user was dragging the mouse
                if (mousePanStartRef.current?.hasMoved) return;
                // Avoid double firing when mobile browsers synthesize dblclick right after touch double-tap
                if (Date.now() - lastDoubleTapTimeRef.current < 600) return;
                handleDoubleTap(e.clientX, e.clientY);
              }}
            >
              {/* Zoom & Pan Motion Wrapper */}
              <motion.div
                animate={{
                  scale: scale,
                  x: position.x,
                  y: position.y,
                }}
                transition={
                  isPinching || isPanning
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 350, damping: 30 }
                }
                className="relative w-full h-full flex items-center justify-center"
                style={{ aspectRatio: photo.aspectRatio }}
              >
                <Image
                  src={photo.displayUrl}
                  alt={photo.title || `${photo.placeName} ${photo.fileNumber}`}
                  data-lightbox-image={photo.id}
                  fill
                  priority
                  sizes="(max-width: 1400px) 100vw, (max-width: 2200px) 1850px, 2048px"
                  className="object-contain rounded-lg shadow-2xl pointer-events-none select-none"
                  draggable={false}
                />
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Bottom EXIF & Camera HUD Drawer (auto-hides when zoomed) */}
        <AnimatePresence>
          {showInfo && !isZoomed && (
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 30 }}
              transition={{ duration: 0.25 }}
              className="absolute bottom-0 left-0 right-0 z-40 p-2.5 sm:p-6 pb-3 sm:pb-6 landscape-compact-drawer bg-gradient-to-t from-black via-black/80 to-transparent pointer-events-auto"
            >
              <div className="relative max-w-4xl mx-auto flex flex-col gap-2 sm:gap-3 p-3 sm:p-5 landscape-compact-card rounded-xl sm:rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10">
                {/* Close Info Button */}
                <button
                  onClick={() => setShowInfo(false)}
                  className="tap absolute top-2.5 right-2.5 sm:top-4 sm:right-4 p-1.5 sm:p-2 rounded-full bg-white/10 hover:bg-white/20 text-zinc-200 hover:text-white border border-white/15 transition-colors"
                  title="Hide Info (Press 'i')"
                  aria-label="Hide info panel"
                >
                  <X className="w-3.5 h-3.5" />
                </button>

                <div className="flex flex-col md:flex-row md:items-end justify-between gap-2.5 sm:gap-4 pr-7 sm:pr-10">
                  {/* Title & Series */}
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-0.5 sm:mb-1 landscape-compact-meta">
                      {look ? (
                        <button
                          type="button"
                          onClick={() => setShowLook((v) => !v)}
                          aria-expanded={showLook}
                          aria-controls="lightbox-look"
                          title={`How this photo got its look: the ${look.kind === "recipe" ? "camera recipe" : "Lightroom edit"}`}
                          className={`relative tap inline-flex items-center gap-1.5 px-2.5 py-0.5 pointer-coarse:py-1 rounded-full border text-[13px] sm:text-sm transition-colors ${
                            showLook
                              ? "bg-white text-zinc-950 border-white"
                              : "bg-black/40 text-zinc-200 border-white/20 hover:border-white/40 hover:text-white"
                          }`}
                        >
                          <SlidersHorizontal className={`w-3.5 h-3.5 ${showLook ? "text-zinc-700" : "text-[#e59866]"}`} />
                          <span>{startLook?.name ?? look.name}</span>
                          <span className={showLook ? "text-zinc-600" : "text-zinc-400"}>
                            {look.kind === "recipe" ? "recipe" : startLook ? "preset" : "edit"}
                          </span>
                          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showLook ? "rotate-180" : ""}`} />
                        </button>
                      ) : photo.profile && (
                        <span className="text-[9px] sm:text-[10px] font-mono tracking-wider uppercase px-1.5 sm:px-2 py-0.5 rounded bg-white/10 text-zinc-300 landscape-compact-profile">
                          {photo.profile}
                        </span>
                      )}
                      <span className="text-[11px] sm:text-xs font-mono text-zinc-400">
                        {photo.title ? `${photo.placeName} · ${formatSeasonYear(photo.dateTaken)}` : formatSeasonYear(photo.dateTaken)}
                      </span>
                    </div>
                    <h2 className="text-lg sm:text-2xl landscape-compact-title font-serif text-white tracking-tight">
                      {displayTitle}
                    </h2>
                  </div>

                  {/* Mobile & Landscape-Phone Compact Hardware & Exposure Strip */}
                  <div className="hud-compact-only landscape-compact-pills flex items-center flex-wrap gap-1 text-[10px] font-mono text-zinc-300">
                    {(photo.camera || photo.lens) && (
                      <div className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/40 border border-white/5">
                        <Camera className="w-2.5 h-2.5 text-[#d93829] shrink-0" />
                        <span>
                          {[photo.camera?.replace("FUJIFILM ", ""), shortLensName(photo.lens)].filter(Boolean).join(" · ")}
                        </span>
                      </div>
                    )}
                    {exposureSummary(photo) && (
                      <div className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/40 border border-white/5">
                        <Aperture className="w-2.5 h-2.5 text-[#e59866] shrink-0" />
                        <span>{exposureSummary(photo)}</span>
                      </div>
                    )}
                  </div>

                  {/* Desktop & Large Tablet Full Hardware & Exposure Strip */}
                  <div className="hud-expanded-only flex items-center flex-wrap gap-2 text-xs font-mono text-zinc-300">
                    {photo.camera && (
                      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/40 border border-white/5">
                        <Camera className="w-3.5 h-3.5 text-[#d93829]" />
                        <span>{photo.camera}</span>
                      </div>
                    )}
                    {photo.lens && (
                      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/40 border border-white/5">
                        <span>{photo.lens}</span>
                        {photo.focalLength && !photo.lens.includes(photo.focalLength) && (
                          <span className="text-zinc-400">({photo.focalLength})</span>
                        )}
                      </div>
                    )}
                    {photo.aperture && (
                      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/40 border border-white/5">
                        <Aperture className="w-3.5 h-3.5 text-[#e59866]" />
                        <span className="text-white font-semibold">{photo.aperture}</span>
                      </div>
                    )}
                    {photo.shutterSpeed && (
                      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/40 border border-white/5">
                        <Clock className="w-3.5 h-3.5 text-zinc-400" />
                        <span>{photo.shutterSpeed}</span>
                      </div>
                    )}
                    {photo.iso && (
                      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-black/40 border border-white/5">
                        <Zap className="w-3.5 h-3.5 text-zinc-400" />
                        <span>{photo.iso}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* The look, when opened: the recipe's settings or the edit's develop settings
                    in one line, and the way to the recipe's page where there is one */}
                {look && showLook && (
                  <div
                    id="lightbox-look"
                    className="pt-2 sm:pt-2.5 landscape-compact-recipe border-t border-white/10 flex flex-col gap-1.5 sm:gap-2"
                  >
                    {start && startLook ? (
                      <>
                        <p className="text-sm text-zinc-300">
                          Started from{" "}
                          {pathname === lookPath(startLook.id) ? (
                            <span className="text-white">{startLook.name}</span>
                          ) : (
                            <Link href={lookPath(startLook.id)} className="text-white underline decoration-white/40 underline-offset-4 hover:decoration-white">
                              {startLook.name}
                            </Link>
                          )}
                          {start.amount !== 100 && ` at ${start.amount}%`}
                          {start.changes.length ? ", then:" : " and left there."}
                        </p>
                        <div className="max-h-[24svh] overflow-y-auto touch-pan-y">
                          <ChangeSliders start={start} />
                        </div>
                      </>
                    ) : (
                    <p className="flex flex-wrap items-baseline gap-x-2.5 sm:gap-x-3.5 gap-y-0.5 sm:gap-y-1 text-[10.5px] sm:text-xs font-mono text-zinc-400">
                      <span className="text-[#e59866] uppercase tracking-wider text-[9px] sm:text-[10px] font-semibold">
                        {look.kind === "recipe" ? "In camera" : "Lightroom"}
                      </span>
                      {look.kind === "recipe" ? (
                        recipeSettings(look.details).map(([label, value]) => (
                          <span key={label || value}>
                            {label && `${label} `}<span className="text-zinc-100">{value}</span>
                          </span>
                        ))
                      ) : (
                        <>
                          {filmPath && pathname !== filmPath ? (
                            <Link href={filmPath} className="relative tap text-zinc-100 underline decoration-white/40 underline-offset-4 hover:decoration-white">{look.edit.base}</Link>
                          ) : (
                            <span className="text-zinc-100">{look.edit.base}</span>
                          )}
                          {look.edit.settings.map(([label, value]) => (
                            <span key={label}>
                              {label} <span className="text-zinc-100">{value}</span>
                            </span>
                          ))}
                          {look.edit.more.map((m) => (
                            <span key={m} className="text-zinc-500">{m}</span>
                          ))}
                        </>
                      )}
                    </p>
                    )}
                    {look.kind === "recipe" && look.recipe && findLook(look.recipe.id) && pathname !== recipePath(look.recipe.id) && (
                      <Link
                        href={recipePath(look.recipe.id)}
                        className="self-start inline-flex items-center gap-1.5 text-sm text-zinc-200 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white"
                      >
                        The recipe, dial by dial, and all its photos
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
      )}
    </AnimatePresence>
  );
}
