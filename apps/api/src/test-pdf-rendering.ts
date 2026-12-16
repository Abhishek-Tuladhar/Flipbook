
import { renderPdfPages } from "./utils/pdf-rendering.js";

async function testPdfRendering() {
  try {
    console.log("Starting PDF rendering test...");

    const result = await renderPdfPages(
      "uploads/9793a462-4628-4d6f-bf61-735b0fb5c724.pdf"
    );

    console.log("\nPDF rendering successful!");
    console.log("Cover image:", result.coverImagePath);
    console.log("Total rendered pages:", result.pages.length);
    console.log("Rendered pages:", result.pages);
  } catch (error) {
    console.error("\nPDF rendering failed:", error);
    process.exitCode = 1;
  }
}

testPdfRendering();
