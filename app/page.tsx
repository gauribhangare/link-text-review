"use client";

import React from "react";
import { useState } from "react";
import {
  Shield,
  ShieldAlert,
  ShieldCheck,
  ExternalLink,
  Link2,
  ShoppingBag,
  MessageSquare,
  Zap,
  Eye,
  Lock,
  ScanLine,
} from "lucide-react";
import { UrlForm } from "@/components/url-form";
import { TextForm } from "@/components/text-form";
import { TrustScore } from "@/components/trust-score";
import { CheckList } from "@/components/check-list";
import { LinkDetails } from "@/components/link-details";
import { ProductDetails } from "@/components/product-details";
import { MessageDetails } from "@/components/message-details";
import { ThemeToggle } from "@/components/theme-toggle";
import { ProductUrlForm } from "@/components/product-url-form";

type AnalysisMode = "link" | "product" | "message";

interface LinkResult {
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
  checks: { name: string; passed: boolean; description: string }[];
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

interface ProductResult {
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

interface MessageResult {
  input: string;
  trustScore: number;
  verdict: "safe" | "suspicious" | "dangerous";
  checks: { name: string; passed: boolean; description: string }[];
  warnings: string[];
  linksFound: string[];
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
}

const TABS: { id: AnalysisMode; label: string; mobileLabel: string; icon: React.ElementType }[] = [
  { id: "link", label: "Check Link", mobileLabel: "Link", icon: Link2 },
  { id: "product", label: "Check Product", mobileLabel: "Product", icon: ShoppingBag },
  { id: "message", label: "Check Message", mobileLabel: "Message", icon: MessageSquare },
];

const TAB_CONFIG: Record<
  AnalysisMode,
  {
    title: string;
    subtitle: string;
    badge: string;
    emptyTitle: string;
    emptyDesc: string;
    features: { title: string; desc: string; icon: React.ElementType }[];
  }
> = {
  link: {
    title: "Is this link safe?",
    subtitle:
      "Paste any URL to check if it's legitimate or potentially dangerous. We analyze structure, domain, SSL, and more.",
    badge: "Link Safety Analyzer",
    emptyTitle: "Enter a URL to get started",
    emptyDesc:
      "We analyze link structure, check for known threats, verify SSL certificates, and provide a comprehensive safety report.",
    features: [
      { title: "Link Analysis", desc: "URL structure, protocol, and domain breakdown", icon: Link2 },
      { title: "Threat Detection", desc: "Phishing keywords, suspicious patterns, and more", icon: ShieldCheck },
      { title: "Detailed Report", desc: "Page metadata, server info, and response data", icon: Eye },
    ],
  },
  product: {
    title: "Is this product real?",
    subtitle:
      "Paste a product link from Amazon, Flipkart, eBay, or any store. We fetch and analyze the listing for scam indicators.",
    badge: "Fake Product Detector",
    emptyTitle: "Paste a product URL to analyze",
    emptyDesc:
      "We fetch the product page, extract listing details, and check for unrealistic pricing, fake reviews, and urgency tactics.",
    features: [
      { title: "Platform Check", desc: "Verify the product is on a known trusted platform", icon: Lock },
      { title: "Scam Detection", desc: "Unrealistic discounts, urgency tactics, and manipulation", icon: ShieldAlert },
      { title: "Product Info", desc: "Title, price, seller, rating, and images extracted live", icon: Zap },
    ],
  },
  message: {
    title: "Is this message legit?",
    subtitle:
      "Paste a suspicious text, email, or DM to check for phishing, social engineering, and impersonation patterns.",
    badge: "Fake Message Scanner",
    emptyTitle: "Paste a message to analyze",
    emptyDesc:
      "We check for phishing links, impersonation, social engineering, credential requests, and other common scam patterns.",
    features: [
      { title: "Phishing Detection", desc: "Suspicious links, impersonation, and fake urgency", icon: ShieldAlert },
      { title: "Social Engineering", desc: "Fear, greed, and authority manipulation tactics", icon: Eye },
      { title: "Action Analysis", desc: "Money requests, credential theft, and pressure tactics", icon: Zap },
    ],
  },
};

const PRODUCT_EXAMPLES = [
  "https://www.amazon.com/dp/B0CHX3QBCH",
  "https://www.flipkart.com/apple-iphone-15/p/itm6ac6485515ae4",
  "https://www.ebay.com/itm/123456789",
];

const MESSAGE_EXAMPLES = [
  {
    label: "Phishing email",
    text: "Dear Valued Customer, We have detected unusual activity on your PayPal account. Your account will be suspended within 24 hours unless you verify your identity. Click here to confirm your account: http://192.168.1.1/paypal-verify Please provide your password and social security number to complete the verification. This is urgent - act now to avoid account termination.",
  },
  {
    label: "Prize scam",
    text: "CONGRATULATIONS!!! You've won a $1,000,000 cash prize in our annual lottery!! You are the lucky winner selected from millions of entries! To claim your reward, send a processing fee of $500 via Western Union to our claims department immediately. This offer expires in 24 hours. Reply with your bank account and routing number.",
  },
  {
    label: "Normal message",
    text: "Hey! Just wanted to let you know that the team meeting has been moved to 3pm tomorrow. We'll be discussing the Q2 roadmap and the new feature launch. See you there!",
  },
];

export default function Page() {
  const [mode, setMode] = useState<AnalysisMode>("link");
  const [linkResult, setLinkResult] = useState<LinkResult | null>(null);
  const [productResult, setProductResult] = useState<ProductResult | null>(null);
  const [messageResult, setMessageResult] = useState<MessageResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const config = TAB_CONFIG[mode];

  function switchMode(newMode: AnalysisMode) {
    setMode(newMode);
    setError(null);
  }

  async function analyzeLink(url: string) {
    setIsLoading(true);
    setError(null);
    setLinkResult(null);
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await response.json();
      if (data.error) {
        setError(data.error);
        return;
      }
      setLinkResult(data);
    } catch {
      setError("Failed to analyze the URL. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  async function analyzeProduct(url: string) {
    setIsLoading(true);
    setError(null);
    setProductResult(null);
    try {
      const response = await fetch("/api/analyze-product", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await response.json();
      if (data.error) {
        setError(data.error);
        return;
      }
      setProductResult(data);
    } catch {
      setError("Failed to analyze the product. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  async function analyzeMessage(text: string) {
    setIsLoading(true);
    setError(null);
    setMessageResult(null);
    try {
      const response = await fetch("/api/analyze-message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await response.json();
      if (data.error) {
        setError(data.error);
        return;
      }
      setMessageResult(data);
    } catch {
      setError("Failed to analyze the message. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  const currentResult =
    mode === "link" ? linkResult : mode === "product" ? productResult : messageResult;

  return (
    <div className="flex min-h-[100dvh] flex-col bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-card/95 backdrop-blur-md supports-[backdrop-filter]:bg-card/80">
        <div className="flex items-center justify-between px-4 py-2.5 sm:px-6 sm:py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 sm:h-9 sm:w-9 lg:h-10 lg:w-10">
              <Shield className="h-4 w-4 text-primary sm:h-5 sm:w-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold leading-tight text-foreground sm:text-base lg:text-lg">LinkGuard</span>
              <span className="hidden text-[11px] leading-tight text-muted-foreground sm:block lg:text-xs">Detect fakes. Stay safe.</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
          </div>
        </div>

        {/* Tab bar */}
        <div className="px-4 sm:px-6">
          <nav className="hide-scrollbar -mb-px flex overflow-x-auto" aria-label="Analysis mode">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => switchMode(tab.id)}
                  className={`flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium transition-colors sm:gap-2 sm:px-5 sm:py-2.5 sm:text-sm lg:px-6 lg:py-3 lg:text-base ${
                    isActive
                      ? "border-primary text-primary"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                  aria-current={isActive ? "page" : undefined}
                >
                  <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  <span className="sm:hidden">{tab.mobileLabel}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-border bg-card/40">
          <div className="px-4 py-6 text-center sm:px-6 sm:py-10 lg:py-14">
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary sm:mb-4 sm:gap-2 sm:px-4 sm:py-1.5 sm:text-sm lg:mb-5 lg:px-5 lg:py-2 lg:text-base">
              <ScanLine className="h-3 w-3 sm:h-4 sm:w-4 lg:h-5 lg:w-5" />
              {config.badge}
            </div>
            <h1 className="mb-2 text-balance text-xl font-bold tracking-tight text-foreground sm:mb-3 sm:text-3xl lg:text-5xl">
              {config.title}
            </h1>
            <p className="mx-auto mb-5 max-w-md text-pretty text-xs leading-relaxed text-muted-foreground sm:mb-8 sm:max-w-xl sm:text-sm lg:max-w-2xl lg:text-base">
              {config.subtitle}
            </p>
            <div className="mx-auto max-w-xl lg:max-w-2xl">
              {mode === "link" && (
                <UrlForm onSubmit={analyzeLink} isLoading={isLoading} />
              )}
              {mode === "product" && (
                <ProductUrlForm
                  onSubmit={analyzeProduct}
                  isLoading={isLoading}
                  examples={PRODUCT_EXAMPLES}
                />
              )}
              {mode === "message" && (
                <TextForm
                  onSubmit={analyzeMessage}
                  isLoading={isLoading}
                  placeholder="Paste the suspicious message, email, or text here..."
                  examples={MESSAGE_EXAMPLES}
                />
              )}
            </div>
          </div>
        </section>

        {/* Results */}
        <section className="px-4 py-5 sm:px-6 sm:py-8 lg:py-10">
          {/* Error */}
          {error && (
            <div className="animate-scale-in mx-auto max-w-2xl rounded-xl border border-danger/30 bg-danger/10 p-3.5 text-center sm:p-4">
              <ShieldAlert className="mx-auto mb-1.5 h-5 w-5 text-danger sm:mb-2 sm:h-7 sm:w-7" />
              <p className="text-xs text-danger sm:text-sm">{error}</p>
            </div>
          )}

          {/* Loading */}
          {isLoading && (
            <div className="flex flex-col items-center gap-3 py-10 sm:gap-4 sm:py-16">
              <div className="relative">
                <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-border border-t-primary sm:h-12 sm:w-12" />
              </div>
              <div className="text-center">
                <p className="text-xs font-medium text-foreground sm:text-sm">
                  {mode === "link"
                    ? "Analyzing link safety..."
                    : mode === "product"
                      ? "Fetching product details..."
                      : "Scanning message for threats..."}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground sm:text-xs">
                  This may take a few seconds
                </p>
              </div>
            </div>
          )}

          {/* Link Results */}
          {mode === "link" && linkResult && !isLoading && (
            <div className="animate-fade-up space-y-5 sm:space-y-6">
              {/* URL banner */}
              <div className="rounded-xl border border-border bg-card p-3 sm:p-4">
                <div className="flex items-center gap-2 overflow-hidden sm:gap-3">
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted-foreground sm:h-4 sm:w-4" />
                  <span className="hidden text-xs text-muted-foreground sm:inline sm:text-sm">Analyzed:</span>
                  <span className="truncate text-xs font-medium text-foreground sm:text-sm">
                    {linkResult.url}
                  </span>
                </div>
              </div>

              {/* Score + Checks */}
              <div className="flex flex-col gap-4 sm:gap-5 md:flex-row md:gap-6">
                <div className="flex flex-col items-center rounded-xl border border-border bg-card p-5 sm:p-6 md:w-72 md:shrink-0 lg:w-80 lg:p-8">
                  <h2 className="mb-3 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground sm:mb-4 sm:text-xs">
                    Trust Score
                  </h2>
                  <TrustScore score={linkResult.trustScore} verdict={linkResult.verdict} />
                </div>
                <div className="flex-1 rounded-xl border border-border bg-card p-4 sm:p-5 lg:p-6">
                  <div className="mb-3 flex items-center justify-between sm:mb-4">
                    <h2 className="text-[10px] font-semibold uppercase tracking-widest text-foreground sm:text-xs">
                      Security Checks
                    </h2>
                    <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground sm:px-2.5 sm:text-xs">
                      {linkResult.checks.filter((c) => c.passed).length}/{linkResult.checks.length} passed
                    </span>
                  </div>
                  <CheckList checks={linkResult.checks} />
                </div>
              </div>

              {/* Details */}
              <div>
                <h2 className="mb-3 text-[10px] font-semibold uppercase tracking-widest text-foreground sm:mb-4 sm:text-xs lg:mb-5 lg:text-sm">
                  Full Report
                </h2>
                <LinkDetails
                  details={linkResult.details}
                  metadata={linkResult.metadata}
                  domainInfo={linkResult.domainInfo}
                  warnings={linkResult.warnings}
                />
              </div>
            </div>
          )}

          {/* Product Results */}
          {mode === "product" && productResult && !isLoading && (
            <div className="animate-fade-up space-y-5 sm:space-y-6">
              {/* Product banner */}
              <div className="rounded-xl border border-border bg-card p-3 sm:p-4">
                <div className="flex items-start gap-2 sm:gap-3">
                  <ShoppingBag className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground sm:h-4 sm:w-4" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-foreground sm:text-sm">
                      {productResult.url}
                    </p>
                    {productResult.productInfo.title && (
                      <p className="mt-0.5 truncate text-[11px] text-primary sm:text-sm">
                        {productResult.productInfo.title}
                      </p>
                    )}
                    {productResult.productInfo.platform && (
                      <span className="mt-1 inline-block rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary sm:text-xs">
                        {productResult.productInfo.platform}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Score + Checks */}
              <div className="flex flex-col gap-4 sm:gap-5 md:flex-row md:gap-6">
                <div className="flex flex-col items-center rounded-xl border border-border bg-card p-5 sm:p-6 md:w-72 md:shrink-0 lg:w-80 lg:p-8">
                  <h2 className="mb-3 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground sm:mb-4 sm:text-xs">
                    Trust Score
                  </h2>
                  <TrustScore score={productResult.trustScore} verdict={productResult.verdict} />
                </div>
                <div className="flex-1 rounded-xl border border-border bg-card p-4 sm:p-5 lg:p-6">
                  <div className="mb-3 flex items-center justify-between sm:mb-4">
                    <h2 className="text-[10px] font-semibold uppercase tracking-widest text-foreground sm:text-xs">
                      Scam Checks
                    </h2>
                    <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground sm:px-2.5 sm:text-xs">
                      {productResult.checks.filter((c) => c.passed).length}/{productResult.checks.length} passed
                    </span>
                  </div>
                  <CheckList checks={productResult.checks} />
                </div>
              </div>

              {/* Details */}
              <div>
                <h2 className="mb-3 text-[10px] font-semibold uppercase tracking-widest text-foreground sm:mb-4 sm:text-xs lg:mb-5 lg:text-sm">
                  Full Report
                </h2>
                <ProductDetails
                  productInfo={productResult.productInfo}
                  details={productResult.details}
                  warnings={productResult.warnings}
                />
              </div>
            </div>
          )}

          {/* Message Results */}
          {mode === "message" && messageResult && !isLoading && (
            <div className="animate-fade-up space-y-5 sm:space-y-6">
              {/* Message banner */}
              <div className="rounded-xl border border-border bg-card p-3 sm:p-4">
                <div className="flex items-start gap-2 sm:gap-3">
                  <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground sm:h-4 sm:w-4" />
                  <p className="line-clamp-2 text-xs text-foreground sm:text-sm">
                    {messageResult.input}
                  </p>
                </div>
              </div>

              {/* Score + Checks */}
              <div className="flex flex-col gap-4 sm:gap-5 md:flex-row md:gap-6">
                <div className="flex flex-col items-center rounded-xl border border-border bg-card p-5 sm:p-6 md:w-72 md:shrink-0 lg:w-80 lg:p-8">
                  <h2 className="mb-3 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground sm:mb-4 sm:text-xs">
                    Trust Score
                  </h2>
                  <TrustScore score={messageResult.trustScore} verdict={messageResult.verdict} />
                </div>
                <div className="flex-1 rounded-xl border border-border bg-card p-4 sm:p-5 lg:p-6">
                  <div className="mb-3 flex items-center justify-between sm:mb-4">
                    <h2 className="text-[10px] font-semibold uppercase tracking-widest text-foreground sm:text-xs">
                      Threat Checks
                    </h2>
                    <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium tabular-nums text-muted-foreground sm:px-2.5 sm:text-xs">
                      {messageResult.checks.filter((c) => c.passed).length}/{messageResult.checks.length} passed
                    </span>
                  </div>
                  <CheckList checks={messageResult.checks} />
                </div>
              </div>

              {/* Details */}
              <div>
                <h2 className="mb-3 text-[10px] font-semibold uppercase tracking-widest text-foreground sm:mb-4 sm:text-xs lg:mb-5 lg:text-sm">
                  Full Report
                </h2>
                <MessageDetails
                  details={messageResult.details}
                  warnings={messageResult.warnings}
                  linksFound={messageResult.linksFound}
                />
              </div>
            </div>
          )}

          {/* Empty State */}
          {!currentResult && !isLoading && !error && (
            <div className="animate-fade-up flex flex-col items-center py-8 text-center sm:py-14 lg:py-20">
              <div className="mb-3 rounded-full bg-secondary p-3 sm:mb-4 sm:p-4 lg:p-5">
                <Shield className="h-5 w-5 text-muted-foreground sm:h-7 sm:w-7 lg:h-8 lg:w-8" />
              </div>
              <h2 className="mb-1.5 text-sm font-semibold text-foreground sm:mb-2 sm:text-lg lg:text-xl">
                {config.emptyTitle}
              </h2>
              <p className="max-w-xs text-[11px] leading-relaxed text-muted-foreground sm:max-w-md sm:text-sm lg:max-w-lg lg:text-base">
                {config.emptyDesc}
              </p>
              <div className="stagger-children mt-5 grid w-full max-w-sm gap-2.5 sm:mt-8 sm:max-w-3xl sm:grid-cols-3 sm:gap-4 lg:mt-10 lg:gap-5">
                {config.features.map((feature) => {
                  const FeatureIcon = feature.icon;
                  return (
                    <div
                      key={feature.title}
                      className="flex items-start gap-3 rounded-xl border border-border bg-card p-3 text-left transition-colors hover:border-primary/20 hover:bg-card/80 sm:flex-col sm:gap-2.5 sm:p-4 lg:p-5"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 lg:h-10 lg:w-10">
                        <FeatureIcon className="h-4 w-4 text-primary lg:h-5 lg:w-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-xs font-medium text-foreground sm:text-sm lg:text-base">{feature.title}</h3>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground sm:text-xs lg:text-sm">{feature.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-card/50 py-3.5 sm:py-5 lg:py-6">
        <div className="px-4 text-center text-[10px] leading-relaxed text-muted-foreground sm:px-6 sm:text-xs lg:text-sm">
          LinkGuard performs heuristic analysis based on text patterns and public signals. Always exercise caution with unfamiliar links, products, and messages.
        </div>
      </footer>
    </div>
  );
}
