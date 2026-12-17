
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { API_URL } from "@/lib/api";

interface RouteContext {
    params: Promise<{
        id: string;
    }>;
}

export async function POST(
    _request: Request,
    context: RouteContext,
) {
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get("flipbook_session")?.value;

        if (!token) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Authentication required. Please log in.",
                },
                { status: 401 },
            );
        }

        const { id } = await context.params;

        if (!id) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Magazine ID is required.",
                },
                { status: 400 },
            );
        }

        const response = await fetch(
            `${API_URL}/api/v1/magazines/${encodeURIComponent(id)}/unpublish`,
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                cache: "no-store",
            },
        );

        const result = await response.json();

        return NextResponse.json(result, {
            status: response.status,
        });
    } catch {
        return NextResponse.json(
            {
                success: false,
                message: "Unable to unpublish this magazine.",
            },
            { status: 500 },
        );
    }
}
