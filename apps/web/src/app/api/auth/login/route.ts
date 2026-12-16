
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { API_URL } from "@/lib/api";

interface LoginRequest {
    email: string;
    password: string;
}

interface LoginResponse {
    success: boolean;
    data?: {
        user: {
            id: string;
            name: string;
            email: string;
            role: "user" | "admin";
        };
        accessToken: string;
    };
    message?: string;
}

export async function POST(request: Request) {
    try {
        const body = (await request.json()) as LoginRequest;

        if (
            typeof body.email !== "string" ||
            typeof body.password !== "string" ||
            !body.email.trim() ||
            !body.password
        ) {
            return NextResponse.json(
                { message: "Email and password are required." },
                { status: 400 },
            );
        }

        const apiResponse = await fetch(`${API_URL}/api/v1/auth/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                email: body.email.trim(),
                password: body.password,
            }),
            cache: "no-store",
        });

        const result = (await apiResponse.json()) as LoginResponse;

        if (!apiResponse.ok || !result.data?.accessToken) {
            return NextResponse.json(
                {
                    message: result.message ?? "Invalid email or password.",
                },
                { status: apiResponse.status || 401 },
            );
        }

        const cookieStore = await cookies();

        cookieStore.set("flipbook_session", result.data.accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            maxAge: 7 * 24 * 60 * 60,
        });

        return NextResponse.json({
            success: true,
            user: result.data.user,
        });
    } catch {
        return NextResponse.json(
            { message: "Unable to connect to the authentication service." },
            { status: 500 },
        );
    }
}
