import { NextRequest, NextResponse } from "next/server";

export interface MessageAnalysisResult {
  input: string;
  trustScore: number;
  verdict: "safe" | "suspicious" | "dangerous";
  checks: { name: string; passed: boolean; description: string }[];
  warnings: string[];
  details: {
    phishingIndicators: {
      hasLinks: boolean;
      hasSuspiciousLinks: boolean;
      impersonation: boolean;
      notes: string;
    };
    socialEngineering: {
      urgency: boolean;
      fear: boolean;
      greed: boolean;
      authority: boolean;
      notes: string;
    };
    contentAnalysis: {
      grammarIssues: boolean;
      genericGreeting: boolean;
      personalInfoRequest: boolean;
      notes: string;
    };
    actionRequests: {
      clickLink: boolean;
      sendMoney: boolean;
      shareCredentials: boolean;
      callNumber: boolean;
      notes: string;
    };
  };
  linksFound: string[];
}

const PHISHING_LINK_PATTERNS = [
  /https?:\/\/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/,
  /https?:\/\/[^\s]*\.(tk|ml|ga|cf|gq|buzz|top|xyz|club|work|click)\b/,
  /https?:\/\/[^\s]*@/,
  /bit\.ly|tinyurl|t\.co|goo\.gl|ow\.ly|is\.gd|cutt\.ly/i,
];

const URGENCY_PATTERNS = [
  "urgent",
  "immediately",
  "right now",
  "act now",
  "act fast",
  "within 24 hours",
  "within 48 hours",
  "account will be",
  "will be suspended",
  "will be closed",
  "will be terminated",
  "will be locked",
  "expire",
  "deadline",
  "time sensitive",
  "asap",
  "don't delay",
];

const FEAR_PATTERNS = [
  "suspended",
  "compromised",
  "unauthorized",
  "unusual activity",
  "security alert",
  "security warning",
  "breach",
  "hacked",
  "violation",
  "locked out",
  "disabled",
  "frozen",
  "restricted",
  "deactivated",
  "legal action",
  "lawsuit",
  "arrest",
  "police",
  "warrant",
  "irs",
  "tax fraud",
];

const GREED_PATTERNS = [
  "congratulations",
  "you've won",
  "you won",
  "prize",
  "lottery",
  "reward",
  "gift card",
  "free money",
  "inheritance",
  "million dollar",
  "billion dollar",
  "cash prize",
  "selected as winner",
  "lucky winner",
  "unclaimed funds",
  "beneficiary",
];

const AUTHORITY_IMPERSONATION = [
  "bank of america",
  "wells fargo",
  "chase bank",
  "paypal",
  "amazon",
  "apple",
  "microsoft",
  "google",
  "netflix",
  "irs",
  "social security",
  "fbi",
  "customs",
  "immigration",
  "tax department",
  "government",
  "federal",
  "official notice",
  "your bank",
  "tech support",
  "customer service",
];

const CREDENTIAL_REQUEST_PATTERNS = [
  "password",
  "social security number",
  "ssn",
  "credit card",
  "card number",
  "cvv",
  "pin number",
  "bank account",
  "routing number",
  "login credentials",
  "verify your identity",
  "confirm your account",
  "update your information",
  "verify your account",
  "confirm your identity",
  "date of birth",
  "mother's maiden name",
];

const MONEY_REQUEST_PATTERNS = [
  "send money",
  "wire transfer",
  "western union",
  "money gram",
  "gift card",
  "bitcoin",
  "cryptocurrency",
  "cash app",
  "venmo",
  "zelle",
  "pay now",
  "payment required",
  "processing fee",
  "handling fee",
  "shipping fee",
  "advance fee",
  "deposit required",
];

function findMatches(text: string, patterns: string[]): string[] {
  const lower = text.toLowerCase();
  return patterns.filter((p) => lower.includes(p.toLowerCase()));
}

function extractLinks(text: string): string[] {
  const urlRegex = /https?:\/\/[^\s<>"{}|\\^`\[\]]+/gi;
  return text.match(urlRegex) || [];
}

export async function POST(request: NextRequest) {
  try {
    const { text } = await request.json();

    if (!text || typeof text !== "string" || text.trim().length < 5) {
      return NextResponse.json(
        { error: "Please provide a message to analyze (at least 5 characters)" },
        { status: 400 }
      );
    }

    const input = text.trim();
    const checks: { name: string; passed: boolean; description: string }[] = [];
    const warnings: string[] = [];

    // Extract links
    const linksFound = extractLinks(input);
    const hasSuspiciousLinks = linksFound.some((link) =>
      PHISHING_LINK_PATTERNS.some((p) => p.test(link))
    );

    // 1. Link analysis
    if (linksFound.length > 0) {
      checks.push({
        name: "Link Safety",
        passed: !hasSuspiciousLinks,
        description: hasSuspiciousLinks
          ? `Contains ${linksFound.length} link(s) with suspicious patterns (IP addresses, known shorteners, suspicious TLDs)`
          : `Contains ${linksFound.length} link(s) - no suspicious patterns in URLs`,
      });
      if (hasSuspiciousLinks) warnings.push("Suspicious links detected in message");
    } else {
      checks.push({
        name: "Link Safety",
        passed: true,
        description: "No links found in the message",
      });
    }

    // 2. Urgency analysis
    const urgencyMatches = findMatches(input, URGENCY_PATTERNS);
    const hasUrgency = urgencyMatches.length > 0;
    checks.push({
      name: "Urgency Pressure",
      passed: !hasUrgency,
      description: hasUrgency
        ? `Uses urgency tactics: ${urgencyMatches.slice(0, 3).join(", ")}`
        : "No urgency pressure tactics detected",
    });
    if (hasUrgency) warnings.push("Urgency/pressure language: " + urgencyMatches.join(", "));

    // 3. Fear-based manipulation
    const fearMatches = findMatches(input, FEAR_PATTERNS);
    const hasFear = fearMatches.length > 0;
    checks.push({
      name: "Fear Tactics",
      passed: !hasFear,
      description: hasFear
        ? `Uses fear-based language: ${fearMatches.slice(0, 3).join(", ")}`
        : "No fear-based manipulation detected",
    });
    if (hasFear) warnings.push("Fear-based manipulation: " + fearMatches.join(", "));

    // 4. Greed / prize scam
    const greedMatches = findMatches(input, GREED_PATTERNS);
    const hasGreed = greedMatches.length > 0;
    checks.push({
      name: "Prize/Reward Scam",
      passed: !hasGreed,
      description: hasGreed
        ? `Contains prize/reward language: ${greedMatches.slice(0, 3).join(", ")}`
        : "No fake prize or reward claims detected",
    });
    if (hasGreed) warnings.push("Prize/lottery scam indicators: " + greedMatches.join(", "));

    // 5. Authority impersonation
    const authorityMatches = findMatches(input, AUTHORITY_IMPERSONATION);
    const hasAuthority = authorityMatches.length > 0;
    checks.push({
      name: "Impersonation Check",
      passed: !hasAuthority,
      description: hasAuthority
        ? `May be impersonating: ${authorityMatches.slice(0, 3).join(", ")}`
        : "No brand or authority impersonation detected",
    });
    if (hasAuthority) warnings.push("Possible impersonation of: " + authorityMatches.join(", "));

    // 6. Credential requests
    const credentialMatches = findMatches(input, CREDENTIAL_REQUEST_PATTERNS);
    const hasCredentialRequest = credentialMatches.length > 0;
    checks.push({
      name: "Personal Info Request",
      passed: !hasCredentialRequest,
      description: hasCredentialRequest
        ? `Requests sensitive information: ${credentialMatches.slice(0, 3).join(", ")}`
        : "No requests for personal or sensitive information",
    });
    if (hasCredentialRequest)
      warnings.push("Requests sensitive info: " + credentialMatches.join(", "));

    // 7. Money requests
    const moneyMatches = findMatches(input, MONEY_REQUEST_PATTERNS);
    const hasMoneyRequest = moneyMatches.length > 0;
    checks.push({
      name: "Money Request",
      passed: !hasMoneyRequest,
      description: hasMoneyRequest
        ? `Requests money or payment: ${moneyMatches.slice(0, 3).join(", ")}`
        : "No money or payment requests detected",
    });
    if (hasMoneyRequest) warnings.push("Money/payment request: " + moneyMatches.join(", "));

    // 8. Generic greeting
    const genericGreeting = /\b(dear\s+(customer|user|sir|madam|friend|valued|member|account\s*holder)|hello\s+friend)\b/i.test(input);
    checks.push({
      name: "Greeting Analysis",
      passed: !genericGreeting,
      description: genericGreeting
        ? "Uses a generic greeting instead of your name (common in mass phishing)"
        : "No generic greeting pattern detected",
    });
    if (genericGreeting) warnings.push("Generic greeting used (sign of mass phishing)");

    // 9. Grammar & spelling quality
    const excessiveCaps =
      input.length > 20 &&
      (input.replace(/[^A-Z]/g, "").length / input.replace(/\s/g, "").length) > 0.5;
    const multipleExclamation = (input.match(/!{2,}/g) || []).length > 0;
    const poorGrammar = excessiveCaps || multipleExclamation;
    checks.push({
      name: "Writing Quality",
      passed: !poorGrammar,
      description: poorGrammar
        ? `Poor writing quality: ${excessiveCaps ? "excessive capitals" : ""}${excessiveCaps && multipleExclamation ? ", " : ""}${multipleExclamation ? "excessive punctuation" : ""}`
        : "Writing quality appears normal",
    });
    if (poorGrammar) warnings.push("Poor grammar/formatting typical of scam messages");

    // 10. Call-to-action pressure
    const ctaPatterns = /\b(click\s+(here|below|this\s+link)|tap\s+(here|below)|open\s+this|call\s+(this\s+number|us\s+at|now|immediately)|reply\s+with|text\s+back|respond\s+now)\b/i;
    const hasCta = ctaPatterns.test(input);
    checks.push({
      name: "Action Pressure",
      passed: !hasCta,
      description: hasCta
        ? "Pressures you to click, call, or respond immediately"
        : "No pressure to take immediate action",
    });
    if (hasCta) warnings.push("Pressures you to take immediate action");

    // Calculate trust score
    const passedChecks = checks.filter((c) => c.passed).length;
    let trustScore = Math.round((passedChecks / checks.length) * 100);

    if (hasCredentialRequest && hasAuthority) trustScore = Math.max(0, trustScore - 15);
    if (hasGreed) trustScore = Math.max(0, trustScore - 10);
    if (hasMoneyRequest && (hasUrgency || hasFear)) trustScore = Math.max(0, trustScore - 15);
    if (hasSuspiciousLinks) trustScore = Math.max(0, trustScore - 10);

    trustScore = Math.max(0, Math.min(100, trustScore));

    let verdict: "safe" | "suspicious" | "dangerous";
    if (trustScore >= 70) verdict = "safe";
    else if (trustScore >= 40) verdict = "suspicious";
    else verdict = "dangerous";

    const result: MessageAnalysisResult = {
      input,
      trustScore,
      verdict,
      checks,
      warnings,
      linksFound,
      details: {
        phishingIndicators: {
          hasLinks: linksFound.length > 0,
          hasSuspiciousLinks,
          impersonation: hasAuthority,
          notes: hasSuspiciousLinks
            ? "Suspicious links detected"
            : hasAuthority
              ? "Possible impersonation attempt"
              : "No phishing indicators",
        },
        socialEngineering: {
          urgency: hasUrgency,
          fear: hasFear,
          greed: hasGreed,
          authority: hasAuthority,
          notes:
            [hasUrgency && "urgency", hasFear && "fear", hasGreed && "greed", hasAuthority && "authority"]
              .filter(Boolean)
              .join(", ") || "No social engineering detected",
        },
        contentAnalysis: {
          grammarIssues: poorGrammar,
          genericGreeting,
          personalInfoRequest: hasCredentialRequest,
          notes: poorGrammar
            ? "Content has quality issues"
            : genericGreeting
              ? "Uses generic greeting"
              : "Content quality acceptable",
        },
        actionRequests: {
          clickLink: hasCta && linksFound.length > 0,
          sendMoney: hasMoneyRequest,
          shareCredentials: hasCredentialRequest,
          callNumber: /\bcall\b/i.test(input) && /\d{7,}/.test(input),
          notes: hasMoneyRequest
            ? "Requests money transfer"
            : hasCredentialRequest
              ? "Requests personal information"
              : hasCta
                ? "Pressures action"
                : "No suspicious action requests",
        },
      },
    };

    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Failed to analyze message" },
      { status: 500 }
    );
  }
}
