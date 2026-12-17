
"use client";

import { useEffect, useMemo, useState } from "react";
import type { PointerEvent, FormEvent } from "react";
import { useRouter } from "next/navigation";

import Sidebar from "./Sidebar";
import type {
    DashboardClientProps,
    Magazine,
    MagazineApiResponse,
} from "./dashboard.types";
import {
    ICONS,
    statusStyles,
    statusColors,
    statusProgress,
    SAMPLE_MONTHS,
    SAMPLE_SERIES,
    SAMPLE_COUNTRIES,
    SAMPLE_HOTSPOTS,
    SAMPLE_REFERRERS,
    LAND,
} from "./dashboard-config";

function Icon({
    name,
    className = "h-[18px] w-[18px]",
}: {
    name: keyof typeof ICONS;
    className?: string;
}) {
    const LucideIcon = ICONS[name];

    return (
        <LucideIcon
            className={className}
            size="1em"
            strokeWidth={1.8}
            aria-hidden="true"
        />
    );
}

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

function formatDate(date: string) {
    return new Date(date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
}

function compact(value: number) {
    return new Intl.NumberFormat("en-US", {
        notation: "compact",
        maximumFractionDigits: 1,
    }).format(value);
}

function smoothPath(points: [number, number][]) {
    if (points.length < 2) return "";

    let d = `M ${points[0][0]} ${points[0][1]}`;

    for (let i = 0; i < points.length - 1; i++) {
        const p0 = points[i - 1] ?? points[i];
        const p1 = points[i];
        const p2 = points[i + 1];
        const p3 = points[i + 2] ?? p2;

        const c1x = p1[0] + (p2[0] - p0[0]) / 6;
        const c1y = p1[1] + (p2[1] - p0[1]) / 6;
        const c2x = p2[0] - (p3[0] - p1[0]) / 6;
        const c2y = p2[1] - (p3[1] - p1[1]) / 6;

        d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2[0]} ${p2[1]}`;
    }

    return d;
}

/* -------------------------------------------------------------------------- */
/*  Small components                                                          */
/* -------------------------------------------------------------------------- */

function SampleBadge() {
    return (
        <span className="rounded-full bg-[#F5F5F2] px-2.5 py-1 text-[10px] font-medium text-[#858585]">
            Sample data
        </span>
    );
}

function Cover({
    magazine,
    apiUrl,
}: {
    magazine: Magazine;
    apiUrl: string;
}) {
    const [imageError, setImageError] = useState(false);

    let imageUrl = "";

    try {
        imageUrl = magazine.coverImageUrl
            ? new URL(magazine.coverImageUrl, apiUrl).toString()
            : "";
    } catch {
        imageUrl = "";
    }

    return (
        <div className="book-stage">
            <div className="book-shadow" />

            <div className="book">
                <div className="book-pages" />
                <div className="book-spine" />

                <div className="book-cover">
                    {imageUrl && !imageError ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={imageUrl}
                            alt={`${magazine.title} cover`}
                            className="h-full w-full object-cover"
                            onError={() => setImageError(true)}
                        />
                    ) : (
                        <div className="flex h-full flex-col justify-between bg-[#171717] p-4 text-white">
                            <span className="text-[8px] tracking-[.3em] text-[#DFAC17]">
                                EVOLUTION
                            </span>

                            <div>
                                <div className="mb-3 h-[2px] w-8 bg-[#DFAC17]" />
                                <h3 className="font-serif text-xl leading-tight">
                                    {magazine.title}
                                </h3>
                            </div>

                            <span className="text-[8px] tracking-[.25em] text-white/50">
                                DIGITAL EDITION
                            </span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

/* Area chart with amber tooltip bubble (reference 2) */
function ReadsChart({
    data,
    labels,
}: {
    data: number[];
    labels: string[];
}) {
    const W = 600;
    const H = 220;
    const padX = 14;
    const top = 38;
    const bottom = 30;

    const [active, setActive] = useState(data.length - 4);

    const max = Math.max(...data) * 1.08;

    const points = data.map((value, i): [number, number] => [
        padX + (i * (W - padX * 2)) / (data.length - 1),
        top + (1 - value / max) * (H - top - bottom),
    ]);

    const line = smoothPath(points);
    const area = `${line} L ${points[points.length - 1][0]} ${H - bottom} L ${points[0][0]} ${H - bottom} Z`;

    const safeActive = Math.min(active, data.length - 1);
    const [ax, ay] = points[safeActive];
    const bubbleX = Math.min(Math.max(ax, 42), W - 42);

    function onMove(event: PointerEvent<SVGSVGElement>) {
        const rect = event.currentTarget.getBoundingClientRect();
        if (!rect.width) return;

        const x = ((event.clientX - rect.left) / rect.width) * W;
        const ratio = (x - padX) / (W - padX * 2);
        const index = Math.round(ratio * (data.length - 1));

        setActive(Math.min(Math.max(index, 0), data.length - 1));
    }

    return (
        <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full touch-none"
            onPointerMove={onMove}
            role="img"
            aria-label="Reads over the last 12 months"
        >
            <defs>
                <linearGradient id="reads-area" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#DFAC17" stopOpacity=".28" />
                    <stop offset="100%" stopColor="#DFAC17" stopOpacity="0" />
                </linearGradient>
            </defs>

            {[0.25, 0.5, 0.75].map((g) => (
                <line
                    key={g}
                    x1={padX}
                    x2={W - padX}
                    y1={top + g * (H - top - bottom)}
                    y2={top + g * (H - top - bottom)}
                    stroke="#E8E3D8"
                    strokeDasharray="3 5"
                />
            ))}

            <path d={area} fill="url(#reads-area)" />
            <path
                d={line}
                fill="none"
                stroke="#171717"
                strokeWidth={2}
                strokeLinecap="round"
            />

            <line
                x1={ax}
                x2={ax}
                y1={ay}
                y2={H - bottom}
                stroke="#171717"
                strokeOpacity=".35"
                strokeDasharray="3 4"
            />

            {points.map(([x, y], i) => (
                <circle
                    key={labels[i]}
                    cx={x}
                    cy={y}
                    r={i === safeActive ? 5 : 3}
                    fill={i === safeActive ? "#DFAC17" : "#171717"}
                    stroke="#fff"
                    strokeWidth={i === safeActive ? 2 : 0}
                />
            ))}

            <g transform={`translate(${bubbleX - 34}, ${Math.max(ay - 40, 2)})`}>
                <rect width={68} height={24} rx={12} fill="#DFAC17" />
                <text
                    x={34}
                    y={16}
                    textAnchor="middle"
                    fontSize={12}
                    fontWeight={600}
                    fill="#171717"
                >
                    {compact(data[safeActive])}
                </text>
            </g>

            {labels.map((label, i) => (
                <text
                    key={label}
                    x={points[i][0]}
                    y={H - 8}
                    textAnchor="middle"
                    fontSize={11}
                    fill={i === safeActive ? "#171717" : "#858585"}
                    fontWeight={i === safeActive ? 600 : 400}
                >
                    {label}
                </text>
            ))}
        </svg>
    );
}

/* Dotted world map with pulsing hotspots (reference 1 hero) */
function WorldMap({
    onHover,
}: {
    onHover: (hotspot: (typeof SAMPLE_HOTSPOTS)[number] | null) => void;
}) {
    const maxViews = Math.max(...SAMPLE_HOTSPOTS.map((h) => h.views));

    return (
        <svg
            viewBox="0 0 360 160"
            className="h-full w-full"
            preserveAspectRatio="xMidYMid slice"
            role="img"
            aria-label="World map of reader locations"
        >
            <defs>
                <pattern
                    id="wm-dots"
                    width="3.4"
                    height="3.4"
                    patternUnits="userSpaceOnUse"
                >
                    <circle cx="1.7" cy="1.7" r=".85" fill="#E9C25A" fillOpacity=".5" />
                </pattern>

                <mask id="wm-land">
                    <g fill="white">
                        {LAND.map((points) => (
                            <polygon key={points.slice(0, 18)} points={points} />
                        ))}
                    </g>
                </mask>
            </defs>

            <rect width="360" height="160" fill="url(#wm-dots)" mask="url(#wm-land)" />

            {SAMPLE_HOTSPOTS.map((spot) => {
                const radius = 2.2 + (spot.views / maxViews) * 4.5;

                return (
                    <g
                        key={spot.name}
                        onPointerEnter={() => onHover(spot)}
                        onPointerLeave={() => onHover(null)}
                        className="cursor-pointer"
                    >
                        <circle cx={spot.x} cy={spot.y} r={radius} fill="#DFAC17" fillOpacity=".25">
                            <animate
                                attributeName="r"
                                values={`${radius};${radius * 2.4};${radius}`}
                                dur="3.2s"
                                repeatCount="indefinite"
                            />
                            <animate
                                attributeName="fill-opacity"
                                values=".35;0;.35"
                                dur="3.2s"
                                repeatCount="indefinite"
                            />
                        </circle>

                        <circle cx={spot.x} cy={spot.y} r={radius * 0.55} fill="#FFC933" />
                        <circle cx={spot.x} cy={spot.y} r={radius * 1.6} fill="transparent" />
                    </g>
                );
            })}
        </svg>
    );
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

const cardBase = "depth-panel rounded-[24px] bg-white p-5 sm:p-6";

export default function DashboardClient({
    initialMagazines,
    initialError,
    apiUrl,
}: DashboardClientProps) {
    const router = useRouter();

    const [magazines, setMagazines] = useState(initialMagazines);
    const [error, setError] = useState(initialError);

    const [showCreate, setShowCreate] = useState(false);
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");

    const [selectedPdf, setSelectedPdf] = useState<File | null>(null);
    const [uploadingId, setUploadingId] = useState<string | null>(null);
    const [publishingId, setPublishingId] = useState<string | null>(null);

    const [creating, setCreating] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const [mobileMenu, setMobileMenu] = useState(false);

    const [query, setQuery] = useState("");
    const [metric, setMetric] = useState<"views" | "unique">("views");
    const [hotspot, setHotspot] = useState<
        (typeof SAMPLE_HOTSPOTS)[number] | null
    >(null);
    const [greeting, setGreeting] = useState("Welcome back");

    // Greeting is set after mount so server and client markup match.
    useEffect(() => {
        const hour = new Date().getHours();
        setGreeting(
            hour < 12
                ? "Good morning"
                : hour < 18
                    ? "Good afternoon"
                    : "Good evening",
        );
    }, []);

    // Interactive 3D card movement.
    function handle3DTilt(event: PointerEvent<HTMLElement>, intensity = 7) {
        if (
            event.pointerType === "touch" ||
            window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ) {
            return;
        }

        const element = event.currentTarget;
        const rect = element.getBoundingClientRect();

        if (!rect.width || !rect.height) return;

        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;

        const rotateY = (x - 0.5) * intensity * 2;
        const rotateX = (0.5 - y) * intensity * 2;

        element.style.setProperty("--rotate-x", `${rotateX}deg`);
        element.style.setProperty("--rotate-y", `${rotateY}deg`);
        element.style.setProperty("--pointer-x", `${x * 100}%`);
        element.style.setProperty("--pointer-y", `${y * 100}%`);
    }

    function reset3DTilt(event: PointerEvent<HTMLElement>) {
        const element = event.currentTarget;

        element.style.setProperty("--rotate-x", "0deg");
        element.style.setProperty("--rotate-y", "0deg");
        element.style.setProperty("--pointer-x", "50%");
        element.style.setProperty("--pointer-y", "50%");
    }

    /* Real counts derived from the magazines list */
    const counts = useMemo(() => {
        const base: Record<Magazine["status"], number> = {
            published: 0,
            ready: 0,
            processing: 0,
            draft: 0,
            failed: 0,
        };

        magazines.forEach((m) => {
            base[m.status] += 1;
        });

        return base;
    }, [magazines]);

    const donutSegments = useMemo(() => {
        const total = magazines.length;
        if (!total) return [];

        const order: Magazine["status"][] = [
            "published",
            "ready",
            "processing",
            "draft",
            "failed",
        ];

        let offset = 0;

        return order
            .filter((status) => counts[status] > 0)
            .map((status) => {
                const length = (counts[status] / total) * 100;
                const segment = {
                    status,
                    length: Math.max(length - 1.2, 0.5),
                    offset,
                };
                offset += length;
                return segment;
            });
    }, [counts, magazines.length]);

    const recentMagazines = useMemo(
        () =>
            [...magazines].sort(
                (a, b) =>
                    new Date(b.createdAt).getTime() -
                    new Date(a.createdAt).getTime(),
            ),
        [magazines],
    );

    const visibleMagazines = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return recentMagazines;

        return recentMagazines.filter(
            (m) =>
                m.title.toLowerCase().includes(q) ||
                (m.description ?? "").toLowerCase().includes(q),
        );
    }, [recentMagazines, query]);

    const nextEdition = magazines.find(

        (m) =>
            m.status === "draft" ||
            m.status === "ready" ||
            m.status === "processing",
    );

    /* Sample analytics numbers */
    const series = SAMPLE_SERIES[metric];
    const seriesTotal = series.reduce((sum, v) => sum + v, 0);
    const seriesDelta =
        ((series[series.length - 1] - series[series.length - 2]) /
            series[series.length - 2]) *
        100;

    async function refreshMagazines() {
        setRefreshing(true);

        try {
            const response = await fetch("/api/magazines", {
                cache: "no-store",
            });

            const result = await response.json();

            if (response.ok && result.success) {
                setMagazines(result.data ?? []);
            }
        } catch {
            setError("Unable to refresh publications.");
        } finally {
            setRefreshing(false);
        }
    }


    function updateMagazine(updatedMagazine: Magazine) {
        setMagazines((current) =>
            current.map((magazine) =>
                magazine._id === updatedMagazine._id
                    ? updatedMagazine
                    : magazine,
            ),
        );
    }

    async function uploadPdf(magazineId: string, file: File) {
        if (
            file.type !== "application/pdf" ||
            !file.name.toLowerCase().endsWith(".pdf")
        ) {
            setError("Please select a valid PDF file.");
            return false;
        }

        if (file.size === 0) {
            setError("The selected PDF is empty.");
            return false;
        }

        if (file.size > 20 * 1024 * 1024) {
            setError("PDF files cannot exceed 20 MB.");
            return false;
        }

        setUploadingId(magazineId);
        setError("");

        try {
            const formData = new FormData();
            formData.append("file", file);

            const response = await fetch(
                `/api/magazines/${encodeURIComponent(magazineId)}/upload`,
                {
                    method: "POST",
                    body: formData,
                },
            );

            const result: MagazineApiResponse = await response.json();

            if (!response.ok || !result.success || !result.data) {
                setError(result.message ?? "Unable to upload the PDF.");
                return false;
            }

            updateMagazine(result.data);
            return true;
        } catch {
            setError("Unable to connect to the upload service.");
            return false;
        } finally {
            setUploadingId(null);
        }
    }

    async function changePublicationStatus(
        magazine: Magazine,
        action: "publish" | "unpublish",
    ) {
        setPublishingId(magazine._id);
        setError("");

        try {
            const response = await fetch(
                `/api/magazines/${encodeURIComponent(magazine._id)}/${action}`,
                {
                    method: "POST",
                },
            );

            const result: MagazineApiResponse = await response.json();

            if (!response.ok || !result.success || !result.data) {
                setError(
                    result.message ??
                    `Unable to ${action} this publication.`,
                );
                return;
            }

            updateMagazine(result.data);
            router.refresh();
        } catch {
            setError(`Unable to ${action} this publication.`);
        } finally {
            setPublishingId(null);
        }
    }



    async function createMagazine(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (selectedPdf) {
            if (
                selectedPdf.type !== "application/pdf" ||
                !selectedPdf.name.toLowerCase().endsWith(".pdf")
            ) {
                setError("Please select a valid PDF file.");
                return;
            }

            if (selectedPdf.size === 0) {
                setError("The selected PDF is empty.");
                return;
            }

            if (selectedPdf.size > 20 * 1024 * 1024) {
                setError("PDF files cannot exceed 20 MB.");
                return;
            }
        }

        setCreating(true);
        setError("");

        try {
            const response = await fetch("/api/magazines", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    title: title.trim(),
                    description: description.trim(),
                }),
            });

            const result: MagazineApiResponse = await response.json();

            if (!response.ok || !result.success || !result.data) {
                setError(result.message ?? "Unable to create magazine.");
                return;
            }

            const createdMagazine = result.data;

            setMagazines((current) => [
                createdMagazine,
                ...current.filter(
                    (magazine) => magazine._id !== createdMagazine._id,
                ),
            ]);

            const pdfToUpload = selectedPdf;

            setTitle("");
            setDescription("");
            setSelectedPdf(null);
            setShowCreate(false);

            if (pdfToUpload) {
                await uploadPdf(createdMagazine._id, pdfToUpload);
            }

            await refreshMagazines();
            router.refresh();
        } catch {
            setError("Unable to connect to the magazine service.");
        } finally {
            setCreating(false);
        }
    }


    async function logout() {
        setLoggingOut(true);

        try {
            await fetch("/api/auth/logout", {
                method: "POST",
            });

            router.replace("/login");
            router.refresh();
        } finally {
            setLoggingOut(false);
        }
    }

    return (
        <div className="min-h-screen bg-[#E4E3DF] text-[#333333] sm:p-4 lg:p-5">
            <style jsx global>{`
                @keyframes fade-up {
                    from {
                        opacity: 0;
                        transform: translate3d(0, 20px, 0);
                    }
                    to {
                        opacity: 1;
                        transform: translate3d(0, 0, 0);
                    }
                }

                @keyframes float-book {
                    0%, 100% {
                        transform: translateY(0) rotateY(-18deg) rotateX(2deg);
                    }
                    50% {
                        transform: translateY(-12px) rotateY(-12deg) rotateX(0deg);
                    }
                }

                @keyframes ambient-glow {
                    0%, 100% {
                        opacity: .35;
                        transform: scale(1);
                    }
                    50% {
                        opacity: .65;
                        transform: scale(1.12);
                    }
                }

                @keyframes book-shadow {
                    0%, 100% {
                        transform: scale(1);
                        opacity: .6;
                    }
                    50% {
                        transform: scale(.78);
                        opacity: .35;
                    }
                }

                @keyframes modal-enter {
                    from {
                        opacity: 0;
                        transform: perspective(1000px) translateY(25px) rotateX(-7deg) scale(.96);
                    }
                    to {
                        opacity: 1;
                        transform: perspective(1000px) translateY(0) rotateX(0) scale(1);
                    }
                }

                @keyframes live-ping {
                    0% {
                        transform: scale(1);
                        opacity: .7;
                    }
                    100% {
                        transform: scale(2.6);
                        opacity: 0;
                    }
                }

                /* One page-load reveal for the whole bento grid */
                .bento-enter > * {
                    animation: fade-up .6s cubic-bezier(.2,.7,.2,1) both;
                }
                .bento-enter > *:nth-child(2) { animation-delay: .06s; }
                .bento-enter > *:nth-child(3) { animation-delay: .12s; }
                .bento-enter > *:nth-child(4) { animation-delay: .18s; }
                .bento-enter > *:nth-child(5) { animation-delay: .22s; }
                .bento-enter > *:nth-child(n+6) { animation-delay: .28s; }

                /* Panels */
                .depth-panel {
                    box-shadow: 0 1px 2px rgba(23,23,23,.03);
                    transition: box-shadow .3s ease;
                }

                .depth-panel:hover {
                    box-shadow: 0 14px 34px rgba(23,23,23,.07);
                }

                /* Map hero */
                .map-hero {
                    background:
                        radial-gradient(circle at 78% 12%, rgba(223,172,23,.28), transparent 42%),
                        radial-gradient(circle at 10% 100%, rgba(223,172,23,.14), transparent 45%),
                        #131211;
                    box-shadow:
                        inset 0 0 0 1px rgba(223,172,23,.28),
                        0 24px 50px rgba(23,23,23,.18);
                }

                .glass-chip {
                    background: rgba(255,255,255,.06);
                    border: 1px solid rgba(255,255,255,.12);
                    backdrop-filter: blur(10px);
                }

                /* Promo card */
                .promo-card {
                    background:
                        radial-gradient(circle at 15% 8%, rgba(190,214,245,.85), transparent 48%),
                        linear-gradient(170deg, #EEF1F6 0%, #F7EBCB 52%, #F6D676 100%);
                }

                .glass-panel {
                    background: rgba(255,255,255,.55);
                    border: 1px solid rgba(255,255,255,.7);
                    backdrop-filter: blur(14px);
                }

                /* Live indicator */
                .live-dot::after {
                    content: "";
                    position: absolute;
                    inset: 0;
                    border-radius: 9999px;
                    background: #22A06B;
                    animation: live-ping 1.8s ease-out infinite;
                }

                /* Floating hero book */
                .hero-book-stage {
                    position: relative;
                    width: 180px;
                    height: 190px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    perspective: 1000px;
                    transform-style: preserve-3d;
                }

                .hero-book-glow {
                    position: absolute;
                    width: 150px;
                    height: 150px;
                    border-radius: 50%;
                    background: rgba(223,172,23,.3);
                    filter: blur(40px);
                    animation: ambient-glow 5s ease-in-out infinite;
                }

                .hero-book-shadow {
                    position: absolute;
                    bottom: 5px;
                    width: 125px;
                    height: 15px;
                    border-radius: 50%;
                    background: rgba(23,23,23,.3);
                    filter: blur(12px);
                    animation: book-shadow 4s ease-in-out infinite;
                }

                .hero-book {
                    position: relative;
                    width: 112px;
                    height: 155px;
                    transform-style: preserve-3d;
                    animation: float-book 6s ease-in-out infinite;
                    filter: drop-shadow(12px 16px 10px rgba(23,23,23,.2));
                    transition: filter .5s ease;
                }

                .hero-book-stage:hover .hero-book {
                    animation-play-state: paused;
                    transform: rotateY(-5deg) rotateX(3deg) translateY(-12px) scale(1.08);
                    filter: drop-shadow(20px 22px 15px rgba(23,23,23,.25));
                }

                .hero-book-cover {
                    position: absolute;
                    inset: 0;
                    overflow: hidden;
                    border-radius: 2px 4px 4px 2px;
                    transform: translateZ(7px);
                    background: #171717;
                    backface-visibility: hidden;
                }

                .hero-book-cover::after {
                    content: "";
                    position: absolute;
                    inset: 0;
                    pointer-events: none;
                    background: linear-gradient(
                        115deg,
                        rgba(255,255,255,.17),
                        transparent 30%,
                        transparent 72%,
                        rgba(0,0,0,.16)
                    );
                }

                .hero-book-spine {
                    position: absolute;
                    top: 0;
                    bottom: 0;
                    left: -7px;
                    width: 8px;
                    background: linear-gradient(90deg,#090909,#666,#171717);
                    transform: rotateY(-90deg) translateZ(4px);
                    transform-origin: right;
                }

                .hero-book-pages {
                    position: absolute;
                    top: 3px;
                    right: -7px;
                    width: 8px;
                    height: calc(100% - 6px);
                    background: repeating-linear-gradient(
                        to bottom,
                        #fff 0,
                        #fff 2px,
                        #d6d2c9 3px,
                        #fff 4px
                    );
                }

                /* Library books */
                .book-stage {
                    height: 235px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    perspective: 1100px;
                    position: relative;
                    overflow: hidden;
                    transform-style: preserve-3d;
                }

                .book {
                    position: relative;
                    width: 145px;
                    height: 190px;
                    transform-style: preserve-3d;
                    transform: rotateY(-17deg);
                    transition:
                        transform .7s cubic-bezier(.2,.7,.2,1),
                        filter .7s ease;
                    filter: drop-shadow(10px 13px 9px rgba(23,23,23,.16));
                }

                .book-cover {
                    position: absolute;
                    inset: 0;
                    overflow: hidden;
                    border-radius: 2px 4px 4px 2px;
                    transform: translateZ(7px);
                    background: white;
                    backface-visibility: hidden;
                }

                .book-cover::after {
                    content: "";
                    position: absolute;
                    inset: 0;
                    pointer-events: none;
                    background: linear-gradient(
                        115deg,
                        rgba(255,255,255,.15),
                        transparent 28%,
                        transparent 75%,
                        rgba(0,0,0,.12)
                    );
                }

                .book-spine {
                    position: absolute;
                    top: 0;
                    bottom: 0;
                    left: -7px;
                    width: 8px;
                    background: linear-gradient(90deg,#171717,#555,#171717);
                    transform: rotateY(-90deg) translateZ(4px);
                    transform-origin: right;
                }

                .book-pages {
                    position: absolute;
                    top: 3px;
                    right: -7px;
                    width: 8px;
                    height: calc(100% - 6px);
                    background: repeating-linear-gradient(
                        to bottom,
                        #fff 0,
                        #fff 2px,
                        #ddd 3px,
                        #fff 4px
                    );
                }

                .book-shadow {
                    position: absolute;
                    bottom: 5px;
                    width: 125px;
                    height: 15px;
                    border-radius: 50%;
                    background: rgba(23,23,23,.2);
                    filter: blur(12px);
                    transition: transform .6s ease, opacity .6s ease;
                }

                .book-card {
                    --rotate-x: 0deg;
                    --rotate-y: 0deg;
                    --pointer-x: 50%;
                    --pointer-y: 50%;
                    position: relative;
                    transform-style: preserve-3d;
                    transition:
                        transform .35s ease,
                        box-shadow .35s ease;
                    will-change: transform;
                }

                .book-card:hover {
                    transform:
                        perspective(1200px)
                        rotateX(var(--rotate-x, 0deg))
                        rotateY(var(--rotate-y, 0deg))
                        translateY(-6px);
                    box-shadow: 0 24px 55px rgba(23,23,23,.12);
                }

                .book-card:hover .book {
                    transform: rotateY(-5deg) rotateX(2deg) translateY(-9px) scale(1.06);
                }

                .book-card:hover .book-shadow {
                    transform: scale(1.2);
                    opacity: .7;
                }

                .book-card::after {
                    content: "";
                    position: absolute;
                    inset: 0;
                    border-radius: inherit;
                    pointer-events: none;
                    opacity: 0;
                    background: radial-gradient(
                        circle at var(--pointer-x) var(--pointer-y),
                        rgba(223,172,23,.12),
                        transparent 48%
                    );
                    transition: opacity .3s ease;
                }

                .book-card:hover::after {
                    opacity: 1;
                }

                /* Controls */
                .interactive-button {
                    transform: translateZ(0);
                    transition:
                        transform .2s ease,
                        box-shadow .2s ease,
                        background .2s ease,
                        color .2s ease;
                }

                .interactive-button:hover:not(:disabled) {
                    transform: translateY(-2px);
                }

                .interactive-button:active:not(:disabled) {
                    transform: translateY(1px) scale(.98);
                }

                .rail-button:focus-visible,
                .interactive-button:focus-visible {
                    outline: 2px solid #DFAC17;
                    outline-offset: 2px;
                }

                /* Modal */
                .modal-panel {
                    transform-style: preserve-3d;
                    animation: modal-enter .45s cubic-bezier(.2,.7,.2,1) both;
                }

                /* Scrollbars */
                .dashboard-scroll::-webkit-scrollbar {
                    width: 6px;
                }

                .dashboard-scroll::-webkit-scrollbar-thumb {
                    background: rgba(23,23,23,.16);
                    border-radius: 10px;
                }

                .dashboard-scroll::-webkit-scrollbar-track {
                    background: transparent;
                }

                /* Accessibility */
                @media (prefers-reduced-motion: reduce) {
                    *,
                    *::before,
                    *::after {
                        scroll-behavior: auto !important;
                        animation-duration: .01ms !important;
                        animation-iteration-count: 1 !important;
                        transition-duration: .01ms !important;
                    }

                    .hero-book {
                        animation: none !important;
                        transform: rotateY(-15deg);
                    }

                    .book-card:hover {
                        transform: none;
                    }
                }
            `}</style>

            {/* APP SHELL */}

            <div className="mx-auto flex min-h-screen max-w-[1800px] bg-[#F5F5F2] sm:min-h-[calc(100vh-32px)] sm:rounded-[32px] sm:ring-1 sm:ring-white/80 lg:min-h-[calc(100vh-40px)]">

                <Sidebar
                    mobileMenu={mobileMenu}
                    onCloseMobileMenu={() => setMobileMenu(false)}
                    onLogout={logout}
                    loggingOut={loggingOut}
                />

                {/* MAIN */}

                <main className="min-w-0 flex-1 px-4 pb-10 pt-5 sm:px-6 lg:pl-2 lg:pr-8 lg:pt-7">

                    {/* TOP BAR */}

                    <header className="flex items-center gap-3">
                        <button
                            onClick={() => setMobileMenu(true)}
                            className="rail-button flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white lg:hidden"
                            aria-label="Open navigation"
                        >
                            <Icon name="menu" />
                        </button>

                        <div className="relative max-w-[560px] flex-1">
                            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#858585]">
                                <Icon name="search" className="h-4 w-4" />
                            </span>

                            <input
                                type="search"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Search publications..."
                                aria-label="Search publications"
                                className="h-11 w-full rounded-full bg-white pl-11 pr-4 text-sm outline-none ring-1 ring-transparent transition placeholder:text-[#9A9A94] focus:ring-[#DFAC17]"
                            />
                        </div>

                        <div className="ml-auto flex items-center gap-2.5">
                            <button
                                type="button"
                                className="rail-button flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#171717]"
                                aria-label="Notifications"
                                title="Notifications"
                            >
                                <Icon name="bell" />
                            </button>

                            <div
                                className="flex h-11 w-11 items-center justify-center rounded-full bg-[#DFAC17] text-sm font-semibold text-[#171717]"
                                title="Magazine Admin"
                            >
                                AD
                            </div>
                        </div>
                    </header>

                    {/* PAGE HEADER */}

                    <div className="mt-8 flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
                        <div>
                            <h1 className="font-serif text-4xl font-semibold tracking-tight text-[#171717] sm:text-5xl">
                                Dashboard Overview
                            </h1>

                            <p className="mt-2 text-sm text-[#333333]/70">
                                Here&apos;s what&apos;s happening with Evolution
                                Magazine today.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            <button
                                type="button"
                                onClick={refreshMagazines}
                                disabled={refreshing}
                                className="interactive-button flex items-center gap-2 rounded-full bg-[#E8E7E2] px-4 py-3 text-xs font-medium text-[#171717] hover:bg-[#DEDDD7] disabled:opacity-60"
                            >
                                <Icon name="refresh" className="h-4 w-4" />
                                {refreshing ? "Refreshing..." : "Refresh"}
                            </button>

                            <a
                                href="#publications"
                                className="interactive-button flex items-center gap-2 rounded-full bg-[#E8E7E2] px-4 py-3 text-xs font-medium text-[#171717] hover:bg-[#DEDDD7]"
                            >
                                <Icon name="magazine" className="h-4 w-4" />
                                View library
                            </a>

                            <button
                                type="button"
                                onClick={() => setShowCreate(true)}
                                className="interactive-button flex items-center gap-2 rounded-full bg-[#171717] px-5 py-3 text-xs font-semibold text-white hover:bg-[#2C2C2C]"
                            >
                                <Icon name="plus" className="h-4 w-4" />
                                New publication
                            </button>
                        </div>
                    </div>

                    {error && (
                        <div
                            role="alert"
                            className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700"
                        >
                            {error}
                        </div>
                    )}

                    {/* BENTO GRID */}

                    <section className="bento-enter mt-7 grid gap-4 md:grid-cols-2 xl:grid-cols-12">

                        {/* PROMO / UPLOAD */}

                        <div className="promo-card relative flex min-h-[440px] flex-col overflow-hidden rounded-[24px] p-6 xl:col-span-3 xl:row-span-2">
                            <h2 className="font-serif text-2xl font-semibold leading-tight text-[#171717]">
                                Publish your next issue
                            </h2>

                            <p className="mt-2 max-w-[220px] text-xs leading-5 text-[#333333]/75">
                                Turn a finished PDF into an interactive flipbook
                                readers can open anywhere.
                            </p>

                            <div className="flex flex-1 items-center justify-center py-4">
                                <div className="hero-book-stage">
                                    <div className="hero-book-glow" />
                                    <div className="hero-book-shadow" />

                                    <div className="hero-book">
                                        <div className="hero-book-pages" />
                                        <div className="hero-book-spine" />

                                        <div className="hero-book-cover">
                                            <div className="flex h-full flex-col justify-between border border-[#DFAC17]/40 bg-[#171717] p-3 text-white">
                                                <span className="text-[8px] tracking-[.2em] text-[#DFAC17]">
                                                    EVOLUTION
                                                </span>

                                                <div>
                                                    <div className="mb-2 h-[2px] w-6 bg-[#DFAC17]" />
                                                    <span className="font-serif text-xl leading-tight">
                                                        The art of publishing.
                                                    </span>
                                                </div>

                                                <span className="text-[7px] tracking-[.2em] text-white/60">
                                                    DIGITAL EDITION
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="glass-panel rounded-2xl p-4">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="text-[#333333]/70">
                                        In your library
                                    </span>

                                    <span className="font-semibold text-[#171717]">
                                        {magazines.length}{" "}
                                        {magazines.length === 1
                                            ? "publication"
                                            : "publications"}
                                    </span>
                                </div>

                                <div className="mt-2 flex items-center justify-between text-xs">
                                    <span className="text-[#333333]/70">
                                        Live for readers
                                    </span>

                                    <span className="font-semibold text-[#171717]">
                                        {counts.published}
                                    </span>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => setShowCreate(true)}
                                className="interactive-button mt-4 flex items-center justify-center gap-2 rounded-full bg-[#171717] px-5 py-4 text-sm font-semibold text-white hover:bg-[#2C2C2C]"
                            >
                                <Icon name="upload" className="h-4 w-4" />
                                Create publication
                            </button>
                        </div>

                        {/* WORLD MAP HERO */}

                        <div className="map-hero relative min-h-[340px] overflow-hidden rounded-[24px] text-white md:col-span-2 xl:col-span-6">
                            <div className="absolute inset-0 pt-16">
                                <WorldMap onHover={setHotspot} />
                            </div>

                            <div className="absolute left-6 top-6">
                                <p className="font-serif text-sm text-white/60">
                                    {greeting},
                                </p>
                                <p className="font-serif text-2xl text-white">
                                    Admin
                                </p>
                            </div>

                            <div className="absolute right-5 top-5 flex items-center gap-2">
                                {hotspot ? (
                                    <span className="glass-chip rounded-full px-3 py-2 text-xs">
                                        {hotspot.name} · {compact(hotspot.views)}{" "}
                                        reads
                                    </span>
                                ) : (
                                    <span className="glass-chip rounded-full px-3 py-2 text-xs text-white/70">
                                        Sample data
                                    </span>
                                )}
                            </div>

                            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col justify-between gap-4 bg-gradient-to-t from-[#131211] via-[#131211]/80 to-transparent p-6 pt-16 sm:flex-row sm:items-end">
                                <div>
                                    <h2 className="font-serif text-2xl font-semibold leading-tight sm:text-3xl">
                                        Global
                                        <br />
                                        readership
                                    </h2>
                                </div>

                                <div className="pointer-events-auto flex flex-wrap gap-2">
                                    <span className="glass-chip flex items-center gap-2 rounded-full px-3.5 py-2 text-xs">
                                        <Icon name="globe" className="h-3.5 w-3.5 text-[#DFAC17]" />
                                        42 countries
                                    </span>

                                    <span className="glass-chip flex items-center gap-2 rounded-full px-3.5 py-2 text-xs">
                                        <Icon name="clock" className="h-3.5 w-3.5 text-[#DFAC17]" />
                                        4m 12s avg
                                    </span>

                                    <span className="glass-chip flex items-center gap-2 rounded-full px-3.5 py-2 text-xs">
                                        <span className="h-2 w-2 rounded-full bg-[#34D399]" />
                                        14 reading now
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* PUBLICATION STATUS */}

                        <div className={`${cardBase} flex flex-col xl:col-span-3`}>
                            <h3 className="font-serif text-lg font-semibold text-[#171717]">
                                Publication status
                            </h3>

                            <div className="relative mx-auto mt-4 w-full max-w-[220px]">
                                <svg
                                    viewBox="0 0 200 112"
                                    className="w-full"
                                    role="img"
                                    aria-label={`${magazines.length} publications by status`}
                                >
                                    <path
                                        d="M 20 100 A 80 80 0 0 1 180 100"
                                        pathLength={100}
                                        fill="none"
                                        stroke="#EFEDE6"
                                        strokeWidth={16}
                                        strokeLinecap="butt"
                                    />

                                    {donutSegments.map((segment) => (
                                        <path
                                            key={segment.status}
                                            d="M 20 100 A 80 80 0 0 1 180 100"
                                            pathLength={100}
                                            fill="none"
                                            stroke={statusColors[segment.status]}
                                            strokeWidth={16}
                                            strokeLinecap="butt"
                                            strokeDasharray={`${segment.length} 100`}
                                            strokeDashoffset={-segment.offset}
                                        />
                                    ))}
                                </svg>

                                <div className="absolute inset-x-0 bottom-0 text-center">
                                    <p className="text-4xl font-semibold leading-none tracking-tight text-[#171717]">
                                        {magazines.length}
                                    </p>
                                    <p className="mt-1 text-xs text-[#858585]">
                                        Publications
                                    </p>
                                </div>
                            </div>

                            <ul className="mt-5 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                                {(
                                    [
                                        ["published", "Published"],
                                        ["ready", "Ready"],
                                        ["processing", "Processing"],
                                        ["draft", "Draft"],
                                    ] as [Magazine["status"], string][]
                                ).map(([status, label]) => (
                                    <li
                                        key={status}
                                        className="flex items-center gap-2"
                                    >
                                        <span
                                            className="h-2.5 w-2.5 rounded-full"
                                            style={{
                                                background: statusColors[status],
                                            }}
                                        />
                                        <span className="text-[#858585]">
                                            {label}
                                        </span>
                                        <span className="font-semibold text-[#171717]">
                                            ({counts[status]})
                                        </span>
                                    </li>
                                ))}

                                {counts.failed > 0 && (
                                    <li className="flex items-center gap-2">
                                        <span
                                            className="h-2.5 w-2.5 rounded-full"
                                            style={{
                                                background: statusColors.failed,
                                            }}
                                        />
                                        <span className="text-[#858585]">
                                            Failed
                                        </span>
                                        <span className="font-semibold text-[#171717]">
                                            ({counts.failed})
                                        </span>
                                    </li>
                                )}
                            </ul>
                        </div>

                        {/* READS OVERVIEW */}

                        <div className={`${cardBase} md:col-span-2 xl:col-span-5`}>
                            <div className="flex items-start justify-between gap-3">
                                <h3 className="font-serif text-lg font-semibold text-[#171717]">
                                    Reads overview
                                </h3>
                                <SampleBadge />
                            </div>

                            <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-start">
                                <div className="sm:w-[150px] sm:shrink-0">
                                    <p className="text-xs text-[#858585]">
                                        This year
                                    </p>

                                    <p className="mt-1 text-4xl font-semibold tracking-tight text-[#171717]">
                                        {compact(seriesTotal)}
                                    </p>

                                    <p
                                        className={`mt-1 text-xs font-semibold ${seriesDelta >= 0
                                            ? "text-emerald-600"
                                            : "text-red-600"
                                            }`}
                                    >
                                        {seriesDelta >= 0 ? "↗" : "↘"}{" "}
                                        {Math.abs(seriesDelta).toFixed(1)}%
                                        <span className="font-normal text-[#858585]">
                                            {" "}
                                            vs last month
                                        </span>
                                    </p>

                                    <div
                                        className="mt-5 flex gap-2 sm:flex-col"
                                        role="group"
                                        aria-label="Metric"
                                    >
                                        {(
                                            [
                                                ["views", "Total reads"],
                                                ["unique", "Unique readers"],
                                            ] as ["views" | "unique", string][]
                                        ).map(([key, label]) => (
                                            <button
                                                key={key}
                                                type="button"
                                                onClick={() => setMetric(key)}
                                                aria-pressed={metric === key}
                                                className={`interactive-button flex items-center gap-2 rounded-full px-3.5 py-2 text-left text-xs ${metric === key
                                                    ? "bg-[#171717] text-white"
                                                    : "bg-[#F3F2EE] text-[#858585]"
                                                    }`}
                                            >
                                                <span
                                                    className={`h-2 w-2 rounded-full ${metric === key
                                                        ? "bg-[#DFAC17]"
                                                        : "bg-[#C9C5B8]"
                                                        }`}
                                                />
                                                {label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="min-w-0 flex-1">
                                    <ReadsChart
                                        key={metric}
                                        data={series}
                                        labels={SAMPLE_MONTHS}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* TOP COUNTRIES */}

                        <div className={`${cardBase} xl:col-span-4`}>
                            <div className="flex items-start justify-between gap-3">
                                <h3 className="font-serif text-lg font-semibold text-[#171717]">
                                    Top countries
                                </h3>
                                <SampleBadge />
                            </div>

                            <ul className="mt-5 space-y-4">
                                {SAMPLE_COUNTRIES.map((country, index) => (
                                    <li key={country.code}>
                                        <div className="flex items-center gap-3 text-xs">
                                            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F3F2EE] text-[10px] font-semibold text-[#171717]">
                                                {country.code}
                                            </span>

                                            <span className="font-medium text-[#171717]">
                                                {country.name}
                                            </span>

                                            <span className="ml-auto text-[#858585]">
                                                {compact(country.views)}
                                            </span>

                                            <span className="w-9 text-right font-semibold text-[#171717]">
                                                {country.share}%
                                            </span>
                                        </div>

                                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#F3F2EE]">
                                            <div
                                                className={`h-full rounded-full ${index === 0
                                                    ? "bg-[#DFAC17]"
                                                    : "bg-[#171717]"
                                                    }`}
                                                style={{
                                                    width: `${(country.share / SAMPLE_COUNTRIES[0].share) * 100}%`,
                                                }}
                                            />
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {/* ACTIVE PUBLICATIONS */}

                        <div className={`${cardBase} md:col-span-2 xl:col-span-5`}>
                            <div className="flex items-center justify-between">
                                <h3 className="font-serif text-lg font-semibold text-[#171717]">
                                    Active publications
                                </h3>

                                <span className="text-xs text-[#858585]">
                                    {magazines.length} total
                                </span>
                            </div>

                            {recentMagazines.length === 0 ? (

                                <div className="mt-6 rounded-2xl border border-dashed border-[#DFAC17]/60 px-5 py-10 text-center">
                                    <p className="text-sm font-medium text-[#171717]">
                                        No publications yet
                                    </p>
                                    <p className="mt-1 text-xs text-[#858585]">
                                        Create one to start your library.
                                    </p>
                                </div>
                            ) : (
                                <ul className="mt-5 space-y-4">
                                    {recentMagazines.slice(0, 4).map((magazine) => (
                                        <li
                                            key={magazine._id}
                                            className="flex items-center gap-4"
                                        >
                                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#171717] font-serif text-base text-[#DFAC17]">
                                                {magazine.title.charAt(0).toUpperCase()}
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center justify-between gap-3">
                                                    <p className="truncate text-sm font-medium text-[#171717]">
                                                        {magazine.title}
                                                    </p>

                                                    <span
                                                        className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize ${statusStyles[magazine.status]}`}
                                                    >
                                                        {magazine.status}
                                                    </span>
                                                </div>

                                                <p className="mt-0.5 text-[11px] text-[#858585]">
                                                    {magazine.pageCount} pages ·{" "}
                                                    {formatDate(magazine.createdAt)}
                                                </p>

                                                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#F3F2EE]">
                                                    <div
                                                        className="h-full rounded-full"
                                                        style={{
                                                            width: `${statusProgress[magazine.status]}%`,
                                                            background:
                                                                statusColors[magazine.status] === "#171717"
                                                                    ? "#171717"
                                                                    : statusColors[magazine.status],
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>

                        {/* UPCOMING EDITION */}

                        <div className="depth-panel flex flex-col rounded-[24px] bg-[#171717] p-5 text-white sm:p-6 xl:col-span-4">
                            <h3 className="font-serif text-lg font-semibold">
                                Upcoming edition
                            </h3>

                            {nextEdition ? (
                                <div className="mt-5 flex flex-1 flex-col">
                                    <span className="w-fit rounded-full bg-[#DFAC17]/20 px-3 py-1.5 text-[11px] font-medium capitalize text-[#DFAC17]">
                                        {nextEdition.status}
                                    </span>

                                    <h4 className="mt-4 font-serif text-2xl leading-tight">
                                        {nextEdition.title}
                                    </h4>

                                    <p className="mt-2 line-clamp-3 text-xs leading-6 text-white/55">
                                        {nextEdition.description ||
                                            "Publication in preparation."}
                                    </p>

                                    <div className="mt-auto flex items-end justify-between border-t border-white/10 pt-5">
                                        <div>
                                            <p className="text-[11px] text-white/45">
                                                Pages prepared
                                            </p>

                                            <p className="mt-1 text-4xl font-semibold tracking-tight text-[#DFAC17]">
                                                {nextEdition.pageCount}
                                            </p>
                                        </div>

                                        <p className="text-[11px] text-white/45">
                                            Created {formatDate(nextEdition.createdAt)}
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                <div className="mt-5 flex flex-1 flex-col justify-center">
                                    <h4 className="font-serif text-xl">
                                        Nothing in the pipeline
                                    </h4>

                                    <p className="mt-2 text-xs leading-6 text-white/55">
                                        Create a publication to start preparing
                                        your next edition.
                                    </p>

                                    <button
                                        type="button"
                                        onClick={() => setShowCreate(true)}
                                        className="interactive-button mt-5 w-fit rounded-full bg-[#DFAC17] px-5 py-3 text-xs font-semibold text-[#171717] hover:bg-[#C99A13]"
                                    >
                                        Create publication
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* LIVE + REFERRERS */}

                        <div className="grid gap-4 md:col-span-2 md:grid-cols-2 xl:col-span-3 xl:grid-cols-1">
                            <div className={`${cardBase} flex flex-col justify-between`}>
                                <div className="flex items-start justify-between gap-3">
                                    <h3 className="font-serif text-lg font-semibold text-[#171717]">
                                        Reading now
                                    </h3>
                                    <SampleBadge />
                                </div>

                                <div className="mt-3 flex items-center gap-3">
                                    <span className="live-dot relative h-3 w-3 rounded-full bg-[#22A06B]" />

                                    <p className="text-5xl font-medium tracking-tight text-[#171717] tabular-nums">
                                        14
                                    </p>
                                </div>

                                <p className="mt-2 text-xs text-[#858585]">
                                    readers across 6 countries
                                </p>
                            </div>

                            <div className={`${cardBase}`}>
                                <div className="flex items-start justify-between gap-3">
                                    <h3 className="font-serif text-lg font-semibold text-[#171717]">
                                        Top referrers
                                    </h3>
                                    <SampleBadge />
                                </div>

                                <div className="relative mt-5 flex items-center">
                                    {SAMPLE_REFERRERS.map((ref, index) => (
                                        <span
                                            key={ref.code}
                                            title={`${ref.name} · ${ref.share}%`}
                                            className={`flex h-11 w-11 items-center justify-center rounded-full border-2 border-white text-[11px] font-semibold ${index === 0
                                                ? "z-10 ring-2 ring-[#DFAC17]"
                                                : ""
                                                } ${index > 0 ? "-ml-3" : ""}`}
                                            style={{
                                                background: ref.color,
                                                color:
                                                    ref.color === "#171717" ||
                                                        ref.color === "#7A7667"
                                                        ? "#fff"
                                                        : "#171717",
                                            }}
                                        >
                                            {ref.code}
                                        </span>
                                    ))}
                                </div>

                                <p className="mt-4 text-xs text-[#858585]">
                                    <span className="font-semibold text-[#171717]">
                                        {SAMPLE_REFERRERS[0].name}
                                    </span>{" "}
                                    brings {SAMPLE_REFERRERS[0].share}% of reads
                                </p>
                            </div>
                        </div>
                    </section>

                    {/* LIBRARY */}

                    <section id="publications" className="mt-12 scroll-mt-6">
                        <div className="mb-6 flex items-end justify-between">
                            <div>
                                <h2 className="font-serif text-3xl font-semibold text-[#171717]">
                                    Recent publications
                                </h2>

                                <p className="mt-1 text-xs text-[#858585]">
                                    {query.trim()
                                        ? `${visibleMagazines.length} of ${magazines.length} match "${query.trim()}"`
                                        : `${magazines.length} total`}
                                </p>
                            </div>
                        </div>

                        {magazines.length === 0 ? (
                            <div className="rounded-[24px] border border-dashed border-[#DFAC17]/60 bg-white px-6 py-16 text-center">
                                <h4 className="font-serif text-2xl text-[#171717]">
                                    Your first publication awaits
                                </h4>

                                <p className="mt-3 text-xs text-[#858585]">
                                    Create a publication to start building your
                                    digital magazine library.
                                </p>

                                <button
                                    type="button"
                                    onClick={() => setShowCreate(true)}
                                    className="interactive-button mt-6 rounded-full bg-[#171717] px-6 py-3 text-xs font-semibold text-white"
                                >
                                    Create publication
                                </button>
                            </div>
                        ) : visibleMagazines.length === 0 ? (
                            <div className="rounded-[24px] bg-white px-6 py-14 text-center">
                                <h4 className="font-serif text-xl text-[#171717]">
                                    No publications match your search
                                </h4>

                                <button
                                    type="button"
                                    onClick={() => setQuery("")}
                                    className="interactive-button mt-5 rounded-full bg-[#E8E7E2] px-5 py-3 text-xs font-medium text-[#171717]"
                                >
                                    Clear search
                                </button>
                            </div>
                        ) : (
                            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                                {visibleMagazines.map((magazine) => (
                                    <article
                                        key={magazine._id}
                                        onPointerMove={(event) =>
                                            handle3DTilt(event, 5)
                                        }
                                        onPointerLeave={reset3DTilt}
                                        className="book-card overflow-hidden rounded-[24px] bg-white"
                                    >
                                        <div className="relative bg-[#F3F2EE]">
                                            <div className="absolute right-4 top-4 z-10 rounded-full bg-white px-3 py-1 text-[11px] font-medium text-[#171717]">
                                                {magazine.pageCount} pages
                                            </div>

                                            <Cover
                                                magazine={magazine}
                                                apiUrl={apiUrl}
                                            />
                                        </div>

                                        <div className="relative z-10 p-5">
                                            <div className="flex items-start justify-between gap-3">
                                                <h4 className="text-sm font-semibold text-[#171717]">
                                                    {magazine.title}
                                                </h4>

                                                <span
                                                    className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize ${statusStyles[magazine.status]}`}
                                                >
                                                    {magazine.status}
                                                </span>
                                            </div>

                                            <p className="mt-2 line-clamp-2 min-h-10 text-xs leading-5 text-[#858585]">
                                                {magazine.description ||
                                                    "No description available."}
                                            </p>

                                            <div className="mt-4 flex items-center justify-between border-t border-[#EFEDE6] pt-4 text-[11px] text-[#858585]">
                                                <span>
                                                    {formatDate(magazine.createdAt)}
                                                </span>

                                                <span>
                                                    {magazine.pageCount} pages
                                                </span>
                                            </div>


                                            {magazine.status === "published" && magazine.slug && (
                                                <a
                                                    href={`/view/${magazine.slug}`}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="interactive-button mt-4 flex items-center justify-center gap-2 rounded-full bg-[#171717] px-4 py-3 text-xs font-semibold text-white hover:bg-[#2C2C2C]"
                                                >
                                                    View publication
                                                    <Icon name="arrow" className="h-3.5 w-3.5" />
                                                </a>
                                            )}

                                            {magazine.status !== "published" && (
                                                <div className="mt-4 space-y-2">
                                                    <label className="interactive-button flex cursor-pointer items-center justify-center gap-2 rounded-full border border-[#E8E3D8] bg-[#F5F5F2] px-4 py-3 text-xs font-semibold text-[#171717] hover:bg-[#EAE9E3]">
                                                        <Icon name="upload" className="h-4 w-4" />

                                                        {uploadingId === magazine._id
                                                            ? "Uploading and processing..."
                                                            : magazine.pageCount > 0
                                                                ? "Replace PDF"
                                                                : "Upload PDF"}

                                                        <input
                                                            type="file"
                                                            accept=".pdf,application/pdf"
                                                            disabled={uploadingId !== null || publishingId !== null}
                                                            className="sr-only"
                                                            onChange={async (event) => {
                                                                const file = event.target.files?.[0];

                                                                if (file) {
                                                                    await uploadPdf(magazine._id, file);
                                                                }

                                                                event.target.value = "";
                                                            }}
                                                        />
                                                    </label>

                                                    {magazine.status === "ready" && (
                                                        <button
                                                            type="button"
                                                            disabled={
                                                                uploadingId !== null ||
                                                                publishingId !== null
                                                            }
                                                            onClick={() =>
                                                                changePublicationStatus(magazine, "publish")
                                                            }
                                                            className="interactive-button flex w-full items-center justify-center gap-2 rounded-full bg-[#171717] px-4 py-3 text-xs font-semibold text-white hover:bg-[#2C2C2C] disabled:opacity-50"
                                                        >
                                                            {publishingId === magazine._id
                                                                ? "Publishing..."
                                                                : "Publish"}
                                                        </button>
                                                    )}
                                                </div>
                                            )}

                                            {magazine.status === "published" && (
                                                <button
                                                    type="button"
                                                    disabled={publishingId !== null}
                                                    onClick={() =>
                                                        changePublicationStatus(magazine, "unpublish")
                                                    }
                                                    className="interactive-button mt-2 flex w-full items-center justify-center rounded-full border border-[#E8E3D8] bg-white px-4 py-3 text-xs font-semibold text-[#555555] hover:bg-[#F5F5F2] disabled:opacity-50"
                                                >
                                                    {publishingId === magazine._id
                                                        ? "Unpublishing..."
                                                        : "Unpublish"}
                                                </button>
                                            )}
                                        </div>
                                    </article>
                                ))}
                            </div>
                        )}
                    </section>

                    {/* FOOTER */}

                    <footer className="mt-12 flex flex-col justify-between gap-2 border-t border-[#E3E0D6] pt-6 text-[11px] text-[#858585] sm:flex-row">
                        <span className="font-semibold text-[#171717]">
                            Evolution Magazine
                        </span>

                        <span>Digital publishing workspace</span>
                    </footer>
                </main>
            </div>

            {/* CREATE PUBLICATION MODAL */}

            {showCreate && (
                <div
                    className="fixed inset-0 z-[60] flex items-center justify-center bg-[#171717]/60 p-5 backdrop-blur-sm"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setShowCreate(false);
                        }
                    }}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="create-title"
                        className="modal-panel w-full max-w-lg overflow-hidden rounded-[28px] bg-white shadow-2xl"
                    >
                        <div className="relative overflow-hidden bg-[#171717] p-7 text-white">
                            <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-[#DFAC17]/25 blur-3xl" />

                            <div className="relative flex items-center justify-between">
                                <span className="text-xs font-medium text-[#DFAC17]">
                                    New publication
                                </span>

                                <button
                                    onClick={() => {
                                        setShowCreate(false);
                                        setSelectedPdf(null);
                                    }}
                                    className="interactive-button flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white/80"
                                    aria-label="Close"
                                >
                                    <Icon name="close" className="h-4 w-4" />
                                </button>
                            </div>

                            <h2
                                id="create-title"
                                className="relative mt-4 font-serif text-3xl"
                            >
                                Create a publication
                            </h2>

                            <p className="relative mt-2 text-xs text-white/55">
                                Start preparing your next digital edition.
                            </p>
                        </div>

                        <form
                            onSubmit={createMagazine}
                            className="space-y-5 bg-[#F5F5F2] p-7"
                        >
                            <div>
                                <label
                                    htmlFor="publication-title"
                                    className="mb-2 block text-xs font-semibold text-[#171717]"
                                >
                                    Publication title
                                </label>

                                <input
                                    id="publication-title"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    required
                                    minLength={2}
                                    maxLength={200}
                                    placeholder="e.g. Evolution Issue 09"
                                    className="w-full rounded-2xl border border-[#E8E3D8] bg-white px-4 py-3 text-sm outline-none focus:border-[#DFAC17]"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="publication-description"
                                    className="mb-2 block text-xs font-semibold text-[#171717]"
                                >
                                    Description
                                </label>

                                <textarea
                                    id="publication-description"
                                    value={description}
                                    onChange={(e) =>
                                        setDescription(e.target.value)
                                    }
                                    rows={4}
                                    maxLength={2000}
                                    placeholder="Describe this publication..."
                                    className="w-full resize-none rounded-2xl border border-[#E8E3D8] bg-white p-4 text-sm outline-none focus:border-[#DFAC17]"
                                />
                            </div>


                            <div>
                                <label
                                    htmlFor="publication-pdf"
                                    className="mb-2 block text-xs font-semibold text-[#171717]"
                                >
                                    Upload PDF
                                    <span className="ml-2 font-normal text-[#858585]">
                                        Optional
                                    </span>
                                </label>

                                <label
                                    htmlFor="publication-pdf"
                                    className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D8D3C5] bg-white px-5 py-7 text-center transition hover:border-[#DFAC17] hover:bg-[#DFAC17]/5"
                                >
                                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F3F2EE] text-[#171717]">
                                        <Icon name="upload" className="h-5 w-5" />
                                    </span>

                                    <span className="mt-3 text-sm font-semibold text-[#171717]">
                                        {selectedPdf ? selectedPdf.name : "Choose a PDF file"}
                                    </span>

                                    <span className="mt-1 text-xs text-[#858585]">
                                        PDF format · Maximum file size 20 MB
                                    </span>

                                    {selectedPdf && (
                                        <span className="mt-2 text-[11px] font-medium text-[#858585]">
                                            {(selectedPdf.size / (1024 * 1024)).toFixed(2)} MB
                                        </span>
                                    )}
                                </label>

                                <input
                                    id="publication-pdf"
                                    type="file"
                                    accept=".pdf,application/pdf"
                                    className="sr-only"
                                    onChange={(event) => {
                                        const file = event.target.files?.[0] ?? null;

                                        if (!file) return;

                                        if (
                                            file.type !== "application/pdf" ||
                                            !file.name.toLowerCase().endsWith(".pdf")
                                        ) {
                                            setError("Please select a valid PDF file.");
                                            event.target.value = "";
                                            return;
                                        }

                                        if (file.size === 0 || file.size > 20 * 1024 * 1024) {
                                            setError(
                                                file.size === 0
                                                    ? "The selected PDF is empty."
                                                    : "PDF files cannot exceed 20 MB.",
                                            );
                                            event.target.value = "";
                                            return;
                                        }

                                        setError("");
                                        setSelectedPdf(file);
                                    }}
                                />

                                {selectedPdf && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSelectedPdf(null);

                                            const input = document.getElementById(
                                                "publication-pdf",
                                            ) as HTMLInputElement | null;

                                            if (input) input.value = "";
                                        }}
                                        className="mt-2 text-xs font-medium text-red-600 hover:text-red-700"
                                    >
                                        Remove selected PDF
                                    </button>
                                )}
                            </div>


                            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowCreate(false);
                                        setSelectedPdf(null);
                                    }}
                                    className="interactive-button rounded-full border border-[#E8E3D8] bg-white px-6 py-3 text-xs font-semibold text-[#171717]"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={creating || title.trim().length < 2}
                                    className="interactive-button rounded-full bg-[#171717] px-6 py-3 text-xs font-semibold text-white disabled:opacity-50"
                                >
                                    {creating ? "Creating..." : "Create publication"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
