
export type MagazineStatus =
    | "draft"
    | "processing"
    | "ready"
    | "published"
    | "failed";

export interface MagazinePage {
    pageNumber: number;
    imageUrl: string;
}

export interface Magazine {
    _id: string;
    id?: string;

    title: string;
    description?: string;

    status: MagazineStatus;

    slug?: string;
    pdfUrl?: string;
    coverImageUrl?: string;

    pages?: MagazinePage[];
    pageCount: number;

    publishedAt?: string;
    createdAt: string;
    updatedAt?: string;
}

export interface DashboardClientProps {
    initialMagazines: Magazine[];
    initialError: string;
    apiUrl: string;
}

export interface SidebarProps {
    mobileMenu: boolean;
    onCloseMobileMenu: () => void;
    onLogout: () => void;
    loggingOut: boolean;
}

export type IconName =
    | "overview"
    | "magazine"
    | "articles"
    | "issues"
    | "authors"
    | "calendar"
    | "analytics"
    | "media"
    | "ads"
    | "settings"
    | "search"
    | "bell"
    | "plus"
    | "logout"
    | "globe"
    | "menu"
    | "close"
    | "arrow"
    | "clock"
    | "refresh"
    | "upload";

export interface Hotspot {
    name: string;
    x: number;
    y: number;
    views: number;
}

export interface MagazineApiResponse {
    success: boolean;
    data?: Magazine;
    message?: string;
}

export interface MagazinesApiResponse {
    success: boolean;
    data?: Magazine[];
    message?: string;
}
