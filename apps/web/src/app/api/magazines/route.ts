
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { API_URL } from "@/lib/api";

async function forwardRequest(
    method: "GET" | "POST",
    body?: unknown,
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

        const response = await fetch(
            `${API_URL}/api/v1/magazines`,
            {
                method,
                headers: {
                    Authorization: `Bearer ${token}`,
                    ...(body !== undefined
                        ? { "Content-Type": "application/json" }
                        : {}),
                },
                ...(body !== undefined
                    ? { body: JSON.stringify(body) }
                    : {}),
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
                message: "Unable to connect to the magazine service.",
            },
            { status: 500 },
        );
    }
}

export async function GET() {
    return forwardRequest("GET");
}

export async function POST(request: Request) {
    try {
        const body: unknown = await request.json();

        return forwardRequest("POST", body);
    } catch {
        return NextResponse.json(
            {
                success: false,
                message: "Invalid request body.",
            },
            { status: 400 },
        );
    }
}
