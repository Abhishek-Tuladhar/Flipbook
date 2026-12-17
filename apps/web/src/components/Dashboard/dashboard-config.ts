
import {
    ArrowUpRight,
    Bell,
    BookOpen,
    CalendarDays,
    ChartNoAxesColumn,
    Clock3,
    FileText,
    Globe2,
    Images,
    Layers3,
    LayoutDashboard,
    LogOut,
    Menu,
    Plus,
    RefreshCw,
    Search,
    Settings2,
    Tags,
    Upload,
    UsersRound,
    X,
    type LucideIcon,
} from "lucide-react";

import type { IconName, MagazineStatus } from "./dashboard.types";

/* -------------------------------------------------------------------------- */
/* Lucide React icons                                                         */
/* -------------------------------------------------------------------------- */

export const ICONS: Record<IconName, LucideIcon> = {
    overview: LayoutDashboard,
    magazine: BookOpen,
    articles: FileText,
    issues: Layers3,
    authors: UsersRound,
    calendar: CalendarDays,
    analytics: ChartNoAxesColumn,
    media: Images,
    ads: Tags,
    settings: Settings2,
    search: Search,
    bell: Bell,
    plus: Plus,
    logout: LogOut,
    globe: Globe2,
    menu: Menu,
    close: X,
    arrow: ArrowUpRight,
    clock: Clock3,
    refresh: RefreshCw,
    upload: Upload,
};

/* -------------------------------------------------------------------------- */
/* Navigation                                                                 */
/* -------------------------------------------------------------------------- */

export interface NavigationItem {
    label: string;
    icon: IconName;
    active: boolean;
}

export interface NavigationGroup {
    section: string;
    items: NavigationItem[];
}

export const navigation: NavigationGroup[] = [
    {
        section: "Workspace",
        items: [
            { label: "Overview", icon: "overview", active: true },
            { label: "Magazine", icon: "magazine", active: false },
            { label: "Articles", icon: "articles", active: false },
            { label: "Issues & Editions", icon: "issues", active: false },
            { label: "Authors & Contributors", icon: "authors", active: false },
            { label: "Publishing Calendar", icon: "calendar", active: false },
        ],
    },
    {
        section: "Insights & management",
        items: [
            { label: "Analytics", icon: "analytics", active: false },
            { label: "Media Library", icon: "media", active: false },
            { label: "Advertisements", icon: "ads", active: false },
            { label: "Settings", icon: "settings", active: false },
        ],
    },
];

/* -------------------------------------------------------------------------- */
/* Publication status styles                                                  */
/* -------------------------------------------------------------------------- */

export const statusStyles: Record<MagazineStatus, string> = {
    published: "bg-[#171717] text-white",
    ready: "bg-[#DFAC17]/25 text-[#171717]",
    draft: "bg-[#ECE9E0] text-[#333333]",
    processing: "bg-blue-50 text-blue-700",
    failed: "bg-red-50 text-red-700",
};

export const statusColors: Record<MagazineStatus, string> = {
    published: "#171717",
    ready: "#DFAC17",
    processing: "#EBD48A",
    draft: "#D9D5C9",
    failed: "#E5484D",
};

export const statusProgress: Record<MagazineStatus, number> = {
    draft: 15,
    processing: 55,
    ready: 85,
    published: 100,
    failed: 100,
};

/* -------------------------------------------------------------------------- */
/* Sample analytics data                                                      */
/* -------------------------------------------------------------------------- */

export const SAMPLE_MONTHS = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export const SAMPLE_SERIES = {
    views: [
        3200, 4100, 3800, 5200, 6100, 5800,
        7200, 6900, 8400, 9100, 8800, 10400,
    ],
    unique: [
        2100, 2800, 2600, 3500, 4100, 3900,
        4800, 4600, 5600, 6100, 5900, 7000,
    ],
};

export const SAMPLE_COUNTRIES = [
    { code: "NP", name: "Nepal", views: 12400, share: 28 },
    { code: "IN", name: "India", views: 9100, share: 21 },
    { code: "US", name: "United States", views: 7600, share: 17 },
    { code: "AE", name: "UAE", views: 5200, share: 12 },
    { code: "GB", name: "United Kingdom", views: 4400, share: 10 },
];

export const SAMPLE_HOTSPOTS = [
    { name: "Nepal", x: 264, y: 62, views: 12400 },
    { name: "India", x: 258, y: 70, views: 9100 },
    { name: "United States", x: 80, y: 51, views: 7600 },
    { name: "UAE", x: 234, y: 66, views: 5200 },
    { name: "United Kingdom", x: 178, y: 37, views: 4400 },
    { name: "Australia", x: 314, y: 114, views: 3900 },
    { name: "Germany", x: 190, y: 39, views: 3100 },
    { name: "Japan", x: 319, y: 54, views: 2600 },
    { name: "Brazil", x: 130, y: 104, views: 1900 },
    { name: "Canada", x: 80, y: 34, views: 1700 },
    { name: "South Africa", x: 204, y: 119, views: 900 },
];

export const SAMPLE_REFERRERS = [
    { code: "WA", name: "WhatsApp", share: 38, color: "#DFAC17" },
    { code: "FB", name: "Facebook", share: 24, color: "#171717" },
    { code: "DI", name: "Direct", share: 18, color: "#EBD48A" },
    { code: "EM", name: "Email", share: 12, color: "#B9B4A6" },
    { code: "GO", name: "Google", share: 8, color: "#7A7667" },
];

/* -------------------------------------------------------------------------- */
/* Simplified continent outlines for the dotted map                           */
/* -------------------------------------------------------------------------- */

export const LAND = [
    "12,24 40,20 60,18 85,18 100,22 118,30 125,40 113,45 104,52 99,60 100,65 90,61 83,64 82,70 92,74 98,80 103,83 97,82 90,77 80,70 72,64 66,59 56,50 56,42 45,32 30,30 15,30",
    "125,30 135,30 160,20 160,8 130,7 110,12 125,22",
    "102,82 118,79 130,90 145,96 142,105 132,116 122,128 115,135 112,145 106,140 108,125 110,108 99,95 100,88",
    "163,69 170,55 190,53 212,59 223,78 231,79 220,93 220,105 213,116 200,125 194,112 192,96 189,86 172,86 163,76",
    "170,54 171,46 177,43 181,40 186,37 189,35 190,31 186,29 190,22 200,19 212,18 222,22 235,22 245,20 258,16 275,14 295,13 315,16 335,18 350,21 358,26 345,30 338,36 333,42 328,46 318,44 312,50 308,56 303,60 300,66 292,69 288,70 286,78 284,86 280,82 278,76 274,70 270,66 262,74 258,82 254,76 251,70 246,66 238,64 234,68 236,72 232,74 224,78 218,66 214,60 216,54 210,52 207,53 205,50 203,49 199,52 196,47 192,46 186,45 183,47 178,49 176,52 172,55",
    "294,112 310,102 322,101 333,116 327,128 315,125 295,124",
    "175,40 177,32 181,37",
    "310,58 320,54 322,46 316,50",
    "282,92 300,92 312,96 296,98 284,96",
];
