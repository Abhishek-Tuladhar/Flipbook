
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { API_URL } from "@/lib/api";

interface RegisterRequest {
    name: string;
    email: string;
    password: string;
}

interface RegisterResponse {
    success: boolean;
    message?: string;
    data?: {
        user: {
            id: string;
            name: string;
            email: string;
            role: "user" | "admin";
            createdAt: string;
        };
        accessToken: string;
    };
}

export async function POST(request: Request) {
    try {
        const body = (await request.json()) as RegisterRequest;

        if (
            typeof body.name !== "string" ||
            typeof body.email !== "string" ||
            typeof body.password !== "string"
        ) {
            return NextResponse.json(
                { message: "Please provide valid registration details." },
                { status: 400 },
            );
        }

        const name = body.name.trim();
        const email = body.email.trim().toLowerCase();

        if (name.length < 2 || name.length > 100) {
            return NextResponse.json(
                { message: "Name must be between 2 and 100 characters." },
                { status: 400 },
            );
        }

        if (body.password.length < 8 || body.password.length > 128) {
            return NextResponse.json(
                { message: "Password must be between 8 and 128 characters." },
                { status: 400 },
            );
        }

        const apiResponse = await fetch(`${API_URL}/api/v1/auth/register`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                name,
                email,
                password: body.password,
            }),
            cache: "no-store",
        });

        const result = (await apiResponse.json()) as RegisterResponse;

        if (!apiResponse.ok || !result.data?.accessToken) {
            return NextResponse.json(
                {
                    message: result.message ?? "Unable to create your account.",
                },
                { status: apiResponse.status || 500 },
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

        return NextResponse.json(
            {
                success: true,
                message: result.message ?? "Account created successfully.",
                user: result.data.user,
            },
            { status: 201 },
        );
    } catch {
        return NextResponse.json(
            { message: "Unable to connect to the registration service." },
            { status: 500 },
        );
    }
}
