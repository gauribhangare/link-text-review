import { NextRequest, NextResponse } from "next/server";

interface AnalysisResult {
  url: string;
  isValid: boolean;
  trustScore: number;
  verdict: "safe" | "suspicious" | "dangerous";
  details: {
    protocol: string;
    hostname: string;
    pathname: string;
    port: string;
    searchParams: string;
    hash: string;
  };
  checks: {
    name: string;
    passed: boolean;
    description: string;
  }[];
  warnings: string[];
  metadata: {
    title: string | null;
    description: string | null;
    contentType: string | null;
    statusCode: number | null;
    redirected: boolean;
    finalUrl: string | null;
    responseTime: number | null;
    serverHeader: string | null;
  };
  domainInfo: {
    tld: string;
    domainLength: number;
    hasSubdomain: boolean;
    subdomains: string[];
    isIP: boolean;
  };
}

const SUSPICIOUS_TLDS = [
  ".tk",
  ".ml",
  ".ga",
  ".cf",
  ".gq",
  ".buzz",
  ".top",
  ".xyz",
  ".club",
  ".work",
  ".click",
  ".link",
  ".info",
  ".icu",
  ".cam",
  ".rest",
];

const KNOWN_SHORTENERS = [
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "goo.gl",
  "ow.ly",
  "is.gd",
  "buff.ly",
  "rebrand.ly",
  "cutt.ly",
  "short.io",
];

const PHISHING_KEYWORDS = [
  "login",
  "signin",
  "verify",
  "account",
  "secure",
  "update",
  "confirm",
  "banking",
  "paypal",
  "wallet",
  "password",
  "credential",
  "suspended",
  "unusual",
  "unauthorized",
];

const TRUSTED_DOMAINS = [
  "google.com",
  "youtube.com",
  "facebook.com",
  "twitter.com",
  "x.com",
  "github.com",
  "stackoverflow.com",
  "microsoft.com",
  "apple.com",
  "amazon.com",
  "wikipedia.org",
  "reddit.com",
  "linkedin.com",
  "instagram.com",
  "netflix.com",
  "vercel.com",
  "nextjs.org",
  "npmjs.com",
  "mozilla.org",
  "w3.org",
];

function isIPAddress(hostname: string): boolean {
  return /^(\d{1,3}\.){3}\d{1,3}$/.test(hostname);
}

function getSubdomains(hostname: string): string[] {
  if (isIPAddress(hostname)) return [];
  const parts = hostname.split(".");
  if (parts.length <= 2) return [];
  return parts.slice(0, -2);
}

function getTLD(hostname: string): string {
  if (isIPAddress(hostname)) return "";
  const parts = hostname.split(".");
  return "." + parts[parts.length - 1];
}

function getRootDomain(hostname: string): string {
  if (isIPAddress(hostname)) return hostname;
  const parts = hostname.split(".");
  if (parts.length <= 2) return hostname;
  return parts.slice(-2).join(".");
}

function hasExcessiveSubdomains(hostname: string): boolean {
  return getSubdomains(hostname).length > 2;
}

function containsPhishingKeywords(url: string): string[] {
  const lowerUrl = url.toLowerCase();
  return PHISHING_KEYWORDS.filter((kw) => lowerUrl.includes(kw));
}

function hasHomographAttack(hostname: string): boolean {
  return /[^\x00-\x7F]/.test(hostname);
}

function hasSuspiciousPatterns(url: string): boolean {
  const patterns = [
    /@/,
    /\d{4,}/,
    /-{3,}/,
    /[a-z0-9]{30,}\./i,
  ];
  return patterns.some((p) => p.test(url));
}

export async function POST(request: NextRequest) {
  try {
    const { url: rawUrl } = await request.json();

    if (!rawUrl || typeof rawUrl !== "string") {
      return NextResponse.json(
        { error: "Please provide a valid URL" },
        { status: 400 }
      );
    }

    let urlString = rawUrl.trim();
    if (!urlString.startsWith("http://") && !urlString.startsWith("https://")) {
      urlString = "https://" + urlString;
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(urlString);
    } catch {
      return NextResponse.json(
        {
          isValid: false,
          url: rawUrl,
          trustScore: 0,
          verdict: "dangerous" as const,
          details: {
            protocol: "",
            hostname: "",
            pathname: "",
            port: "",
            searchParams: "",
            hash: "",
          },
          checks: [
            {
              name: "URL Format",
              passed: false,
              description: "The URL format is invalid and cannot be parsed",
            },
          ],
          warnings: ["This is not a valid URL format"],
          metadata: {
            title: null,
            description: null,
            contentType: null,
            statusCode: null,
            redirected: false,
            finalUrl: null,
            responseTime: null,
            serverHeader: null,
          },
          domainInfo: {
            tld: "",
            domainLength: 0,
            hasSubdomain: false,
            subdomains: [],
            isIP: false,
          },
        },
        { status: 200 }
      );
    }

    const checks: { name: string; passed: boolean; description: string }[] = [];
    const warnings: string[] = [];

    // Check 1: HTTPS
    const isHttps = parsedUrl.protocol === "https:";
    checks.push({
      name: "HTTPS Protocol",
      passed: isHttps,
      description: isHttps
        ? "Connection is encrypted with SSL/TLS"
        : "Connection is NOT encrypted - data can be intercepted",
    });
    if (!isHttps) warnings.push("No SSL/TLS encryption detected");

    // Check 2: IP Address
    const isIP = isIPAddress(parsedUrl.hostname);
    checks.push({
      name: "Domain Name",
      passed: !isIP,
      description: isIP
        ? "Uses an IP address instead of domain name - often used by scammers"
        : "Uses a proper domain name",
    });
    if (isIP) warnings.push("IP address used instead of domain name");

    // Check 3: Suspicious TLD
    const tld = getTLD(parsedUrl.hostname);
    const isSuspiciousTLD = SUSPICIOUS_TLDS.includes(tld.toLowerCase());
    checks.push({
      name: "Domain Extension (TLD)",
      passed: !isSuspiciousTLD,
      description: isSuspiciousTLD
        ? `The "${tld}" extension is commonly associated with spam and phishing`
        : `The "${tld}" extension is generally trustworthy`,
    });
    if (isSuspiciousTLD) warnings.push(`Suspicious TLD: ${tld}`);

    // Check 4: URL shortener
    const rootDomain = getRootDomain(parsedUrl.hostname);
    const isShortener = KNOWN_SHORTENERS.includes(rootDomain.toLowerCase());
    checks.push({
      name: "URL Shortener",
      passed: !isShortener,
      description: isShortener
        ? "This is a URL shortener - the real destination is hidden"
        : "Not a URL shortener - destination is visible",
    });
    if (isShortener)
      warnings.push("URL shortener detected - destination unknown");

    // Check 5: Excessive subdomains
    const subdomains = getSubdomains(parsedUrl.hostname);
    const hasExcessiveSubs = hasExcessiveSubdomains(parsedUrl.hostname);
    checks.push({
      name: "Subdomain Analysis",
      passed: !hasExcessiveSubs,
      description: hasExcessiveSubs
        ? `Has ${subdomains.length} subdomains - excessive subdomains are used to confuse users`
        : subdomains.length > 0
          ? `Has ${subdomains.length} subdomain(s) - within normal range`
          : "No subdomains detected",
    });
    if (hasExcessiveSubs) warnings.push("Excessive subdomains detected");

    // Check 6: Phishing keywords
    const phishingKeywords = containsPhishingKeywords(urlString);
    const hasPhishing = phishingKeywords.length > 0;
    checks.push({
      name: "Phishing Keywords",
      passed: !hasPhishing,
      description: hasPhishing
        ? `Contains suspicious keywords: ${phishingKeywords.join(", ")}`
        : "No common phishing keywords detected",
    });
    if (hasPhishing)
      warnings.push(
        `Phishing keywords found: ${phishingKeywords.join(", ")}`
      );

    // Check 7: Homograph attack
    const hasHomograph = hasHomographAttack(parsedUrl.hostname);
    checks.push({
      name: "Character Analysis",
      passed: !hasHomograph,
      description: hasHomograph
        ? "Contains non-ASCII characters - possible homograph attack"
        : "Only standard ASCII characters used",
    });
    if (hasHomograph) warnings.push("Possible homograph attack detected");

    // Check 8: Suspicious patterns
    const hasSuspicious = hasSuspiciousPatterns(urlString);
    checks.push({
      name: "URL Pattern Analysis",
      passed: !hasSuspicious,
      description: hasSuspicious
        ? "URL contains suspicious patterns (@ symbol, excessive numbers, etc.)"
        : "URL pattern looks normal",
    });
    if (hasSuspicious) warnings.push("Suspicious URL patterns detected");

    // Check 9: Domain length
    const domainLength = parsedUrl.hostname.length;
    const isLongDomain = domainLength > 40;
    checks.push({
      name: "Domain Length",
      passed: !isLongDomain,
      description: isLongDomain
        ? `Domain is ${domainLength} characters long - unusually long domains are suspicious`
        : `Domain is ${domainLength} characters long - within normal range`,
    });
    if (isLongDomain) warnings.push("Unusually long domain name");

    // Check 10: Trusted domain
    const isTrusted = TRUSTED_DOMAINS.some(
      (d) =>
        rootDomain.toLowerCase() === d ||
        parsedUrl.hostname.toLowerCase().endsWith("." + d)
    );
    checks.push({
      name: "Known Domain",
      passed: isTrusted,
      description: isTrusted
        ? "This domain is a well-known, trusted website"
        : "This domain is not in our trusted list (this does not mean it is unsafe)",
    });

    // Fetch metadata
    let metadata: AnalysisResult["metadata"] = {
      title: null,
      description: null,
      contentType: null,
      statusCode: null,
      redirected: false,
      finalUrl: null,
      responseTime: null,
      serverHeader: null,
    };

    try {
      const startTime = Date.now();
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000);

      const response = await fetch(urlString, {
        method: "GET",
        signal: controller.signal,
        redirect: "follow",
        headers: {
          "User-Agent":
            "Mozilla/5.0 (compatible; LinkChecker/1.0; +https://linkchecker.app)",
        },
      });

      clearTimeout(timeoutId);
      const elapsed = Date.now() - startTime;

      metadata.statusCode = response.status;
      metadata.contentType = response.headers.get("content-type");
      metadata.redirected = response.redirected;
      metadata.finalUrl = response.redirected ? response.url : null;
      metadata.responseTime = elapsed;
      metadata.serverHeader = response.headers.get("server");

      if (
        metadata.contentType &&
        metadata.contentType.includes("text/html")
      ) {
        const text = await response.text();
        const titleMatch = text.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
        metadata.title = titleMatch ? titleMatch[1].trim().slice(0, 200) : null;

        const descMatch = text.match(
          /<meta[^>]*name=["']description["'][^>]*content=["']([\s\S]*?)["']/i
        );
        metadata.description = descMatch
          ? descMatch[1].trim().slice(0, 300)
          : null;
      }

      checks.push({
        name: "Reachability",
        passed: response.status >= 200 && response.status < 400,
        description:
          response.status >= 200 && response.status < 400
            ? `Website is reachable (HTTP ${response.status})`
            : `Website returned an error (HTTP ${response.status})`,
      });

      if (metadata.redirected) {
        warnings.push(`Redirected to: ${metadata.finalUrl}`);
      }
    } catch {
      checks.push({
        name: "Reachability",
        passed: false,
        description:
          "Could not reach the website - it may be offline or blocking requests",
      });
      warnings.push("Website could not be reached");
    }

    // Calculate trust score
    const passedChecks = checks.filter((c) => c.passed).length;
    let trustScore = Math.round((passedChecks / checks.length) * 100);

    if (isTrusted) trustScore = Math.min(100, trustScore + 15);
    if (hasPhishing) trustScore = Math.max(0, trustScore - 20);
    if (hasHomograph) trustScore = Math.max(0, trustScore - 25);
    if (isIP && !isHttps) trustScore = Math.max(0, trustScore - 15);

    trustScore = Math.max(0, Math.min(100, trustScore));

    let verdict: "safe" | "suspicious" | "dangerous";
    if (trustScore >= 70) verdict = "safe";
    else if (trustScore >= 40) verdict = "suspicious";
    else verdict = "dangerous";

    const result: AnalysisResult = {
      url: urlString,
      isValid: true,
      trustScore,
      verdict,
      details: {
        protocol: parsedUrl.protocol,
        hostname: parsedUrl.hostname,
        pathname: parsedUrl.pathname,
        port: parsedUrl.port || (isHttps ? "443" : "80"),
        searchParams: parsedUrl.search,
        hash: parsedUrl.hash,
      },
      checks,
      warnings,
      metadata,
      domainInfo: {
        tld,
        domainLength,
        hasSubdomain: subdomains.length > 0,
        subdomains,
        isIP,
      },
    };

    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Failed to analyze URL" },
      { status: 500 }
    );
  }
}
