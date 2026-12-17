
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { API_URL } from "@/lib/api";

const MAX_PDF_SIZE = 20 * 1024 * 1024;

interface RouteContext {
    params: Promise<{
        id: string;
    }>;
}

export async function POST(
    request: Request,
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

        const incomingFormData = await request.formData();
        const file = incomingFormData.get("file");

        if (!(file instanceof File)) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Please select a PDF file.",
                },
                { status: 400 },
            );
        }

        if (!file.name.toLowerCase().endsWith(".pdf") ||
            file.type !== "application/pdf") {
            return NextResponse.json(
                {
                    success: false,
                    message: "Only PDF files are allowed.",
                },
                { status: 400 },
            );
        }

        if (file.size === 0) {
            return NextResponse.json(
                {
                    success: false,
                    message: "The selected PDF is empty.",
                },
                { status: 400 },
            );
        }

        if (file.size > MAX_PDF_SIZE) {
            return NextResponse.json(
                {
                    success: false,
                    message: "PDF cannot exceed 20 MB.",
                },
                { status: 413 },
            );
        }

        const formData = new FormData();
        formData.append("file", file, file.name);

        const response = await fetch(
            `${API_URL}/api/v1/magazines/${encodeURIComponent(id)}/upload`,
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                body: formData,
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
                message: "Unable to upload the PDF. Please try again.",
            },
            { status: 500 },
        );
    }
}
