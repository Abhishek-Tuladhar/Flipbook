
"use client";

import { useEffect } from "react";

import { ICONS, navigation } from "./dashboard-config";
import type { SidebarProps } from "./dashboard.types";

export default function Sidebar({
    mobileMenu,
    onCloseMobileMenu,
    onLogout,
    loggingOut,
}: SidebarProps) {
    useEffect(() => {
        if (!mobileMenu) return;

        const previousOverflow = document.body.style.overflow;

        document.body.style.overflow = "hidden";

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                onCloseMobileMenu();
            }
        }

        window.addEventListener("keydown", handleKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [mobileMenu, onCloseMobileMenu]);

    function renderIcon(name: keyof typeof ICONS) {
        const LucideIcon = ICONS[name];

        return (
            <LucideIcon
                size={18}
                strokeWidth={1.8}
                aria-hidden="true"
            />
        );
    }

    return (
        <>
            {/* MOBILE DRAWER */}

            <aside
                id="mobile-dashboard-navigation"
                aria-label="Mobile navigation"
                aria-hidden={!mobileMenu}
                className={`fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col rounded-r-[28px] bg-white p-5 shadow-2xl transition-transform duration-300 lg:hidden ${mobileMenu
                        ? "translate-x-0"
                        : "-translate-x-full pointer-events-none"
                    }`}
            >
                {/* BRAND */}

                <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#171717] text-lg font-bold text-[#DFAC17]">
                        E
                    </div>

                    <div>
                        <p className="font-serif text-base font-semibold text-[#171717]">
                            Evolution
                        </p>

                        <p className="text-[11px] text-[#858585]">
                            Magazine workspace
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onCloseMobileMenu}
                        className="rail-button ml-auto flex h-9 w-9 items-center justify-center rounded-full bg-[#F5F5F2]"
                        aria-label="Close navigation"
                    >
                        {renderIcon("close")}
                    </button>
                </div>

                {/* NAVIGATION */}

                <nav className="dashboard-scroll mt-7 flex-1 space-y-6 overflow-y-auto">
                    {navigation.map((group) => (
                        <div key={group.section}>
                            <p className="mb-2 px-3 text-[11px] font-medium text-[#858585]">
                                {group.section}
                            </p>

                            <div className="space-y-1">
                                {group.items.map((item) => (
                                    <button
                                        key={item.label}
                                        type="button"
                                        disabled={!item.active}
                                        onClick={onCloseMobileMenu}
                                        aria-current={
                                            item.active ? "page" : undefined
                                        }
                                        className={`flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left text-sm transition ${item.active
                                                ? "bg-[#171717] font-medium text-white"
                                                : "text-[#858585] hover:bg-[#F5F5F2] disabled:cursor-not-allowed"
                                            }`}
                                    >
                                        {renderIcon(item.icon)}

                                        <span>{item.label}</span>

                                        {!item.active && (
                                            <span className="ml-auto text-[10px] text-[#B5B1A4]">
                                                Soon
                                            </span>
                                        )}
                                    </button>
                                ))}
                            </div>
                        </div>
                    ))}
                </nav>

                {/* MOBILE LOGOUT */}

                <button
                    type="button"
                    onClick={onLogout}
                    disabled={loggingOut}
                    className="interactive-button mt-4 flex w-full items-center gap-3 rounded-2xl bg-[#F5F5F2] px-3 py-3 text-sm text-[#333333] disabled:opacity-50"
                >
                    {renderIcon("logout")}

                    {loggingOut ? "Signing out..." : "Sign out"}
                </button>
            </aside>

            {/* MOBILE OVERLAY */}

            {mobileMenu && (
                <button
                    type="button"
                    className="fixed inset-0 z-40 cursor-default bg-black/40 lg:hidden"
                    onClick={onCloseMobileMenu}
                    aria-label="Close navigation menu"
                    tabIndex={-1}
                />
            )}

            {/* DESKTOP SIDEBAR */}

            <aside className="relative hidden w-[88px] shrink-0 lg:block">
                <div
                    className="
                        group/sidebar
                        absolute inset-y-0 left-0 z-40
                        flex w-[88px] flex-col
                        items-center
                        rounded-l-[28px]
                        overflow-hidden
                        bg-white
                        py-7
                        shadow-none
                        transition-[width,border-radius,box-shadow]
                        duration-300
                        ease-in-out

                        hover:w-[280px]
                        hover:shadow-2xl

                        focus-within:w-[280px]
                        focus-within:shadow-2xl
                    "
                >
                    {/* BRAND */}

                    <div className="flex shrink-0 items-center gap-3 px-[18px]">
                        <div
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#171717] text-lg font-bold text-[#DFAC17]"
                            title="Evolution Magazine"
                        >
                            E
                        </div>

                        <div className="hidden whitespace-nowrap opacity-0 transition-opacity duration-200 group-hover/sidebar:block group-hover/sidebar:opacity-100 group-focus-within/sidebar:block group-focus-within/sidebar:opacity-100">
                            <p className="font-serif text-base font-semibold text-[#171717]">
                                Evolution
                            </p>

                            <p className="text-[11px] text-[#858585]">
                                Magazine workspace
                            </p>
                        </div>
                    </div>

                    {/* NAVIGATION */}

                    <nav
                        className="
                            mt-9 flex flex-1 flex-col
                            items-center gap-2.5
                            overflow-y-auto overflow-x-hidden
                            group-hover/sidebar:items-stretch
                            group-focus-within/sidebar:items-stretch
                        "
                        aria-label="Primary navigation"
                    >
                        {navigation.map((group) => (
                            <div key={group.section} className="w-full">
                                {/* SECTION TITLE */}

                                <p className="mb-2 hidden whitespace-nowrap px-6 text-[11px] font-medium text-[#858585] group-hover/sidebar:block group-focus-within/sidebar:block">
                                    {group.section}
                                </p>

                                {/* NAVIGATION ITEMS */}

                                <div
                                    className="
                                        flex flex-col items-center gap-2.5
                                        group-hover/sidebar:items-stretch
                                        group-focus-within/sidebar:items-stretch
                                    "
                                >
                                    {group.items.map((item) => (
                                        <button
                                            key={item.label}
                                            type="button"
                                            disabled={!item.active}
                                            title={
                                                item.active
                                                    ? item.label
                                                    : `${item.label} (coming soon)`
                                            }
                                            aria-label={item.label}
                                            aria-current={
                                                item.active
                                                    ? "page"
                                                    : undefined
                                            }
                                            className={`
                                                rail-button
                                                mx-auto
                                                flex h-11 w-11 shrink-0
                                                items-center justify-center
                                                gap-3 rounded-full
                                                transition-all duration-200

                                                group-hover/sidebar:mx-5
                                                group-hover/sidebar:w-auto
                                                group-hover/sidebar:justify-start
                                                group-hover/sidebar:px-3

                                                group-focus-within/sidebar:mx-5
                                                group-focus-within/sidebar:w-auto
                                                group-focus-within/sidebar:justify-start
                                                group-focus-within/sidebar:px-3

                                                ${item.active
                                                    ? "bg-[#171717] text-white shadow-lg shadow-black/15"
                                                    : "bg-white/70 text-[#858585] hover:bg-white hover:text-[#171717] disabled:cursor-not-allowed"
                                                }
                                            `}
                                        >
                                            {renderIcon(item.icon)}

                                            <span className="hidden whitespace-nowrap text-sm group-hover/sidebar:inline group-focus-within/sidebar:inline">
                                                {item.label}
                                            </span>

                                            {!item.active && (
                                                <span className="ml-auto hidden whitespace-nowrap text-[10px] text-[#B5B1A4] group-hover/sidebar:inline group-focus-within/sidebar:inline">
                                                    Soon
                                                </span>
                                            )}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </nav>

                    {/* DESKTOP LOGOUT */}

                    <button
                        type="button"
                        onClick={onLogout}
                        disabled={loggingOut}
                        title={loggingOut ? "Signing out..." : "Sign out"}
                        aria-label="Sign out"
                        className="
                            rail-button
                            mx-auto mt-auto
                            flex h-11 w-11 shrink-0
                            items-center justify-center gap-3
                            rounded-full
                            bg-white/70
                            text-[#858585]
                            transition
                            hover:bg-white hover:text-[#171717]
                            disabled:opacity-50

                            group-hover/sidebar:mx-5
                            group-hover/sidebar:w-auto
                            group-hover/sidebar:justify-start
                            group-hover/sidebar:px-3

                            group-focus-within/sidebar:mx-5
                            group-focus-within/sidebar:w-auto
                            group-focus-within/sidebar:justify-start
                            group-focus-within/sidebar:px-3
                        "
                    >
                        {renderIcon("logout")}

                        <span className="hidden whitespace-nowrap text-sm group-hover/sidebar:inline group-focus-within/sidebar:inline">
                            {loggingOut ? "Signing out..." : "Sign out"}
                        </span>
                    </button>
                </div>
            </aside>
        </>
    );
}
