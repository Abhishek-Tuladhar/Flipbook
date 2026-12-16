
"use client";

import {
    memo,
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";
import Image from "next/image";
import "@openpageflip/core/styles.css";
import { type Book, FlipBook, Page } from "@openpageflip/react";
import type { Orientation } from "@openpageflip/core";

interface MagazinePage {
    pageNumber: number;
    imageUrl: string;
    /** Internal filler sheets; never set this on real pages. */
    blank?: "lead" | "inner" | "trail";
}

interface PublicFlipbookReaderProps {
    title: string;
    description: string;
    pages: MagazinePage[];
    /** Called by the ✕ button. Defaults to history.back() / window.close(). */
    onClose?: () => void;
}

interface FlipbookStageProps {
    title: string;
    pages: MagazinePage[];
    /** Width / height of one page, taken from the first page image. */
    ratio: number;
    bookRef: React.RefObject<Book | null>;
    onReady: (page: number, orientation: Orientation) => void;
    onPageChange: (page: number) => void;
    onOrientationChange: (orientation: Orientation) => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 2.5;
const ZOOM_STEP = 0.25;
const PRELOAD_RADIUS = 6;
const CONTROLS_IDLE_MS = 2500;
const FALLBACK_RATIO = 850 / 1100;

/* -------------------------------------------------------------------------- */
/*  Styles                                                                     */
/* -------------------------------------------------------------------------- */

const READER_CSS = `
.mag-root {
  --mag-l: clamp(8px, 3.84vw, 80px);
  --mag-r: clamp(8px, 3.68vw, 80px);
  --mag-t: clamp(52px, 7.5vh, 80px);
  --mag-b: clamp(12px, 3.3vh, 40px);
  background: #808080;
}

.mag-panel {
  position: absolute;
  left: calc(var(--mag-l) - 1px);
  right: calc(var(--mag-r) - 1px);
  top: calc(var(--mag-t) - 1px);
  bottom: calc(var(--mag-b) - 1px);
  background: #4e5565;
  border: 1px solid #101010;
  border-radius: 16px;
  overflow: hidden;
}

.mag-stage {
  position: absolute;
  inset: 0;
  padding: 7px 0;
}

.mag-open {
  opacity: 0;
  transition: opacity 500ms ease;
}

.mag-open[data-ready="true"] {
  opacity: 1;
}

.mag-sheet {
  position: absolute;
  inset: 0;
  background: #fff;
  overflow: hidden;
}

.mag-spine {
  position: absolute;
  top: 0;
  bottom: 0;
  pointer-events: none;
  z-index: 2;
}

.mag-sheet[data-side="left"] .mag-spine {
  right: 0;
  width: 10.2%;
  background: linear-gradient(to left,
    rgba(0,0,0,.290) 0%, rgba(0,0,0,.224) 4.8%, rgba(0,0,0,.122) 20.6%,
    rgba(0,0,0,.082) 36.5%, rgba(0,0,0,.055) 52.4%, rgba(0,0,0,.035) 68.3%,
    rgba(0,0,0,.012) 84%, rgba(0,0,0,0) 100%);
}

.mag-sheet[data-side="right"] .mag-spine,
[data-orientation="portrait"] .mag-sheet[data-side] .mag-spine {
  left: 0;
  right: auto;
  width: 16%;
  background: linear-gradient(to right,
    rgba(0,0,0,.290) 0%, rgba(0,0,0,.239) 7%, rgba(0,0,0,.192) 13%,
    rgba(0,0,0,.145) 19%, rgba(0,0,0,.122) 25%, rgba(0,0,0,.098) 31%,
    rgba(0,0,0,.075) 37%, rgba(0,0,0,.067) 43%, rgba(0,0,0,.063) 49%,
    rgba(0,0,0,.055) 55%, rgba(0,0,0,.039) 67%, rgba(0,0,0,.016) 87%,
    rgba(0,0,0,0) 100%);
}

.mag-arrow svg {
  filter: drop-shadow(0 0 2px rgba(0,0,0,.45));
}

.mag-range {
  -webkit-appearance: none;
  appearance: none;
  height: 4px;
  border-radius: 999px;
  outline: none;
  cursor: pointer;
  background: linear-gradient(to right, #fff var(--p, 0%), rgba(255,255,255,.25) var(--p, 0%));
}

.mag-range:disabled {
  cursor: default;
  opacity: .4;
}

.mag-range::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 4px rgba(0,0,0,.55);
}

.mag-range::-moz-range-thumb {
  width: 14px;
  height: 14px;
  border: 0;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 4px rgba(0,0,0,.55);
}

.mag-range:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 6px;
}

@media (prefers-reduced-motion: reduce) {
  .mag-open {
    transition: none;
  }
}
`;

/* -------------------------------------------------------------------------- */
/*  Icons                                                                      */
/* -------------------------------------------------------------------------- */

const iconProps = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: "h-5 w-5",
    "aria-hidden": true,
};

const ChevronLeft = () => (
    <svg {...iconProps}>
        <path d="m15 5-7 7 7 7" />
    </svg>
);

const ChevronRight = () => (
    <svg {...iconProps}>
        <path d="m9 5 7 7-7 7" />
    </svg>
);

const MinusIcon = () => (
    <svg {...iconProps}>
        <path d="M5 12h14" />
    </svg>
);

const PlusIcon = () => (
    <svg {...iconProps}>
        <path d="M12 5v14M5 12h14" />
    </svg>
);

const GridIcon = () => (
    <svg {...iconProps}>
        <rect x="3" y="3" width="8" height="8" rx="1" />
        <rect x="13" y="3" width="8" height="8" rx="1" />
        <rect x="3" y="13" width="8" height="8" rx="1" />
        <rect x="13" y="13" width="8" height="8" rx="1" />
    </svg>
);

const ShareIcon = () => (
    <svg {...iconProps}>
        <circle cx="18" cy="5" r="3" />
        <circle cx="6" cy="12" r="3" />
        <circle cx="18" cy="19" r="3" />
        <path d="m8.7 10.7 6.6-4.4M8.7 13.3l6.6 4.4" />
    </svg>
);

const ExpandIcon = () => (
    <svg {...iconProps}>
        <path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3" />
    </svg>
);

const CompressIcon = () => (
    <svg {...iconProps}>
        <path d="M8 3v3a2 2 0 0 1-2 2H3M16 3v3a2 2 0 0 0 2 2h3M8 21v-3a2 2 0 0 0-2-2H3M16 21v-3a2 2 0 0 1 2-2h3" />
    </svg>
);

/** Reference chevron: 20 x 36 px, 3px white stroke, round caps. */
const BigChevron = ({ dir }: { dir: "left" | "right" }) => (
    <svg
        width="20"
        height="36"
        viewBox="0 0 20 36"
        fill="none"
        stroke="#fff"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
    >
        <path
            d={
                dir === "left"
                    ? "M17 2.5 3 18l14 15.5"
                    : "M3 2.5 17 18 3 33.5"
            }
        />
    </svg>
);

function IconButton({
    label,
    onClick,
    disabled,
    active,
    children,
    className = "",
}: {
    label: string;
    onClick: () => void;
    disabled?: boolean;
    active?: boolean;
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            aria-label={label}
            title={label}
            aria-pressed={active}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/90 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent ${active ? "bg-white/20 text-white" : ""
                } ${className}`}
        >
            {children}
        </button>
    );
}

/* -------------------------------------------------------------------------- */
/*  Flipbook internals                                                         */
/* -------------------------------------------------------------------------- */

/**
 * OpenPageFlip's `cover` option makes the first and last pages HARD sheets.
 * The core also hardens any lone trailing page.
 *
 * To keep every page soft, we use cover={false} and add blank filler sheets
 * so that the book has paired pages.
 *
 *   book index:  0     1       2 ... L        L+1
 *                lead  cover   pages  back     trail
 *
 * - "lead" puts the front cover alone on the right of the first spread.
 * - "trail" puts the back cover alone on the left of the last spread.
 * - "inner" is a blank sheet before the back cover when the page count is odd.
 */
function buildBookPages(pages: MagazinePage[]): MagazinePage[] {
    const count = pages.length;
    const hasInner = count > 1 && count % 2 === 1;

    const items: MagazinePage[] = [
        { pageNumber: -1, imageUrl: "", blank: "lead" },
    ];

    if (hasInner) {
        items.push(
            ...pages.slice(0, -1),
            { pageNumber: -2, imageUrl: "", blank: "inner" },
            pages[count - 1]
        );
    } else {
        items.push(...pages);
    }

    if (items.length % 2 === 1) {
        items.push({
            pageNumber: -3,
            imageUrl: "",
            blank: "trail",
        });
    }

    return items;
}

const FlipbookStage = memo(function FlipbookStage({
    title,
    pages,
    ratio,
    bookRef,
    onReady,
    onPageChange,
    onOrientationChange,
}: FlipbookStageProps) {
    const flipbookPages = buildBookPages(pages);

    const frontCoverIndex = 1;

    const backCoverIndex = flipbookPages.reduce(
        (found, page, index) => (page.blank ? found : index),
        1
    );

    return (
        <FlipBook
            ref={bookRef}
            width={Math.round(1000 * ratio)}
            height={1000}
            size="stretch"
            minWidth={200}
            maxWidth={3000}
            layout="spread"
            binding="left"
            cover={false}
            startPage={1}
            autoSize={false}
            shadows
            shadowOpacity={0.35}
            flipDuration={900}
            drag
            swipe
            hover
            click="edges"
            className="h-full w-full"
            style={{
                width: "100%",
                height: "100%",
                margin: "0 auto",
            }}
            onInit={(event) => {
                onReady(event.page, event.orientation);
            }}
            onFlip={(event) => {
                onPageChange(event.page);
            }}
            onChangeOrientation={(event) => {
                onOrientationChange(event.orientation);
            }}
        >
            {flipbookPages.map((page, index) => {
                const isCover =
                    !page.blank &&
                    (index === frontCoverIndex ||
                        index === backCoverIndex);

                return (
                    <Page
                        key={
                            page.blank
                                ? `blank-${page.blank}`
                                : page.pageNumber
                        }
                        density="soft"
                        className="relative overflow-hidden"
                    >
                        {page.blank === "lead" ||
                            page.blank === "trail" ? (
                            <div
                                className="h-full w-full"
                                aria-hidden="true"
                            />
                        ) : (
                            <div
                                className="mag-sheet"
                                data-side={
                                    index % 2 === 1 ? "right" : "left"
                                }
                                data-cover={isCover}
                                data-blank={page.blank === "inner"}
                            >
                                {page.imageUrl && (
                                    <Image
                                        src={page.imageUrl}
                                        alt={`${title} — page ${page.pageNumber}`}
                                        fill
                                        unoptimized
                                        draggable={false}
                                        loading={
                                            index < 5 ? "eager" : "lazy"
                                        }
                                        sizes="(max-width: 768px) 90vw, 760px"
                                        className="pointer-events-none select-none object-contain"
                                    />
                                )}
                                <span className="mag-spine" />
                            </div>
                        )}
                    </Page>
                );
            })}
        </FlipBook>
    );
});

/* -------------------------------------------------------------------------- */
/*  Reader                                                                     */
/* -------------------------------------------------------------------------- */

export default function PublicFlipbookReader({
    title,
    description,
    pages,
    onClose,
}: PublicFlipbookReaderProps) {
    const bookRef = useRef<Book>(null);
    const readerRef = useRef<HTMLElement>(null);
    const zoomLayerRef = useRef<HTMLDivElement>(null);
    const thumbsRef = useRef<HTMLDivElement>(null);
    const lastBookPageRef = useRef(0);
    const orientationRef = useRef<Orientation>("portrait");
    const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const toolbarHoverRef = useRef(false);

    const [currentPage, setCurrentPage] = useState(0);
    const [orientation, setOrientation] =
        useState<Orientation>("portrait");
    const [zoom, setZoom] = useState(1);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [showThumbnails, setShowThumbnails] = useState(false);
    const [ready, setReady] = useState(false);
    const [controlsVisible, setControlsVisible] = useState(false);
    const [scrubValue, setScrubValue] = useState<number | null>(null);
    const [toast, setToast] = useState<string | null>(null);
    const [pageRatio, setPageRatio] = useState<number | null>(null);

    const totalPages = pages.length;
    const hasPaddingPage = totalPages > 1 && totalPages % 2 === 1;

    /*
     * Book indexes:
     * 0 = leading blank
     * 1 = front cover
     * ...
     * lastBookIndex = back cover
     * An inner blank sits at index `totalPages` when the page count is odd.
     */
    const lastBookIndex = totalPages + (hasPaddingPage ? 1 : 0);

    const isBlankBook = useCallback(
        (bookPage: number) =>
            bookPage <= 0 ||
            bookPage > lastBookIndex ||
            (hasPaddingPage && bookPage === totalPages),
        [hasPaddingPage, lastBookIndex, totalPages]
    );

    const resolveRealBook = useCallback(
        (bookPage: number, dir: 1 | -1) => {
            let target = bookPage;

            while (isBlankBook(target)) {
                target += dir;

                if (target < 1) return 1;
                if (target > lastBookIndex) return lastBookIndex;
            }

            return target;
        },
        [isBlankBook, lastBookIndex]
    );

    const actualToBookIndex = useCallback(
        (pageIndex: number) =>
            pageIndex >= totalPages - 1
                ? lastBookIndex
                : pageIndex + 1,
        [lastBookIndex, totalPages]
    );

    const bookToActualIndex = useCallback(
        (bookPage: number) => {
            if (bookPage <= 1) return 0;
            if (bookPage >= lastBookIndex) return totalPages - 1;

            if (hasPaddingPage && bookPage === totalPages) {
                return Math.max(0, totalPages - 2);
            }

            return bookPage - 1;
        },
        [hasPaddingPage, lastBookIndex, totalPages]
    );

    /* ------------------------------ Page proportions ----------------------------- */

    const firstImageUrl = pages[0]?.imageUrl;

    // Use the fallback immediately when there is no image URL.
    // Otherwise, wait until the browser has measured the first page image.
    const effectivePageRatio =
        pageRatio ?? (!firstImageUrl ? FALLBACK_RATIO : null);

    useEffect(() => {
        let cancelled = false;

        if (!firstImageUrl) return;

        const img = new window.Image();

        img.onload = () => {
            if (cancelled) return;

            setPageRatio(
                img.naturalWidth && img.naturalHeight
                    ? Math.round(
                        (img.naturalWidth / img.naturalHeight) * 1000
                    ) / 1000
                    : FALLBACK_RATIO
            );
        };

        img.onerror = () => {
            if (!cancelled) {
                setPageRatio(FALLBACK_RATIO);
            }
        };

        img.src = firstImageUrl;

        return () => {
            cancelled = true;
        };
    }, [firstImageUrl]);

    /* ---------------------------- Controls auto-hide ---------------------------- */

    const pokeControls = useCallback(() => {
        setControlsVisible(true);

        if (idleTimerRef.current) {
            clearTimeout(idleTimerRef.current);
        }

        idleTimerRef.current = setTimeout(() => {
            if (!toolbarHoverRef.current) {
                setControlsVisible(false);
            }
        }, CONTROLS_IDLE_MS);
    }, []);

    useEffect(() => {
        return () => {
            if (idleTimerRef.current) {
                clearTimeout(idleTimerRef.current);
            }

            if (toastTimerRef.current) {
                clearTimeout(toastTimerRef.current);
            }
        };
    }, []);

    const showToast = useCallback((message: string) => {
        setToast(message);

        if (toastTimerRef.current) {
            clearTimeout(toastTimerRef.current);
        }

        toastTimerRef.current = setTimeout(
            () => setToast(null),
            2200
        );
    }, []);

    /* ------------------------------- Flip events ------------------------------- */

    const handlePageChange = useCallback(
        (bookPage: number) => {
            if (
                orientationRef.current === "portrait" &&
                isBlankBook(bookPage)
            ) {
                const dir =
                    bookPage > lastBookPageRef.current ? 1 : -1;

                bookRef.current?.flipTo(
                    resolveRealBook(bookPage, dir)
                );

                return;
            }

            lastBookPageRef.current = bookPage;
            setCurrentPage(bookToActualIndex(bookPage));
        },
        [isBlankBook, resolveRealBook, bookToActualIndex]
    );

    const handleOrientationChange = useCallback(
        (nextOrientation: Orientation) => {
            orientationRef.current = nextOrientation;
            setOrientation(nextOrientation);

            if (
                nextOrientation === "portrait" &&
                isBlankBook(lastBookPageRef.current)
            ) {
                const target = resolveRealBook(
                    lastBookPageRef.current,
                    lastBookPageRef.current <= 1 ? 1 : -1
                );

                lastBookPageRef.current = target;
                setCurrentPage(bookToActualIndex(target));

                requestAnimationFrame(() => {
                    bookRef.current?.turnTo(target);
                });
            }
        },
        [isBlankBook, resolveRealBook, bookToActualIndex]
    );

    const handleReady = useCallback(
        (page: number, nextOrientation: Orientation) => {
            orientationRef.current = nextOrientation;
            setOrientation(nextOrientation);
            lastBookPageRef.current = page;
            setCurrentPage(bookToActualIndex(page));
            setReady(true);
        },
        [bookToActualIndex]
    );

    /* -------------------------------- Navigation ------------------------------- */

    const nextPage = useCallback(() => {
        const book = bookRef.current;

        if (!book || totalPages === 0) return;

        if (orientationRef.current === "portrait") {
            const current = lastBookPageRef.current;
            const target = resolveRealBook(current + 1, 1);

            if (target === current) return;

            if (target === current + 1) {
                void book.flipNext();
            } else {
                void book.flipTo(target);
            }

            return;
        }

        void book.flipNext();
    }, [resolveRealBook, totalPages]);

    const previousPage = useCallback(() => {
        const book = bookRef.current;

        if (!book || totalPages === 0) return;

        if (orientationRef.current === "portrait") {
            const current = lastBookPageRef.current;
            const target = resolveRealBook(current - 1, -1);

            if (target === current) return;

            if (target === current - 1) {
                void book.flipPrev();
            } else {
                void book.flipTo(target);
            }

            return;
        }

        void book.flipPrev();
    }, [resolveRealBook, totalPages]);

    const goToPage = useCallback(
        (pageIndex: number) => {
            if (totalPages === 0) return;

            const clamped = Math.max(
                0,
                Math.min(pageIndex, totalPages - 1)
            );

            const bookPage = actualToBookIndex(clamped);

            lastBookPageRef.current = bookPage;
            bookRef.current?.flipTo(bookPage);
            setShowThumbnails(false);
        },
        [actualToBookIndex, totalPages]
    );

    const commitScrub = useCallback(() => {
        setScrubValue((value) => {
            if (value !== null) {
                goToPage(value);
            }

            return null;
        });
    }, [goToPage]);

    /* ---------------------------------- Zoom ---------------------------------- */

    const changeZoom = useCallback((delta: number) => {
        setZoom((value) => {
            const next = Math.round((value + delta) * 100) / 100;

            return Math.min(
                MAX_ZOOM,
                Math.max(MIN_ZOOM, next)
            );
        });
    }, []);

    const resetZoom = useCallback(() => {
        setZoom(1);
    }, []);

    const handlePanelPointerMove = (
        event: React.PointerEvent<HTMLElement>
    ) => {
        const layer = zoomLayerRef.current;

        if (!layer || zoom <= 1) return;

        const rect = event.currentTarget.getBoundingClientRect();

        const x = ((event.clientX - rect.left) / rect.width) * 100;
        const y = ((event.clientY - rect.top) / rect.height) * 100;

        layer.style.transformOrigin = `${Math.min(100, Math.max(0, x))
            }% ${Math.min(100, Math.max(0, y))}%`;
    };

    useEffect(() => {
        if (zoom <= 1 && zoomLayerRef.current) {
            zoomLayerRef.current.style.transformOrigin = "50% 50%";
        }
    }, [zoom]);

    /* ------------------------------ Fullscreen/share ------------------------------ */

    const toggleFullscreen = useCallback(async () => {
        if (!readerRef.current?.requestFullscreen) {
            showToast(
                "Fullscreen is not supported by this browser."
            );
            return;
        }

        try {
            if (!document.fullscreenElement) {
                await readerRef.current.requestFullscreen();
            } else {
                await document.exitFullscreen();
            }
        } catch (error) {
            console.error(
                "Fullscreen could not be changed:",
                error
            );
        }
    }, [showToast]);

    const shareMagazine = async () => {
        const shareData = {
            title,
            text: description || title,
            url: window.location.href,
        };

        try {
            if (navigator.share) {
                await navigator.share(shareData);
            } else if (navigator.clipboard) {
                await navigator.clipboard.writeText(shareData.url);
                showToast("Link copied");
            }
        } catch (error) {
            if (
                error instanceof Error &&
                error.name !== "AbortError"
            ) {
                console.error("Sharing failed:", error);
                showToast("Could not share this magazine");
            }
        }
    };

    const handleClose = () => {
        if (onClose) {
            onClose();
        } else if (window.history.length > 1) {
            window.history.back();
        } else {
            window.close();
        }
    };

    useEffect(() => {
        const handleFullscreenChange = () => {
            setIsFullscreen(
                Boolean(document.fullscreenElement)
            );
        };

        document.addEventListener(
            "fullscreenchange",
            handleFullscreenChange
        );

        return () => {
            document.removeEventListener(
                "fullscreenchange",
                handleFullscreenChange
            );
        };
    }, []);

    /* --------------------------------- Keyboard -------------------------------- */

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            const target = event.target;

            if (
                target instanceof HTMLElement &&
                (target.isContentEditable ||
                    ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(
                        target.tagName
                    ))
            ) {
                return;
            }

            switch (event.key) {
                case "ArrowRight":
                case "PageDown":
                    event.preventDefault();
                    nextPage();
                    break;

                case "ArrowLeft":
                case "PageUp":
                    event.preventDefault();
                    previousPage();
                    break;

                case " ":
                    event.preventDefault();

                    if (event.shiftKey) {
                        previousPage();
                    } else {
                        nextPage();
                    }

                    break;

                case "Home":
                    event.preventDefault();
                    goToPage(0);
                    break;

                case "End":
                    event.preventDefault();
                    goToPage(totalPages - 1);
                    break;

                case "+":
                case "=":
                    changeZoom(ZOOM_STEP);
                    break;

                case "-":
                    changeZoom(-ZOOM_STEP);
                    break;

                case "0":
                    resetZoom();
                    break;

                case "t":
                case "T":
                    setShowThumbnails((value) => !value);
                    break;

                case "f":
                case "F":
                    void toggleFullscreen();
                    break;

                case "Escape":
                    if (!document.fullscreenElement) {
                        resetZoom();
                    }

                    setShowThumbnails(false);
                    break;
            }
        };

        window.addEventListener("keydown", handleKeyDown);

        return () => {
            window.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };
    }, [
        nextPage,
        previousPage,
        goToPage,
        changeZoom,
        resetZoom,
        toggleFullscreen,
        totalPages,
    ]);

    /* -------------------------------- Preloading ------------------------------- */

    useEffect(() => {
        const start = Math.max(
            0,
            currentPage - PRELOAD_RADIUS
        );

        const end = Math.min(
            totalPages - 1,
            currentPage + PRELOAD_RADIUS
        );

        for (let i = start; i <= end; i++) {
            const url = pages[i]?.imageUrl;

            if (!url) continue;

            const img = new window.Image();
            img.decoding = "async";
            img.src = url;
        }
    }, [currentPage, pages, totalPages]);

    useEffect(() => {
        if (!showThumbnails) return;

        thumbsRef.current
            ?.querySelector<HTMLElement>(
                '[data-thumb-active="true"]'
            )
            ?.scrollIntoView({
                inline: "center",
                block: "nearest",
            });
    }, [showThumbnails, currentPage]);

    /* ------------------- Centre a closed cover in landscape ------------------- */

    const [pageWidth, setPageWidth] = useState(0);

    useEffect(() => {
        const measure = () => {
            const width = bookRef.current?.rect?.pageWidth;

            if (width) {
                setPageWidth(width);
            }
        };

        measure();

        let timer: ReturnType<typeof setTimeout> | null = null;

        const onResize = () => {
            measure();

            if (timer) {
                clearTimeout(timer);
            }

            timer = setTimeout(measure, 300);
        };

        window.addEventListener("resize", onResize);

        return () => {
            window.removeEventListener("resize", onResize);

            if (timer) {
                clearTimeout(timer);
            }
        };
    }, [ready, orientation, currentPage]);

    /* ------------------------------- Derived state ------------------------------ */

    const isCoverPage =
        totalPages > 1 &&
        (currentPage === 0 ||
            currentPage === totalPages - 1);

    const isPaddingSpread =
        hasPaddingPage &&
        orientation === "landscape" &&
        currentPage === totalPages - 2;

    const visiblePageCount =
        orientation === "landscape" &&
            !isCoverPage &&
            !isPaddingSpread
            ? 2
            : 1;

    const shownPage = scrubValue ?? currentPage;

    const displayedFirstPage = totalPages
        ? Math.min(shownPage + 1, totalPages)
        : 0;

    const displayedLastPage =
        scrubValue !== null
            ? displayedFirstPage
            : Math.min(
                currentPage + visiblePageCount,
                totalPages
            );

    const progressValue =
        totalPages > 1
            ? Math.min(shownPage, totalPages - 1)
            : 0;

    const progressPercentage =
        totalPages > 1
            ? (progressValue / (totalPages - 1)) * 100
            : 0;

    const isActiveThumb = (index: number) =>
        index >= currentPage &&
        index < currentPage + visiblePageCount;

    const atFrontCover =
        orientation === "landscape" &&
        currentPage === 0;

    const atBackCover =
        orientation === "landscape" &&
        totalPages > 1 &&
        currentPage === totalPages - 1;

    const bookShiftX = atFrontCover
        ? -pageWidth / 2
        : atBackCover
            ? pageWidth / 2
            : 0;

    const showToolbar =
        controlsVisible || showThumbnails;

    /* ---------------------------------- Render ---------------------------------- */

    return (
        <main
            ref={readerRef}
            data-orientation={orientation}
            onPointerMove={pokeControls}
            onPointerDown={pokeControls}
            className="mag-root relative h-[100svh] w-full overflow-hidden text-white"
        >
            <style>{READER_CSS}</style>

            {/* Panel */}
            <section
                aria-label={`${title} reader`}
                onPointerMove={handlePanelPointerMove}
                onClick={() =>
                    showThumbnails && setShowThumbnails(false)
                }
                className="mag-panel"
            >
                {/* Book */}
                <div className="mag-stage">
                    {totalPages > 0 &&
                        effectivePageRatio !== null ? (
                        <div
                            ref={zoomLayerRef}
                            className="h-full w-full"
                            style={{
                                transform: `scale(${zoom})`,
                                transformOrigin: "50% 50%",
                                transition:
                                    "transform 220ms ease, transform-origin 140ms linear",
                            }}
                        >
                            <div
                                className="h-full w-full"
                                style={{
                                    transform: `translateX(${bookShiftX}px)`,
                                    transition:
                                        "transform 700ms cubic-bezier(.4,0,.2,1)",
                                }}
                            >
                                <div
                                    className="mag-open h-full w-full"
                                    data-ready={ready}
                                >
                                    <FlipbookStage
                                        title={title}
                                        pages={pages}
                                        ratio={effectivePageRatio}
                                        bookRef={bookRef}
                                        onReady={handleReady}
                                        onPageChange={handlePageChange}
                                        onOrientationChange={
                                            handleOrientationChange
                                        }
                                    />
                                </div>
                            </div>
                        </div>
                    ) : totalPages === 0 ? (
                        <p className="flex h-full items-center justify-center text-sm text-white/60">
                            No pages are available.
                        </p>
                    ) : null}
                </div>

                {/* Loading spinner */}
                {!ready && totalPages > 0 && (
                    <div
                        role="status"
                        aria-label="Opening magazine"
                        className="absolute inset-0 flex items-center justify-center"
                    >
                        <span className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-white/80" />
                    </div>
                )}

                {/* Previous */}
                <button
                    type="button"
                    onClick={previousPage}
                    aria-label="Previous page"
                    title="Previous page"
                    className={`mag-arrow absolute left-[8.5px] top-1/2 z-20 hidden h-[72px] w-[48px] -translate-y-1/2 items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:flex ${currentPage <= 0
                            ? "pointer-events-none opacity-0"
                            : ""
                        }`}
                >
                    <BigChevron dir="left" />
                </button>

                {/* Next */}
                <button
                    type="button"
                    onClick={nextPage}
                    aria-label="Next page"
                    title="Next page"
                    className={`mag-arrow absolute right-[8.5px] top-1/2 z-20 hidden h-[72px] w-[48px] -translate-y-1/2 items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:flex ${currentPage >= totalPages - 1
                            ? "pointer-events-none opacity-0"
                            : ""
                        }`}
                >
                    <BigChevron dir="right" />
                </button>

                {/* Thumbnail tray */}
                {showThumbnails && (
                    <div
                        onClick={(event) =>
                            event.stopPropagation()
                        }
                        className="absolute inset-x-3 bottom-[76px] z-30 rounded-2xl bg-[#1b2029]/90 px-4 py-4 shadow-2xl ring-1 ring-white/10 backdrop-blur-xl"
                    >
                        <div
                            ref={thumbsRef}
                            className="mx-auto flex max-w-[1500px] items-center gap-3 overflow-x-auto pb-2"
                        >
                            {pages.map((page, index) => {
                                const active =
                                    isActiveThumb(index);

                                return (
                                    <button
                                        key={page.pageNumber}
                                        type="button"
                                        onClick={() =>
                                            goToPage(index)
                                        }
                                        aria-label={`Go to page ${index + 1}`}
                                        aria-current={
                                            active
                                                ? "page"
                                                : undefined
                                        }
                                        data-thumb-active={active}
                                        className={`relative h-28 w-20 shrink-0 overflow-hidden bg-white shadow-md transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:h-36 sm:w-28 ${active
                                                ? "ring-2 ring-white"
                                                : "opacity-70 ring-1 ring-white/15 hover:opacity-100"
                                            }`}
                                    >
                                        <Image
                                            src={page.imageUrl}
                                            alt=""
                                            fill
                                            unoptimized
                                            loading="lazy"
                                            sizes="112px"
                                            className="object-contain"
                                        />

                                        <span className="absolute inset-x-0 bottom-0 bg-black/65 py-0.5 text-center text-[10px] tabular-nums text-white">
                                            {index + 1}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Toast */}
                <div
                    role="status"
                    aria-live="polite"
                    className={`pointer-events-none absolute left-1/2 top-4 z-50 -translate-x-1/2 rounded-full bg-black/70 px-4 py-2 text-sm text-white shadow-lg backdrop-blur transition-all duration-300 ${toast
                            ? "translate-y-0 opacity-100"
                            : "-translate-y-2 opacity-0"
                        }`}
                >
                    {toast}
                </div>

                {/* Toolbar */}
                <div
                    className={`absolute inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-3 transition-all duration-300 ${showToolbar
                            ? "pointer-events-none translate-y-0 opacity-100"
                            : "pointer-events-none translate-y-3 opacity-0"
                        }`}
                >
                    <footer
                        onClick={(event) =>
                            event.stopPropagation()
                        }
                        onPointerEnter={() => {
                            toolbarHoverRef.current = true;
                            pokeControls();
                        }}
                        onPointerLeave={() => {
                            toolbarHoverRef.current = false;
                            pokeControls();
                        }}
                        className={`flex w-full max-w-3xl items-center gap-2 rounded-2xl bg-[#1b2029]/85 px-2 py-2 shadow-2xl ring-1 ring-white/10 backdrop-blur-xl sm:gap-3 sm:px-3 ${showToolbar ? "pointer-events-auto" : ""
                            }`}
                    >
                        {/* Mobile previous */}
                        <IconButton
                            label="Previous page"
                            onClick={previousPage}
                            disabled={currentPage <= 0}
                            className="sm:hidden"
                        >
                            <ChevronLeft />
                        </IconButton>

                        {/* Page counter */}
                        <div
                            className="min-w-[68px] text-center text-sm font-medium tabular-nums text-white"
                            aria-live="polite"
                        >
                            {displayedFirstPage}
                            {displayedLastPage >
                                displayedFirstPage
                                ? ` - ${displayedLastPage}`
                                : ""}
                            <span className="text-white/50">
                                {" "}
                                / {totalPages}
                            </span>
                        </div>

                        {/* Reading progress */}
                        <input
                            type="range"
                            min={0}
                            max={Math.max(totalPages - 1, 0)}
                            step={1}
                            value={progressValue}
                            onChange={(event) =>
                                setScrubValue(
                                    Number(event.target.value)
                                )
                            }
                            onPointerUp={commitScrub}
                            onTouchEnd={commitScrub}
                            onKeyUp={commitScrub}
                            disabled={totalPages <= 1}
                            aria-label="Reading progress"
                            className="mag-range min-w-0 flex-1"
                            style={
                                {
                                    "--p": `${progressPercentage}%`,
                                } as React.CSSProperties
                            }
                        />

                        {/* Mobile next */}
                        <IconButton
                            label="Next page"
                            onClick={nextPage}
                            disabled={
                                currentPage >= totalPages - 1
                            }
                            className="sm:hidden"
                        >
                            <ChevronRight />
                        </IconButton>

                        {/* Zoom */}
                        <div className="hidden items-center sm:flex">
                            <IconButton
                                label="Zoom out"
                                onClick={() =>
                                    changeZoom(-ZOOM_STEP)
                                }
                                disabled={zoom <= MIN_ZOOM}
                            >
                                <MinusIcon />
                            </IconButton>

                            <button
                                type="button"
                                onClick={resetZoom}
                                title="Reset zoom"
                                className="min-w-11 rounded-md px-1 text-xs tabular-nums text-white/70 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                            >
                                {Math.round(zoom * 100)}%
                            </button>

                            <IconButton
                                label="Zoom in"
                                onClick={() =>
                                    changeZoom(ZOOM_STEP)
                                }
                                disabled={zoom >= MAX_ZOOM}
                            >
                                <PlusIcon />
                            </IconButton>
                        </div>

                        <span className="hidden h-5 w-px bg-white/15 sm:block" />

                        {/* Thumbnails */}
                        <IconButton
                            label="Page thumbnails (T)"
                            onClick={() =>
                                setShowThumbnails(
                                    (value) => !value
                                )
                            }
                            active={showThumbnails}
                        >
                            <GridIcon />
                        </IconButton>

                        {/* Share */}
                        <IconButton
                            label="Share"
                            onClick={shareMagazine}
                        >
                            <ShareIcon />
                        </IconButton>

                        {/* Fullscreen: always available; unsupported browsers
                            receive a message when the user clicks it. */}
                        <IconButton
                            label={
                                isFullscreen
                                    ? "Exit fullscreen"
                                    : "Fullscreen (F)"
                            }
                            onClick={toggleFullscreen}
                        >
                            {isFullscreen ? (
                                <CompressIcon />
                            ) : (
                                <ExpandIcon />
                            )}
                        </IconButton>
                    </footer>
                </div>
            </section>

            {/* Close */}
            <button
                type="button"
                onClick={handleClose}
                aria-label="Close"
                title="Close"
                className="absolute z-50 flex h-10 w-10 items-center justify-center text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                style={{
                    top: "max(2px, calc(var(--mag-t) - 37px))",
                    right: "max(2px, calc(var(--mag-r) - 37px))",
                }}
            >
                <svg
                    width="10"
                    height="10"
                    viewBox="0 0 10 10"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    aria-hidden="true"
                >
                    <path d="M.7.7l8.6 8.6M9.3.7.7 9.3" />
                </svg>
            </button>
        </main>
    );
}
