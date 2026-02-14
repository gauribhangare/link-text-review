"use client";

import React from "react";

import {
  DollarSign,
  AlertTriangle,
  Clock,
  ShieldCheck,
  PenTool,
  Info,
  Globe,
  ImageIcon,
} from "lucide-react";

interface ProductDetailsProps {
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
  warnings: string[];
}

function DetailRow({
  icon: Icon,
  label,
  value,
  status,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  status: "ok" | "warning" | "danger";
}) {
  const statusColor =
    status === "ok"
      ? "text-safe"
      : status === "warning"
        ? "text-warning"
        : "text-danger";

  return (
    <div className="flex items-start gap-3 py-2.5">
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${statusColor}`} />
      <div className="min-w-0 flex-1">
        <p className="text-[11px] text-muted-foreground sm:text-xs">{label}</p>
        <p className="text-xs text-foreground sm:text-sm">{value}</p>
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="py-1.5">
      <p className="text-[11px] text-muted-foreground sm:text-xs">{label}</p>
      <p className="break-all text-xs font-medium text-foreground sm:text-sm">{value}</p>
    </div>
  );
}

export function ProductDetails({
  productInfo,
  details,
  warnings,
}: ProductDetailsProps) {
  return (
    <div className="stagger-children grid gap-3 sm:grid-cols-2 sm:gap-4">
      {/* Product Info Card */}
      <div className="rounded-xl border border-border bg-card p-4 sm:col-span-2 sm:p-5">
        <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold text-foreground sm:mb-4 sm:text-sm">
          <Globe className="h-4 w-4 text-primary" />
          Product Information
        </h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <InfoRow label="Product Title" value={productInfo.title || "Not found"} />
          <InfoRow label="Price" value={productInfo.price || "Not found"} />
          <InfoRow label="Platform" value={productInfo.platform || "Unknown"} />
          <InfoRow label="Seller" value={productInfo.seller || "Not found"} />
          <InfoRow label="Rating" value={productInfo.rating || "Not found"} />
          <InfoRow
            label="Response Time"
            value={productInfo.responseTime ? `${productInfo.responseTime}ms` : "N/A"}
          />
          {productInfo.finalUrl && (
            <div className="sm:col-span-2 lg:col-span-3">
              <InfoRow label="Final URL (after redirects)" value={productInfo.finalUrl} />
            </div>
          )}
        </div>
        {productInfo.description && (
          <div className="mt-4 border-t border-border pt-3">
            <p className="text-[11px] text-muted-foreground sm:text-xs">Description</p>
            <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-foreground sm:text-sm">
              {productInfo.description}
            </p>
          </div>
        )}
        {productInfo.images.length > 0 && (
          <div className="mt-4 border-t border-border pt-3">
            <p className="mb-2 flex items-center gap-1 text-[11px] text-muted-foreground sm:text-xs">
              <ImageIcon className="h-3 w-3" />
              Product Images
            </p>
            <div className="hide-scrollbar scroll-smooth-touch flex gap-2 overflow-x-auto pb-1">
              {productInfo.images.map((img) => (
                <img
                  key={img}
                  src={img || "/placeholder.svg"}
                  alt="Product"
                  crossOrigin="anonymous"
                  className="h-14 w-14 shrink-0 rounded-lg border border-border bg-secondary object-cover sm:h-20 sm:w-20"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = "none";
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Domain Analysis */}
      <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold text-foreground sm:mb-4 sm:text-sm">
          <Globe className="h-4 w-4 text-primary" />
          Domain Analysis
        </h3>
        <div className="divide-y divide-border">
          <DetailRow
            icon={ShieldCheck}
            label="Known Platform"
            value={details.domainAnalysis.notes}
            status={details.domainAnalysis.isKnownPlatform ? "ok" : "warning"}
          />
          <DetailRow
            icon={Info}
            label="HTTPS Encryption"
            value={
              details.domainAnalysis.isHttps
                ? "Secure connection (HTTPS)"
                : "Not secure (HTTP)"
            }
            status={details.domainAnalysis.isHttps ? "ok" : "danger"}
          />
        </div>
      </div>

      {/* Price Analysis */}
      <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold text-foreground sm:mb-4 sm:text-sm">
          <DollarSign className="h-4 w-4 text-primary" />
          Price Analysis
        </h3>
        <div className="divide-y divide-border">
          <DetailRow
            icon={DollarSign}
            label="Price Legitimacy"
            value={details.priceAnalysis.notes}
            status={details.priceAnalysis.hasPriceIndicator ? "danger" : "ok"}
          />
          <DetailRow
            icon={Info}
            label="Massive Discount"
            value={
              details.priceAnalysis.massiveDiscount
                ? "Extreme discount detected (80%+ off)"
                : "No extreme discounts"
            }
            status={details.priceAnalysis.massiveDiscount ? "danger" : "ok"}
          />
        </div>
      </div>

      {/* Seller Signals */}
      <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold text-foreground sm:mb-4 sm:text-sm">
          <Clock className="h-4 w-4 text-primary" />
          Seller Tactics
        </h3>
        <div className="divide-y divide-border">
          <DetailRow
            icon={Clock}
            label="Urgency Tactics"
            value={details.sellerSignals.notes}
            status={details.sellerSignals.urgencyTactics ? "warning" : "ok"}
          />
          <DetailRow
            icon={Info}
            label="Fake Scarcity"
            value={
              details.sellerSignals.fakeScarcity
                ? "Uses fake scarcity claims"
                : "No fake scarcity detected"
            }
            status={details.sellerSignals.fakeScarcity ? "warning" : "ok"}
          />
        </div>
      </div>

      {/* Content Quality */}
      <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold text-foreground sm:mb-4 sm:text-sm">
          <PenTool className="h-4 w-4 text-primary" />
          Content Quality
        </h3>
        <div className="divide-y divide-border">
          <DetailRow
            icon={PenTool}
            label="Writing Quality"
            value={details.contentQuality.notes}
            status={details.contentQuality.grammarIssues ? "warning" : "ok"}
          />
          <DetailRow
            icon={Info}
            label="Formatting"
            value={
              details.contentQuality.excessiveCaps
                ? "Excessive capital letters"
                : details.contentQuality.excessiveExclamation
                  ? "Excessive exclamation marks"
                  : "Normal formatting"
            }
            status={
              details.contentQuality.excessiveCaps ||
              details.contentQuality.excessiveExclamation
                ? "warning"
                : "ok"
            }
          />
        </div>
      </div>

      {/* Trust Signals */}
      <div className="rounded-xl border border-border bg-card p-4 sm:col-span-2 sm:p-5">
        <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold text-foreground sm:mb-4 sm:text-sm">
          <ShieldCheck className="h-4 w-4 text-primary" />
          Trust Signals
        </h3>
        <div className="grid gap-0 divide-y divide-border sm:grid-cols-2 sm:gap-x-6 sm:divide-y-0">
          <div className="divide-y divide-border">
            <DetailRow
              icon={ShieldCheck}
              label="Policies"
              value={details.trustSignals.notes}
              status={
                details.trustSignals.noReturnPolicy ||
                details.trustSignals.suspiciousPaymentOnly
                  ? "danger"
                  : "ok"
              }
            />
          </div>
          <div className="divide-y divide-border">
            <DetailRow
              icon={Info}
              label="Payment Methods"
              value={
                details.trustSignals.suspiciousPaymentOnly
                  ? "Only accepts untraceable payment methods"
                  : "No suspicious payment restrictions"
              }
              status={details.trustSignals.suspiciousPaymentOnly ? "danger" : "ok"}
            />
          </div>
        </div>
      </div>

      {/* Warnings */}
      {warnings.length > 0 && (
        <div className="rounded-xl border border-warning/30 bg-warning/5 p-4 sm:col-span-2 sm:p-5">
          <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold text-warning sm:mb-4 sm:text-sm">
            <AlertTriangle className="h-4 w-4" />
            Warnings ({warnings.length})
          </h3>
          <ul className="space-y-2">
            {warnings.map((warning) => (
              <li
                key={warning}
                className="flex items-start gap-2 text-xs text-warning/80 sm:text-sm"
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-warning/60" />
                {warning}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
