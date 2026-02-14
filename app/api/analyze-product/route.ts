import { NextRequest, NextResponse } from "next/server";

export interface ProductAnalysisResult {
  url: string;
  trustScore: number;
  verdict: "safe" | "suspicious" | "dangerous";
  checks: { name: string; passed: boolean; description: string }[];
  warnings: string[];
  productInfo: {
    title: string | null;
    description: string | null;
    price: string | null;
    images: string[];
    seller: string | null;
    rating: string | null;
    statusCode: number | null;
    responseTime: number | null;
    finalUrl: string | null;
    platform: string | null;
  };
  details: {
    priceAnalysis: {
      hasPriceIndicator: boolean;
      suspiciouslyLow: boolean;
      massiveDiscount: boolean;
      notes: string;
    };
    sellerSignals: {
      urgencyTactics: boolean;
      limitedTimeClaims: boolean;
      fakeScarcity: boolean;
      notes: string;
    };
    contentQuality: {
      grammarIssues: boolean;
      excessiveCaps: boolean;
      excessiveExclamation: boolean;
      notes: string;
    };
    trustSignals: {
      noReturnPolicy: boolean;
      noContactInfo: boolean;
      suspiciousPaymentOnly: boolean;
      notes: string;
    };
    domainAnalysis: {
      isKnownPlatform: boolean;
      platformName: string | null;
      isHttps: boolean;
      domainAge: string;
      notes: string;
    };
  };
}

const KNOWN_PLATFORMS: Record<string, string> = {
  "amazon.com": "Amazon",
  "amazon.in": "Amazon India",
  "amazon.co.uk": "Amazon UK",
  "amazon.de": "Amazon Germany",
  "amazon.co.jp": "Amazon Japan",
  "flipkart.com": "Flipkart",
  "ebay.com": "eBay",
  "walmart.com": "Walmart",
  "target.com": "Target",
  "bestbuy.com": "Best Buy",
  "etsy.com": "Etsy",
  "alibaba.com": "Alibaba",
  "aliexpress.com": "AliExpress",
  "shopify.com": "Shopify",
  "myntra.com": "Myntra",
  "snapdeal.com": "Snapdeal",
  "meesho.com": "Meesho",
  "ajio.com": "AJIO",
  "tatacliq.com": "Tata CLiQ",
  "jiomart.com": "JioMart",
  "nykaa.com": "Nykaa",
  "croma.com": "Croma",
};

const URGENCY_PHRASES = [
  "limited time", "act now", "only today", "hurry", "last chance",
  "ending soon", "don't miss", "while supplies last", "flash sale",
  "once in a lifetime", "exclusive deal", "order now", "before it's gone",
  "selling fast", "almost sold out", "few left", "only .* left",
  "clearance", "liquidation", "deal of the day",
];

const SCAM_PRICE_PATTERNS = [
  /\b\d{1,2}%\s*off/i, /90%\s*off/i, /95%\s*off/i, /99%\s*off/i,
  /80%\s*off/i, /save\s+\$?\d{3,}/i, /was\s+\$\d+.*now\s+\$\d/i,
  /\bonly\s+\$[0-9]{1,2}\b/i,
];

const FAKE_REVIEW_PATTERNS = [
  "best product ever", "changed my life", "must buy", "100% satisfied",
  "amazing results", "miracle", "life changing", "#1 rated",
  "doctor recommended", "celebrity endorsed", "as seen on tv",
];

const NO_TRUST_PHRASES = [
  "no refund", "no returns", "no exchange", "all sales final",
  "no warranty", "payment only via", "wire transfer only", "crypto only",
  "gift card payment", "western union", "money order only",
];

function detectPlatform(hostname: string): { isKnown: boolean; name: string | null } {
  const lower = hostname.toLowerCase().replace(/^www\./, "");
  for (const [domain, name] of Object.entries(KNOWN_PLATFORMS)) {
    if (lower === domain || lower.endsWith("." + domain)) {
      return { isKnown: true, name };
    }
  }
  return { isKnown: false, name: null };
}

function extractMeta(html: string, property: string): string | null {
  // Try og:property, name, property attribute
  const patterns = [
    new RegExp(`<meta[^>]*property=["']${property}["'][^>]*content=["']([^"']*)["']`, "i"),
    new RegExp(`<meta[^>]*content=["']([^"']*)["'][^>]*property=["']${property}["']`, "i"),
    new RegExp(`<meta[^>]*name=["']${property}["'][^>]*content=["']([^"']*)["']`, "i"),
    new RegExp(`<meta[^>]*content=["']([^"']*)["'][^>]*name=["']${property}["']`, "i"),
  ];
  for (const p of patterns) {
    const m = html.match(p);
    if (m?.[1]) return m[1].trim();
  }
  return null;
}

function extractTitle(html: string): string | null {
  const ogTitle = extractMeta(html, "og:title");
  if (ogTitle) return ogTitle;
  const titleMatch = html.match(/<title[^>]*>([^<]*)<\/title>/i);
  return titleMatch?.[1]?.trim() || null;
}

function extractDescription(html: string): string | null {
  return (
    extractMeta(html, "og:description") ||
    extractMeta(html, "description") ||
    null
  );
}

function extractPrice(html: string): string | null {
  // Look for structured price data
  const pricePatterns = [
    /"price"\s*:\s*"?([^",}]+)"?/i,
    /class="[^"]*price[^"]*"[^>]*>([^<]*)</i,
    /id="[^"]*price[^"]*"[^>]*>([^<]*)</i,
    /itemprop="price"[^>]*content="([^"]*)"/i,
    /data-price="([^"]*)"/i,
    /[\$\u20B9\u00A3\u20AC]\s*[\d,]+\.?\d*/,
  ];
  for (const p of pricePatterns) {
    const m = html.match(p);
    if (m) {
      const val = m[1] || m[0];
      if (val && val.trim().length < 50) return val.trim();
    }
  }
  return null;
}

function extractImages(html: string): string[] {
  const ogImage = extractMeta(html, "og:image");
  const images: string[] = [];
  if (ogImage) images.push(ogImage);

  const imgPattern = /class="[^"]*product[^"]*"[^>]*src="([^"]*)"/gi;
  let match;
  while ((match = imgPattern.exec(html)) !== null && images.length < 4) {
    if (match[1] && !images.includes(match[1])) images.push(match[1]);
  }
  return images.slice(0, 4);
}

function extractSeller(html: string): string | null {
  const patterns = [
    /(?:sold\s+by|seller|vendor|shop)\s*[:\-]?\s*([^<,\n]{2,40})/i,
    /id="[^"]*seller[^"]*"[^>]*>([^<]*)</i,
    /class="[^"]*seller[^"]*"[^>]*>([^<]*)</i,
  ];
  for (const p of patterns) {
    const m = html.match(p);
    if (m?.[1]?.trim()) return m[1].trim();
  }
  return null;
}

function extractRating(html: string): string | null {
  const patterns = [
    /(\d+\.?\d*)\s*out\s*of\s*5/i,
    /"ratingValue"\s*:\s*"?(\d+\.?\d*)"?/i,
    /class="[^"]*rating[^"]*"[^>]*>(\d+\.?\d*)/i,
  ];
  for (const p of patterns) {
    const m = html.match(p);
    if (m?.[1]) return m[1] + " / 5";
  }
  return null;
}

function countOccurrences(text: string, patterns: string[]): string[] {
  const lower = text.toLowerCase();
  return patterns.filter((p) => lower.includes(p.toLowerCase()));
}

function testRegexPatterns(text: string, patterns: RegExp[]): boolean {
  return patterns.some((p) => p.test(text));
}

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json();

    if (!url || typeof url !== "string") {
      return NextResponse.json(
        { error: "Please provide a product URL" },
        { status: 400 }
      );
    }

    let parsedUrl: URL;
    try {
      let normalizedUrl = url.trim();
      if (!/^https?:\/\//i.test(normalizedUrl)) {
        normalizedUrl = "https://" + normalizedUrl;
      }
      parsedUrl = new URL(normalizedUrl);
    } catch {
      return NextResponse.json(
        { error: "Invalid URL. Please enter a valid product link." },
        { status: 400 }
      );
    }

    const checks: { name: string; passed: boolean; description: string }[] = [];
    const warnings: string[] = [];

    // Fetch the page
    let html = "";
    let statusCode: number | null = null;
    let responseTime: number | null = null;
    let finalUrl: string | null = null;

    const startTime = Date.now();
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);

      const response = await fetch(parsedUrl.toString(), {
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.9",
        },
        redirect: "follow",
      });
      clearTimeout(timeout);
      responseTime = Date.now() - startTime;
      statusCode = response.status;
      finalUrl = response.url;
      html = await response.text();
    } catch {
      responseTime = Date.now() - startTime;
    }

    // Extract product info
    const title = extractTitle(html);
    const description = extractDescription(html);
    const price = extractPrice(html);
    const images = extractImages(html);
    const seller = extractSeller(html);
    const rating = extractRating(html);
    const platform = detectPlatform(parsedUrl.hostname);
    const fullText = (title || "") + " " + (description || "") + " " + html.slice(0, 10000);

    // 1. Known platform check
    checks.push({
      name: "Known Platform",
      passed: platform.isKnown,
      description: platform.isKnown
        ? `Listed on ${platform.name} - a recognized e-commerce platform`
        : "Not on a recognized e-commerce platform - verify seller independently",
    });
    if (!platform.isKnown) warnings.push("Product is not on a well-known e-commerce platform");

    // 2. HTTPS check
    const isHttps = parsedUrl.protocol === "https:";
    checks.push({
      name: "Secure Connection",
      passed: isHttps,
      description: isHttps
        ? "Uses HTTPS - connection is encrypted"
        : "No HTTPS - connection is not secure",
    });
    if (!isHttps) warnings.push("Website does not use HTTPS encryption");

    // 3. Page loads successfully
    const pageLoaded = statusCode !== null && statusCode >= 200 && statusCode < 400;
    checks.push({
      name: "Page Accessible",
      passed: pageLoaded,
      description: pageLoaded
        ? `Page returned status ${statusCode} (OK)`
        : statusCode
          ? `Page returned error status ${statusCode}`
          : "Could not reach the page",
    });
    if (!pageLoaded) warnings.push("Could not load the product page successfully");

    // 4. Has product title
    checks.push({
      name: "Product Title",
      passed: !!title,
      description: title
        ? `Found product title: "${title.slice(0, 80)}${title.length > 80 ? "..." : ""}"`
        : "No product title found - may not be a legitimate product page",
    });

    // 5. Price analysis
    const hasSuspiciousPrice = testRegexPatterns(fullText, SCAM_PRICE_PATTERNS);
    const hasMassiveDiscount = /(?:8[0-9]|9[0-9])%\s*off/i.test(fullText);
    checks.push({
      name: "Price Legitimacy",
      passed: !hasSuspiciousPrice,
      description: hasSuspiciousPrice
        ? "Contains suspiciously low prices or unrealistic discounts"
        : "No suspicious pricing patterns detected",
    });
    if (hasMassiveDiscount) warnings.push("Extreme discount (80%+ off) is a common scam indicator");

    // 6. Urgency tactics
    const urgencyMatches = countOccurrences(fullText, URGENCY_PHRASES);
    const hasUrgency = urgencyMatches.length > 2;
    checks.push({
      name: "Urgency Tactics",
      passed: !hasUrgency,
      description: hasUrgency
        ? `Uses excessive pressure tactics (${urgencyMatches.length} found)`
        : urgencyMatches.length > 0
          ? `Minor urgency language (${urgencyMatches.length}) - common on e-commerce sites`
          : "No high-pressure urgency tactics detected",
    });
    if (hasUrgency) warnings.push("Excessive urgency/scarcity tactics found");

    // 7. Fake review patterns
    const fakeReviewMatches = countOccurrences(fullText, FAKE_REVIEW_PATTERNS);
    const hasFakeReviews = fakeReviewMatches.length >= 2;
    checks.push({
      name: "Review Authenticity",
      passed: !hasFakeReviews,
      description: hasFakeReviews
        ? `Contains ${fakeReviewMatches.length} fake review patterns`
        : "No obvious fake review indicators",
    });
    if (hasFakeReviews) warnings.push("Multiple fake review indicators found");

    // 8. Content quality
    const textContent = html.replace(/<[^>]*>/g, " ").slice(0, 5000);
    const excessiveCaps =
      textContent.length > 100 &&
      (textContent.replace(/[^A-Z]/g, "").length / textContent.replace(/\s/g, "").length) > 0.5;
    const excessiveExclamation = (textContent.match(/!/g) || []).length > 20;
    const grammarIssues = excessiveCaps || excessiveExclamation;
    checks.push({
      name: "Content Quality",
      passed: !grammarIssues,
      description: grammarIssues
        ? "Poor content quality detected on the page"
        : "Content quality appears normal",
    });

    // 9. Trust signals
    const noTrustMatches = countOccurrences(fullText, NO_TRUST_PHRASES);
    const hasNoTrust = noTrustMatches.length > 0;
    checks.push({
      name: "Trust Signals",
      passed: !hasNoTrust,
      description: hasNoTrust
        ? `Missing trust signals: ${noTrustMatches.join(", ")}`
        : "No red-flag trust issues detected",
    });
    if (hasNoTrust) warnings.push("Suspicious policies detected: " + noTrustMatches.join(", "));

    // 10. Suspicious payment
    const suspiciousPayment =
      /\b(crypto\s*only|bitcoin\s*only|wire\s*transfer\s*only|western\s*union|gift\s*card\s*payment|money\s*order\s*only)\b/i.test(
        fullText
      );
    checks.push({
      name: "Payment Methods",
      passed: !suspiciousPayment,
      description: suspiciousPayment
        ? "Only accepts suspicious or untraceable payment methods"
        : "No suspicious payment restrictions detected",
    });
    if (suspiciousPayment) warnings.push("Accepts only untraceable payment methods");

    // Calculate trust score
    const passedChecks = checks.filter((c) => c.passed).length;
    let trustScore = Math.round((passedChecks / checks.length) * 100);

    if (platform.isKnown) trustScore = Math.min(100, trustScore + 10);
    if (hasMassiveDiscount && hasUrgency) trustScore = Math.max(0, trustScore - 15);
    if (suspiciousPayment) trustScore = Math.max(0, trustScore - 10);
    if (!pageLoaded) trustScore = Math.max(0, trustScore - 20);
    trustScore = Math.max(0, Math.min(100, trustScore));

    let verdict: "safe" | "suspicious" | "dangerous";
    if (trustScore >= 70) verdict = "safe";
    else if (trustScore >= 40) verdict = "suspicious";
    else verdict = "dangerous";

    const result: ProductAnalysisResult = {
      url: parsedUrl.toString(),
      trustScore,
      verdict,
      checks,
      warnings,
      productInfo: {
        title,
        description,
        price,
        images,
        seller,
        rating,
        statusCode,
        responseTime,
        finalUrl,
        platform: platform.name,
      },
      details: {
        priceAnalysis: {
          hasPriceIndicator: hasSuspiciousPrice,
          suspiciouslyLow: hasSuspiciousPrice,
          massiveDiscount: hasMassiveDiscount,
          notes: hasSuspiciousPrice
            ? "Unrealistic pricing detected"
            : "Pricing appears reasonable",
        },
        sellerSignals: {
          urgencyTactics: hasUrgency,
          limitedTimeClaims: urgencyMatches.some((m) =>
            m.toLowerCase().includes("limited")
          ),
          fakeScarcity: urgencyMatches.some(
            (m) =>
              m.toLowerCase().includes("left") ||
              m.toLowerCase().includes("sold")
          ),
          notes: hasUrgency
            ? `${urgencyMatches.length} urgency tactic(s) detected`
            : "No manipulative seller tactics",
        },
        contentQuality: {
          grammarIssues,
          excessiveCaps,
          excessiveExclamation,
          notes: grammarIssues
            ? "Content quality is poor - typical of scam listings"
            : "Content quality is acceptable",
        },
        trustSignals: {
          noReturnPolicy: noTrustMatches.some(
            (m) => m.includes("refund") || m.includes("return")
          ),
          noContactInfo: false,
          suspiciousPaymentOnly: suspiciousPayment,
          notes: hasNoTrust
            ? "Missing important trust signals"
            : "Trust signals appear normal",
        },
        domainAnalysis: {
          isKnownPlatform: platform.isKnown,
          platformName: platform.name,
          isHttps,
          domainAge: "Unknown",
          notes: platform.isKnown
            ? `Listed on ${platform.name}, a recognized marketplace`
            : "Unknown seller platform - proceed with caution",
        },
      },
    };

    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Failed to analyze product" },
      { status: 500 }
    );
  }
}
