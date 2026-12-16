
const apiUrl = process.env.API_URL;

if (!apiUrl) {
  throw new Error("API_URL environment variable is not configured.");
}

export const API_URL: string = apiUrl;
