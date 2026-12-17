
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { API_URL } from "@/lib/api";
import DashboardClient from "@/components/Dashboard/dashboard-client";

export const instant = false;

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

interface MagazineResponse {
    success: boolean;
    data?: Magazine[];
    message?: string;
}

export default async function DashboardPage() {
    const cookieStore = await cookies();
    const token = cookieStore.get("flipbook_session")?.value;

    if (!token) {
        redirect("/login");
    }

    let magazines: Magazine[] = [];
    let error = "";

    try {
        const response = await fetch(`${API_URL}/api/v1/magazines`, {
            headers: {
                Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
        });

        if (response.status === 401 || response.status === 403) {
            redirect("/login");
        }

        const result = (await response.json()) as MagazineResponse;

        if (!response.ok || !result.success) {
            error = result.message ?? "Unable to load magazines.";
        } else {
            magazines = result.data ?? [];
        }
    } catch {
        error = "Unable to connect to the magazine service.";
    }

    return (
        <DashboardClient
            initialMagazines={magazines}
            initialError={error}
            apiUrl={API_URL}
        />
    );
}
