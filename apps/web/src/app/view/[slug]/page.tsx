import { notFound } from "next/navigation";
import PublicFlipbookReader from "@/components/public-flipbook-reader";

export const instant = false;

interface MagazinePage {
    pageNumber: number;
    imageUrl: string;
}

interface MagazineResponse {
    success: boolean;
    data: {
        id: string;
        title: string;
        description: string;
        slug: string;
        status: string;
        pageCount: number;
        pages: MagazinePage[];
    };
}

export default async function PublicMagazinePage({
    params,
}: {
    params: Promise<{ slug: string }>;
}) {
    const { slug } = await params;
    const apiUrl = process.env.API_URL;

    if (!apiUrl) {
        throw new Error("API_URL environment variable is not configured.");
    }

    const response = await fetch(
        `${apiUrl}/api/v1/public/magazines/${encodeURIComponent(slug)}`,
        {
            cache: "no-store",
        }
    );

    if (response.status === 404) {
        notFound();
    }

    if (!response.ok) {
        throw new Error("Unable to retrieve the published magazine.");
    }

    const result: MagazineResponse = await response.json();

    if (!result.success || !result.data) {
        notFound();
    }

    const magazine = result.data;

    const pages = magazine.pages.map((page) => ({
        ...page,
        imageUrl: new URL(page.imageUrl, apiUrl).toString(),
    }));

    return (
        <PublicFlipbookReader
            title={magazine.title}
            description={magazine.description}
            pages={pages}
        />
    );
}