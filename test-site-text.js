// test-site-text.js
console.log("✅ Script started");
import fetch from "node-fetch";
import * as cheerio from "cheerio";

async function extractSiteText(url) {
  try {
    const fullUrl = url.startsWith("http") ? url : `https://${url}`;
    console.log(`🌐 Fetching ${fullUrl}`);

    const res = await fetch(fullUrl, { timeout: 10000 });
    const html = await res.text();
    const $ = cheerio.load(html);

    const title = $("title").text();
    const metaDesc = $('meta[name="description"]').attr("content") || "";
    const headings = $("h1,h2,h3")
      .map((_, el) => $(el).text())
      .get()
      .join(" | ");
    const paragraphs = $("p")
      .map((_, el) => $(el).text())
      .get()
      .join(" ");

    const text = `${title}. ${metaDesc}. ${headings}. ${paragraphs}`;
    const cleanText = text.replace(/\s+/g, " ").trim().slice(0, 1500);

    console.log("\n🧠 Extracted site text:\n");
    console.log(cleanText || "(no text found)");
    console.log("\n✅ Done.\n");
  } catch (err) {
    console.error("❌ Error fetching or parsing site:", err);
  }
}

// This line is crucial — it actually runs the function
const argUrl = process.argv[2] || "feedz.co";
extractSiteText(argUrl);
