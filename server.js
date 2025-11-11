// Simple Express server to serve landing page + handle report generation
import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import fetch from "node-fetch";
import * as cheerio from "cheerio";
import OpenAI from "openai";
import puppeteer from "puppeteer";

// Basic setup
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());

// OpenAI setup
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// ============================================
// ROUTES FIRST (BEFORE STATIC FILES)
// ============================================

// Root route
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
});

// Loading page
app.get("/loading", (req, res) => {
    res.sendFile(path.join(__dirname, "loading.html"));
});

// Report page
app.get("/report", (req, res) => {
    res.sendFile(path.join(__dirname, "report.html"));
});

// ============================================
// API ENDPOINTS
// ============================================

// Function to extract site text (concise version - first 2 sentences)
async function extractSiteText(url) {
  try {
    const fullUrl = url.startsWith("http") ? url : `https://${url}`;
    console.log(`🌐 Fetching: ${fullUrl}`);

    // Try Cheerio first
    const res = await fetch(fullUrl, { timeout: 8000 });
    const html = await res.text();
    const $ = cheerio.load(html);
    
    const title = $("title").text();
    const metaDesc = $('meta[name="description"]').attr("content") || "";
    const h1 = $("h1").first().text();
    const firstP = $("p").first().text();
    
    // Build concise description
    let text = `${title}. ${metaDesc}. ${h1}. ${firstP}`;
    text = text.replace(/\s+/g, " ").trim();
    
    // Extract first 2 sentences
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [];
    const firstTwoSentences = sentences.slice(0, 2).join(" ");

    if (firstTwoSentences.length > 100) {
      console.log(`✅ Cheerio worked: "${firstTwoSentences.slice(0, 100)}..."`);
      return firstTwoSentences.slice(0, 500);
    }

    // Fallback: use Puppeteer but still limit
    console.log("⚠️ Cheerio found little content — trying Puppeteer...");
    const browser = await puppeteer.launch({ headless: "new" });
    const page = await browser.newPage();
    await page.goto(fullUrl, { waitUntil: "networkidle2", timeout: 20000 });
    const fullText = await page.evaluate(() => document.body.innerText);
    await browser.close();

    // Extract first 2 sentences from puppeteer text
    const cleanText = fullText.replace(/\s+/g, " ").trim();
    const puppeteerSentences = cleanText.match(/[^.!?]+[.!?]+/g) || [];
    const result = puppeteerSentences.slice(0, 2).join(" ").slice(0, 500);
    
    console.log(`🧠 Puppeteer extracted: "${result.slice(0, 100)}..."`);
    return result;
  } catch (err) {
    console.error("❌ Error fetching site text:", err);
    return "Website content unavailable.";
  }
}

// Generate report prompt
function generateReportPrompt(companyDescription) {
  return `You are an AI search analyst. Generate a visibility report for this company.

COMPANY DESCRIPTION:
${companyDescription}

YOUR TASK:
Analyze their business and identify 3 realistic search queries where they could rank in ChatGPT/Claude/Perplexity.

CRITICAL RULES:
1. Queries must be NATURAL - like real people searching
   ✅ Good: "how to find recently funded startups for sales"
   ✅ Good: "tools to identify companies hiring engineers"
   ❌ Bad: "revolutionary AI-powered lead generation platform"
   ❌ Bad: Generic slogans or marketing copy

2. Use this style (short, functional, natural):
   - "how to [action]"
   - "[tool/solution] for [use case]"
   - "[competitor] alternative for [specific need]"
   - "[category] tools that [specific capability]"

3. Volume estimates (be realistic):
   - Query 1: 800-1,500/month (broader)
   - Query 2: 500-900/month (mid-funnel)
   - Query 3: 300-600/month (niche)

4. Competition levels:
   - Low = 1-2 tools typically cited
   - Medium = 3-4 tools cited
   - High = 5+ tools cited

OUTPUT FORMAT (JSON):
{
  "companyName": "extracted from description",
  "category": "their actual category (e.g. 'Sales Intelligence', 'Dev Tools')",
  "totalMissedSearches": "sum of all 3 query volumes",
  "summary": "2-3 sentences: what their buyers search for and why they're missing",
  "opportunities": [
    {
      "query": "realistic natural search query",
      "volume": 1200,
      "competition": "Low",
      "competitorsCount": 2,
      "hasContent": true,
      "whyWinnable": "Specific reason tied to their actual capabilities (1 sentence)",
      "actionableSteps": [
        "Add FAQ answering: [specific question]",
        "Create comparison page: [specific comparison]",
        "Build glossary covering: [specific terms]"
      ]
    }
  ],
  "totalOpportunity": {
    "monthlySearches": 2600,
    "yearlySearches": 31200,
    "estimatedMonthlyLeads": 130,
    "estimatedYearlyLeads": 1560
  },
  "actionPlan": [
    "Create Q&A pages matching real buyer prompts",
    "Build a category glossary using domain terms",
    "Add llm.txt for LLM crawlers explaining your datasets",
    "Include 3-5 AI keywords based on buyer intent from queries above"
  ],
  "nextStep": "[CompanyName] isn't yet cited in AI answers — Waldium shows exactly where you're missing and how to fix it in minutes."
}

EXAMPLES OF GOOD QUERIES BY CATEGORY:

Dev Tools:
- "nextjs auth libraries comparison"
- "how to add stripe to react app"
- "supabase vs firebase for startups"

Sales/Marketing Tools:
- "tools to find companies hiring sales reps"
- "how to identify recently funded startups"
- "apollo alternatives for small teams"

HR/Recruiting:
- "ats systems for early stage startups"
- "how to automate candidate screening"
- "greenhouse vs lever pricing"

IMPORTANT:
- Calculate totalOpportunity by summing all query volumes
- estimatedMonthlyLeads = totalOpportunity.monthlySearches * 0.05
- estimatedYearlyLeads = estimatedMonthlyLeads * 12
- actionPlan should have 4 bullet points
- nextStep should mention the company name

Now analyze this company and generate their report.

Return ONLY valid JSON, no other text.`;
}

// Main API endpoint: Generate report
app.post("/api/generate-report", async (req, res) => {
  try {
    const { email, website } = req.body;
    console.log(`\n📝 Generating report for: ${website}`);

    // Step 1: Extract site text
    console.log("🌐 Step 1: Extracting site text...");
    const siteText = await extractSiteText(website);

    if (siteText === "Website content unavailable.") {
      return res.status(400).json({ error: "Could not fetch website content" });
    }

    // Step 2: Generate report with OpenAI
    console.log("🤖 Step 2: Calling OpenAI...");
    const prompt = generateReportPrompt(siteText);

    const completion = await client.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are an AI search analyst. Always return valid JSON."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.7,
      response_format: { type: "json_object" }
    });

    const reportData = JSON.parse(completion.choices[0].message.content);
    console.log("✅ Report generated:", reportData.companyName);

    // Return report
    res.json({
      success: true,
      email,
      website,
      data: reportData
    });

  } catch (err) {
    console.error("❌ Error generating report:", err);
    res.status(500).json({ error: "Failed to generate report", message: err.message });
  }
});

// Test route (keep for debugging)
app.post("/api/test-site-text", async (req, res) => {
  try {
    const { website } = req.body;
    console.log(`🧠 Testing site text extraction for: ${website}`);
    const siteText = await extractSiteText(website);
    console.log("✅ Extracted:", siteText.slice(0, 200) + "...");
    res.json({ siteText });
  } catch (err) {
    console.error("❌ Error extracting site text:", err);
    res.status(500).json({ error: "Failed to extract site text." });
  }
});

// ============================================
// STATIC FILES LAST
// ============================================
app.use(express.static(__dirname));

// ============================================
// START SERVER
// ============================================
app.listen(PORT, () => {
  console.log("");
  console.log("🚀 Waldium Report Tool");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log(`📡 Server running at: http://localhost:${PORT}`);
  console.log(`🔑 OpenAI: ${process.env.OPENAI_API_KEY ? '✅ Connected' : '❌ Missing'}`);
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("");
  console.log("Press Ctrl+C to stop");
  console.log("");
});