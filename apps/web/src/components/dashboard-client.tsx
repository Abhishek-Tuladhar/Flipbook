
"use client";

import { useMemo, useState } from "react";
import type { PointerEvent, FormEvent } from "react";
import { useRouter } from "next/navigation";

interface Magazine {
    _id: string;
    id?: string;
    title: string;
    description?: string;
    status: "draft" | "processing" | "ready" | "published" | "failed";
    slug?: string;
    coverImageUrl?: string;
    pageCount: number;
    createdAt: string;
}

interface Props {
    initialMagazines: Magazine[];
    initialError: string;
    apiUrl: string;
}

const navigation = [
    {
        section: "WORKSPACE",
        items: [
            { label: "Overview", icon: "◫", active: true },
            { label: "Magazine", icon: "▤", active: false },
            { label: "Articles", icon: "▧", active: false },
            { label: "Issues & Editions", icon: "▥", active: false },
            { label: "Authors & Contributors", icon: "♙", active: false },
            { label: "Publishing Calendar", icon: "▦", active: false },
        ],
    },
    {
        section: "INSIGHTS & MANAGEMENT",
        items: [
            { label: "Analytics", icon: "⌁", active: false },
            { label: "Media Library", icon: "▧", active: false },
            { label: "Advertisements", icon: "▣", active: false },
            { label: "Settings", icon: "⚙", active: false },
        ],
    },
];

const statusStyles: Record<Magazine["status"], string> = {
    published: "bg-[#171717] text-white",
    ready: "bg-[#DFAC17]/20 text-[#171717]",
    draft: "bg-[#E8E3D8] text-[#333333]",
    processing: "bg-blue-50 text-blue-700",
    failed: "bg-red-50 text-red-700",
};

function formatDate(date: string) {
    return new Date(date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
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

export default function DashboardClient({
    initialMagazines,
    initialError,
    apiUrl,
}: Props) {
    const router = useRouter();

    const [magazines, setMagazines] = useState(initialMagazines);
    const [error, setError] = useState(initialError);

    const [showCreate, setShowCreate] = useState(false);
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");

    const [creating, setCreating] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const [mobileMenu, setMobileMenu] = useState(false);

    // Interactive 3D card movement.
    function handle3DTilt(
        event: PointerEvent<HTMLElement>,
        intensity = 7,
    ) {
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

    const stats = useMemo(() => {
        const published = magazines.filter(
            (m) => m.status === "published",
        ).length;

        const drafts = magazines.filter(
            (m) => m.status === "draft",
        ).length;

        const inProgress = magazines.filter(
            (m) => m.status === "processing",
        ).length;

        return [
            {
                label: "Total Publications",
                value: magazines.length,
                note: "In your library",
                icon: "▤",
            },
            {
                label: "Published Issues",
                value: published,
                note: "Available to readers",
                icon: "↗",
            },
            {
                label: "In Progress",
                value: inProgress,
                note: "Currently processing",
                icon: "◷",
            },
            {
                label: "Drafts",
                value: drafts,
                note: "Unpublished editions",
                icon: "✎",
            },
        ];
    }, [magazines]);

    const recentMagazines = useMemo(
        () =>
            [...magazines].sort(
                (a, b) =>
                    new Date(b.createdAt).getTime() -
                    new Date(a.createdAt).getTime(),
            ),
        [magazines],
    );

    const nextEdition = magazines.find(
        (m) =>
            m.status === "draft" ||
            m.status === "ready" ||
            m.status === "processing",
    );

    async function refreshMagazines() {
        const response = await fetch("/api/magazines", {
            cache: "no-store",
        });

        const result = await response.json();

        if (response.ok && result.success) {
            setMagazines(result.data ?? []);
        }
    }

    async function createMagazine(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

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

            const result = await response.json();

            if (!response.ok || !result.success) {
                setError(
                    result.message ?? "Unable to create magazine.",
                );
                return;
            }

            await refreshMagazines();

            setTitle("");
            setDescription("");
            setShowCreate(false);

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
        <div className="min-h-screen bg-[#F5F5F2] text-[#333333]">
            <style jsx global>{`
                @keyframes fade-up {
                    from {
                        opacity: 0;
                        transform: translate3d(0, 24px, 0);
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

                .fade-up {
                    animation: fade-up .7s cubic-bezier(.2,.7,.2,1) both;
                }

                .delay-1 { animation-delay: .08s; }
                .delay-2 { animation-delay: .16s; }
                .delay-3 { animation-delay: .24s; }

                /* Dashboard depth */

                .dashboard-main {
                    position: relative;
                    isolation: isolate;
                }

                .dashboard-main::before {
                    content: "";
                    position: fixed;
                    inset: 75px 0 0 255px;
                    z-index: -1;
                    pointer-events: none;
                    opacity: .45;
                    background:
                        radial-gradient(circle at 85% 8%, rgba(223,172,23,.09), transparent 28%),
                        radial-gradient(circle at 12% 45%, rgba(23,23,23,.025), transparent 30%);
                }

                /* Hero section */

                .identity-card {
                    position: relative;
                    isolation: isolate;
                    transform-style: preserve-3d;
                    overflow: hidden;
                    box-shadow:
                        0 2px 4px rgba(23,23,23,.02),
                        0 18px 45px rgba(23,23,23,.035);
                    transition:
                        transform .5s cubic-bezier(.2,.7,.2,1),
                        box-shadow .5s ease;
                }

                .identity-card::before {
                    content: "";
                    position: absolute;
                    width: 380px;
                    height: 380px;
                    right: -130px;
                    top: -190px;
                    border-radius: 50%;
                    background: radial-gradient(circle, rgba(223,172,23,.13), transparent 70%);
                    animation: ambient-glow 7s ease-in-out infinite;
                    pointer-events: none;
                    z-index: -1;
                }

                .identity-content {
                    position: relative;
                    transform: translateZ(24px);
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
                    background: rgba(223,172,23,.2);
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

                /* Magazine books */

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
                    perspective: 1200px;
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
                        translateY(-7px);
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

                /* Statistic cards */

                .stat-card {
                    --rotate-x: 0deg;
                    --rotate-y: 0deg;
                    --pointer-x: 50%;
                    --pointer-y: 50%;
                    position: relative;
                    isolation: isolate;
                    overflow: hidden;
                    transform-style: preserve-3d;
                    perspective: 1000px;
                    transition:
                        transform .3s cubic-bezier(.2,.7,.2,1),
                        box-shadow .3s ease,
                        border-color .3s ease;
                    will-change: transform;
                }

                .stat-card:hover {
                    transform:
                        perspective(1000px)
                        rotateX(var(--rotate-x, 0deg))
                        rotateY(var(--rotate-y, 0deg))
                        translateY(-5px);
                    border-color: rgba(223,172,23,.45);
                    box-shadow: 0 18px 40px rgba(23,23,23,.09);
                }

                .stat-card::before {
                    content: "";
                    position: absolute;
                    inset: 0;
                    z-index: -1;
                    opacity: 0;
                    background: radial-gradient(
                        circle at var(--pointer-x) var(--pointer-y),
                        rgba(223,172,23,.14),
                        transparent 55%
                    );
                    transition: opacity .3s ease;
                }

                .stat-card:hover::before {
                    opacity: 1;
                }

                .stat-card > * {
                    position: relative;
                    transform: translateZ(12px);
                }

                /* Dashboard panels */

                .depth-panel {
                    position: relative;
                    transform: translateZ(0);
                    transition:
                        transform .35s ease,
                        box-shadow .35s ease;
                    box-shadow: 0 5px 20px rgba(23,23,23,.025);
                }

                .depth-panel:hover {
                    transform: translateY(-3px);
                    box-shadow: 0 16px 35px rgba(23,23,23,.065);
                }

                /* Sidebar */

                .sidebar-shell {
                    box-shadow: 8px 0 35px rgba(23,23,23,.08);
                }

                .nav-item {
                    transition:
                        transform .25s ease,
                        background .25s ease,
                        color .25s ease;
                }

                .nav-item:not(.nav-item-active):hover {
                    transform: translateX(4px);
                    background: rgba(255,255,255,.07);
                    color: white;
                }

                /* Buttons */

                .interactive-button {
                    transform: translateZ(0);
                    transition:
                        transform .2s ease,
                        box-shadow .2s ease,
                        background .2s ease;
                }

                .interactive-button:hover:not(:disabled) {
                    transform: translateY(-2px);
                    box-shadow: 0 8px 18px rgba(223,172,23,.2);
                }

                .interactive-button:active:not(:disabled) {
                    transform: translateY(1px) scale(.98);
                    box-shadow: none;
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

                /* Responsive */

                @media (max-width: 1023px) {
                    .dashboard-main::before {
                        left: 0;
                    }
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

                    .book-card:hover,
                    .stat-card:hover {
                        transform: none;
                    }
                }
            `}</style>

            <div className="flex min-h-screen">

                {/* SIDEBAR */}

                <aside
                    className={`sidebar-shell fixed inset-y-0 left-0 z-50 flex w-[255px] flex-col bg-[#171717] text-white transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${mobileMenu ? "translate-x-0" : "-translate-x-full"
                        }`}
                >
                    <div className="flex h-[82px] items-center gap-3 border-b border-white/10 px-7">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#DFAC17] text-xl font-bold text-[#171717]">
                            E
                        </div>

                        <div>
                            <p className="text-sm font-bold tracking-[.16em]">
                                EVOLUTION
                            </p>
                            <p className="mt-1 text-[9px] tracking-[.2em] text-white/40">
                                MAGAZINE WORKSPACE
                            </p>
                        </div>

                        <button
                            onClick={() => setMobileMenu(false)}
                            className="ml-auto text-white/60 lg:hidden"
                            aria-label="Close navigation"
                        >
                            ✕
                        </button>
                    </div>

                    <nav className="dashboard-scroll flex-1 space-y-8 overflow-y-auto px-4 py-8">
                        {navigation.map((group) => (
                            <div key={group.section}>
                                <p className="mb-4 px-3 text-[9px] font-semibold tracking-[.2em] text-white/35">
                                    {group.section}
                                </p>

                                <div className="space-y-1">
                                    {group.items.map((item) => (
                                        <div
                                            key={item.label}
                                            title={
                                                item.active
                                                    ? "Current page"
                                                    : "Coming soon"
                                            }
                                            className={`nav-item flex items-center gap-3 rounded-lg px-3 py-3 text-xs ${item.active
                                                    ? "nav-item-active bg-[#DFAC17] font-semibold text-[#171717]"
                                                    : "text-white/55"
                                                }`}
                                        >
                                            <span className="w-5 text-center text-base">
                                                {item.icon}
                                            </span>

                                            {item.label}

                                            {!item.active && (
                                                <span className="ml-auto text-[8px] text-white/25">
                                                    SOON
                                                </span>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </nav>

                    <div className="border-t border-white/10 p-5">
                        <div className="mb-4 flex items-center gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#DFAC17] font-semibold text-[#171717]">
                                AD
                            </div>

                            <div>
                                <p className="text-xs font-semibold">
                                    Magazine Admin
                                </p>
                                <p className="mt-1 text-[10px] text-white/40">
                                    Administrator
                                </p>
                            </div>
                        </div>

                        <button
                            onClick={logout}
                            disabled={loggingOut}
                            className="interactive-button w-full rounded-lg px-3 py-2 text-left text-xs text-white/50 transition hover:bg-white/10 hover:text-[#DFAC17]"
                        >
                            ↪ &nbsp;
                            {loggingOut ? "Signing out..." : "Sign out"}
                        </button>
                    </div>
                </aside>

                {/* MOBILE OVERLAY */}

                {mobileMenu && (
                    <button
                        className="fixed inset-0 z-40 bg-black/50 lg:hidden"
                        onClick={() => setMobileMenu(false)}
                        aria-label="Close menu"
                    />
                )}

                {/* MAIN CONTENT */}

                <main className="dashboard-main min-w-0 flex-1">

                    {/* TOPBAR */}

                    <header className="sticky top-0 z-30 flex h-[75px] items-center justify-between border-b border-[#E8E3D8] bg-white/95 px-5 backdrop-blur-xl sm:px-8 lg:px-10">
                        <div className="flex items-center gap-3">
                            <button
                                onClick={() => setMobileMenu(true)}
                                className="text-xl lg:hidden"
                                aria-label="Open navigation"
                            >
                                ☰
                            </button>

                            <div>
                                <p className="text-[9px] uppercase tracking-[.17em] text-[#858585]">
                                    Evolution / Workspace
                                </p>
                                <h1 className="mt-1 text-sm font-semibold text-[#171717]">
                                    Overview
                                </h1>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <div className="hidden text-right sm:block">
                                <p className="font-serif text-xs font-semibold text-[#171717]">
                                    Evolution Magazine
                                </p>
                                <p className="mt-1 text-[9px] text-[#858585]">
                                    Publishing workspace
                                </p>
                            </div>

                            <button
                                onClick={() => setShowCreate(true)}
                                className="interactive-button rounded-lg bg-[#DFAC17] px-4 py-3 text-xs font-semibold text-[#171717] transition hover:bg-[#C99A13]"
                            >
                                + Create Publication
                            </button>
                        </div>
                    </header>

                    <div className="mx-auto max-w-[1450px] space-y-9 px-5 py-8 sm:px-8 lg:px-10 lg:py-10">

                        {/* MAGAZINE IDENTITY */}

                        <section className="identity-card fade-up grid gap-6 rounded-2xl border border-[#E8E3D8] bg-white p-6 lg:grid-cols-[1fr_auto] lg:items-center lg:p-9">
                            <div className="identity-content">
                                <div className="mb-4 flex items-center gap-2">
                                    <span className="h-[2px] w-7 bg-[#DFAC17]" />
                                    <span className="text-[9px] font-semibold tracking-[.2em] text-[#858585]">
                                        ACTIVE PUBLICATION
                                    </span>
                                </div>

                                <h2 className="font-serif text-4xl font-semibold tracking-tight text-[#171717] sm:text-5xl">
                                    Evolution Magazine
                                </h2>

                                <p className="mt-3 text-sm text-[#333333]/70">
                                    Independent digital & print publication.
                                </p>

                                <div className="mt-6 flex flex-wrap items-center gap-3 text-[10px] text-[#858585]">
                                    <span className="rounded-full bg-[#DFAC17]/15 px-3 py-2 font-semibold text-[#171717]">
                                        {magazines.length} publications
                                    </span>
                                    <span>
                                        Digital publishing workspace
                                    </span>
                                </div>
                            </div>

                            {/* FLOATING 3D BOOK */}

                            <div className="hidden items-center justify-center sm:flex">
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
                        </section>

                        {/* ERROR */}

                        {error && (
                            <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
                                {error}
                            </div>
                        )}

                        {/* STATISTICS */}

                        <section className="fade-up delay-1">
                            <div className="mb-5">
                                <p className="text-[9px] font-semibold tracking-[.2em] text-[#858585]">
                                    PUBLICATION OVERVIEW
                                </p>

                                <h2 className="mt-2 font-serif text-2xl font-semibold text-[#171717]">
                                    At a glance
                                </h2>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                                {stats.map((stat) => (
                                    <div
                                        key={stat.label}
                                        onPointerMove={(event) =>
                                            handle3DTilt(event, 6)
                                        }
                                        onPointerLeave={reset3DTilt}
                                        className="stat-card rounded-xl border border-[#E8E3D8] bg-white p-5"
                                    >
                                        <div className="flex items-center justify-between">
                                            <p className="text-xs text-[#858585]">
                                                {stat.label}
                                            </p>

                                            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#DFAC17]/15 text-lg text-[#171717]">
                                                {stat.icon}
                                            </span>
                                        </div>

                                        <p className="mt-5 text-3xl font-semibold tracking-tight text-[#171717]">
                                            {stat.value}
                                        </p>

                                        <p className="mt-2 text-[10px] text-[#858585]">
                                            {stat.note}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </section>

                        {/* ANALYTICS */}

                        <section className="fade-up delay-2 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
                            <div className="depth-panel rounded-xl border border-[#E8E3D8] bg-white p-6 lg:p-7">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <p className="text-[9px] font-semibold tracking-[.2em] text-[#858585]">
                                            INSIGHTS
                                        </p>

                                        <h3 className="mt-2 font-serif text-xl font-semibold text-[#171717]">
                                            Reader engagement
                                        </h3>
                                    </div>

                                    <span className="rounded-full bg-[#F5F5F2] px-3 py-2 text-[9px] text-[#858585]">
                                        Analytics
                                    </span>
                                </div>

                                <div className="flex min-h-[210px] flex-col items-center justify-center text-center">
                                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#DFAC17]/15 text-xl text-[#171717]">
                                        ↗
                                    </div>

                                    <h4 className="mt-4 text-sm font-semibold text-[#171717]">
                                        Your readership story starts here
                                    </h4>

                                    <p className="mt-2 max-w-sm text-xs leading-6 text-[#858585]">
                                        Connect reader analytics to track
                                        article views, unique visitors,
                                        reading time and audience growth.
                                    </p>

                                    <span className="mt-4 rounded-full border border-[#E8E3D8] px-3 py-1.5 text-[9px] text-[#858585]">
                                        Analytics integration pending
                                    </span>
                                </div>
                            </div>

                            {/* UPCOMING EDITION */}

                            <div className="depth-panel rounded-xl bg-[#171717] p-6 text-white lg:p-7">
                                <p className="text-[9px] font-semibold tracking-[.2em] text-[#DFAC17]">
                                    EDITORIAL PIPELINE
                                </p>

                                <h3 className="mt-2 font-serif text-xl font-semibold">
                                    Upcoming publication
                                </h3>

                                {nextEdition ? (
                                    <div className="mt-7">
                                        <span className="rounded-full bg-[#DFAC17]/15 px-3 py-1.5 text-[9px] text-[#DFAC17]">
                                            {nextEdition.status}
                                        </span>

                                        <h4 className="mt-5 font-serif text-2xl">
                                            {nextEdition.title}
                                        </h4>

                                        <p className="mt-2 text-xs leading-6 text-white/50">
                                            {nextEdition.description ||
                                                "Publication in preparation."}
                                        </p>

                                        <div className="mt-7 border-t border-white/10 pt-5">
                                            <p className="text-[10px] text-white/45">
                                                Pages prepared
                                            </p>

                                            <p className="mt-1 text-2xl font-semibold text-[#DFAC17]">
                                                {nextEdition.pageCount}
                                            </p>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex min-h-[210px] flex-col justify-center">
                                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-2xl text-[#DFAC17]">
                                            +
                                        </div>

                                        <h4 className="mt-4 font-serif text-xl">
                                            No upcoming edition yet.
                                        </h4>

                                        <p className="mt-2 text-xs leading-6 text-white/50">
                                            Create a new publication to start
                                            preparing your next edition.
                                        </p>

                                        <button
                                            onClick={() => setShowCreate(true)}
                                            className="interactive-button mt-5 w-fit rounded-lg bg-[#DFAC17] px-4 py-3 text-xs font-semibold text-[#171717] transition hover:bg-[#C99A13]"
                                        >
                                            Create publication →
                                        </button>
                                    </div>
                                )}
                            </div>
                        </section>

                        {/* RECENT PUBLICATIONS */}

                        <section className="fade-up delay-3">
                            <div className="mb-6 flex items-end justify-between border-b border-[#E8E3D8] pb-4">
                                <div>
                                    <p className="text-[9px] font-semibold tracking-[.2em] text-[#858585]">
                                        CONTENT MANAGEMENT
                                    </p>

                                    <h3 className="mt-2 font-serif text-2xl font-semibold text-[#171717]">
                                        Recent publications
                                    </h3>
                                </div>

                                <span className="text-[10px] text-[#858585]">
                                    {magazines.length} total
                                </span>
                            </div>

                            {recentMagazines.length === 0 ? (
                                <div className="rounded-xl border border-dashed border-[#DFAC17]/50 bg-white px-6 py-16 text-center">
                                    <h4 className="font-serif text-2xl text-[#171717]">
                                        Your first publication awaits.
                                    </h4>

                                    <p className="mt-3 text-xs text-[#858585]">
                                        Create a publication to begin building
                                        your digital magazine library.
                                    </p>

                                    <button
                                        onClick={() => setShowCreate(true)}
                                        className="interactive-button mt-6 rounded-lg bg-[#DFAC17] px-5 py-3 text-xs font-semibold text-[#171717]"
                                    >
                                        + Create publication
                                    </button>
                                </div>
                            ) : (
                                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                                    {recentMagazines.map((magazine) => (
                                        <article
                                            key={magazine._id}
                                            onPointerMove={(event) =>
                                                handle3DTilt(event, 5)
                                            }
                                            onPointerLeave={reset3DTilt}
                                            className="book-card overflow-hidden rounded-xl border border-[#E8E3D8] bg-white"
                                        >
                                            <div className="relative bg-[#F5F5F2]">
                                                <div className="absolute left-4 top-4 z-10 text-[8px] font-semibold tracking-[.2em] text-[#858585]">
                                                    EVOLUTION EDITION
                                                </div>

                                                <div className="absolute right-4 top-4 z-10 rounded-full bg-white px-3 py-1 text-[9px] text-[#171717]">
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
                                                        className={`shrink-0 rounded-full px-2.5 py-1 text-[9px] font-semibold capitalize ${statusStyles[
                                                            magazine.status
                                                            ]
                                                            }`}
                                                    >
                                                        {magazine.status}
                                                    </span>
                                                </div>

                                                <p className="mt-2 line-clamp-2 min-h-10 text-xs leading-5 text-[#858585]">
                                                    {magazine.description ||
                                                        "No description available."}
                                                </p>

                                                <div className="mt-4 flex items-center justify-between border-t border-[#E8E3D8] pt-4 text-[10px] text-[#858585]">
                                                    <span>
                                                        {formatDate(
                                                            magazine.createdAt,
                                                        )}
                                                    </span>

                                                    <span>
                                                        {magazine.pageCount} pages
                                                    </span>
                                                </div>

                                                {magazine.status === "published" &&
                                                    magazine.slug && (
                                                        <a
                                                            href={`/view/${magazine.slug}`}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="interactive-button mt-4 flex items-center justify-center rounded-lg bg-[#DFAC17] px-4 py-3 text-xs font-semibold text-[#171717] transition hover:bg-[#C99A13]"
                                                        >
                                                            View publication ↗
                                                        </a>
                                                    )}
                                            </div>
                                        </article>
                                    ))}
                                </div>
                            )}
                        </section>

                        {/* ACTIVITY */}

                        <section className="grid gap-5 lg:grid-cols-2">
                            <div className="depth-panel rounded-xl border border-[#E8E3D8] bg-white p-6">
                                <p className="text-[9px] font-semibold tracking-[.2em] text-[#858585]">
                                    PUBLICATION ACTIVITY
                                </p>

                                <h3 className="mt-2 font-serif text-xl font-semibold text-[#171717]">
                                    Recent updates
                                </h3>

                                <p className="mt-5 text-xs leading-6 text-[#858585]">
                                    A detailed activity feed will appear here
                                    when article submissions, approvals,
                                    publishing events and editorial changes
                                    are available through the backend.
                                </p>
                            </div>

                            <div className="depth-panel rounded-xl border border-[#E8E3D8] bg-white p-6">
                                <p className="text-[9px] font-semibold tracking-[.2em] text-[#858585]">
                                    EDITORIAL WORKSPACE
                                </p>

                                <h3 className="mt-2 font-serif text-xl font-semibold text-[#171717]">
                                    Content at a glance
                                </h3>

                                <div className="mt-5 space-y-4">
                                    {[
                                        ["Published publications", stats[1].value],
                                        ["Draft publications", stats[3].value],
                                        ["Processing publications", stats[2].value],
                                    ].map(([label, value]) => (
                                        <div
                                            key={label}
                                            className="flex items-center justify-between border-b border-[#E8E3D8] pb-3 text-xs"
                                        >
                                            <span className="text-[#858585]">
                                                {label}
                                            </span>

                                            <span className="font-semibold text-[#171717]">
                                                {value}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </section>

                        {/* FOOTER */}

                        <footer className="flex flex-col justify-between gap-3 border-t border-[#E8E3D8] pt-6 text-[9px] tracking-wider text-[#858585] sm:flex-row">
                            <span className="font-semibold text-[#171717]">
                                EVOLUTION MAGAZINE
                            </span>

                            <span>
                                DIGITAL PUBLISHING WORKSPACE
                            </span>
                        </footer>
                    </div>
                </main>
            </div>

            {/* CREATE PUBLICATION MODAL */}

            {showCreate && (
                <div
                    className="fixed inset-0 z-[60] flex items-center justify-center bg-[#171717]/70 p-5 backdrop-blur-sm"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setShowCreate(false);
                        }
                    }}
                >
                    <div className="modal-panel w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
                        <div className="bg-[#171717] p-7 text-white">
                            <div className="flex items-center justify-between">
                                <span className="text-[9px] font-semibold tracking-[.2em] text-[#DFAC17]">
                                    NEW PUBLICATION
                                </span>

                                <button
                                    onClick={() => setShowCreate(false)}
                                    className="interactive-button text-xl text-white/60"
                                    aria-label="Close"
                                >
                                    ×
                                </button>
                            </div>

                            <h2 className="mt-4 font-serif text-3xl">
                                Create a publication.
                            </h2>

                            <p className="mt-2 text-xs text-white/50">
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
                                    onChange={(e) =>
                                        setTitle(e.target.value)
                                    }
                                    required
                                    minLength={2}
                                    maxLength={200}
                                    placeholder="e.g. Evolution Issue 09"
                                    className="w-full rounded-lg border border-[#E8E3D8] bg-white px-4 py-3 text-sm outline-none focus:border-[#DFAC17]"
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
                                    className="w-full resize-none rounded-lg border border-[#E8E3D8] bg-white p-4 text-sm outline-none focus:border-[#DFAC17]"
                                />
                            </div>

                            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={() => setShowCreate(false)}
                                    className="interactive-button rounded-lg border border-[#E8E3D8] bg-white px-5 py-3 text-xs font-semibold"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={
                                        creating ||
                                        title.trim().length < 2
                                    }
                                    className="interactive-button rounded-lg bg-[#DFAC17] px-6 py-3 text-xs font-semibold text-[#171717] disabled:opacity-50"
                                >
                                    {creating
                                        ? "Creating..."
                                        : "Create publication →"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
