"use client";

import React from "react";

import {
  Globe,
  Lock,
  Server,
  Clock,
  ArrowRight,
  FileText,
  AlertTriangle,
  Info,
  Link2,
} from "lucide-react";

interface LinkDetailsProps {
  details: {
    protocol: string;
    hostname: string;
    pathname: string;
    port: string;
    searchParams: string;
    hash: string;
  };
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
  warnings: string[];
}

function DetailItem({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string | null;
}) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-3 py-2.5">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0 flex-1">
        <p className="text-[11px] text-muted-foreground sm:text-xs">{label}</p>
        <p className="break-all text-xs text-foreground sm:text-sm">{value}</p>
      </div>
    </div>
  );
}

export function LinkDetails({
  details,
  metadata,
  domainInfo,
  warnings,
}: LinkDetailsProps) {
  return (
    <div className="stagger-children grid gap-3 sm:grid-cols-2 sm:gap-4 lg:gap-5">
      {/* URL Breakdown */}
      <div className="rounded-xl border border-border bg-card p-4 sm:p-5 lg:p-6">
        <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold text-foreground sm:mb-4 sm:text-sm">
          <Link2 className="h-4 w-4 text-primary" />
          URL Breakdown
        </h3>
        <div className="divide-y divide-border">
          <DetailItem
            icon={Lock}
            label="Protocol"
            value={details.protocol.replace(":", "")}
          />
          <DetailItem icon={Globe} label="Hostname" value={details.hostname} />
          <DetailItem
            icon={ArrowRight}
            label="Path"
            value={details.pathname !== "/" ? details.pathname : "/"}
          />
          <DetailItem icon={Server} label="Port" value={details.port} />
          {details.searchParams && (
            <DetailItem
              icon={Info}
              label="Query Parameters"
              value={details.searchParams}
            />
          )}
          {details.hash && (
            <DetailItem icon={Info} label="Fragment" value={details.hash} />
          )}
        </div>
      </div>

      {/* Page Metadata */}
      <div className="rounded-xl border border-border bg-card p-4 sm:p-5 lg:p-6">
        <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold text-foreground sm:mb-4 sm:text-sm">
          <FileText className="h-4 w-4 text-primary" />
          Page Metadata
        </h3>
        <div className="divide-y divide-border">
          <DetailItem icon={FileText} label="Page Title" value={metadata.title} />
          <DetailItem
            icon={Info}
            label="Description"
            value={metadata.description}
          />
          <DetailItem
            icon={Server}
            label="Content Type"
            value={metadata.contentType}
          />
          <DetailItem
            icon={Info}
            label="Status Code"
            value={metadata.statusCode?.toString() ?? null}
          />
          <DetailItem
            icon={Clock}
            label="Response Time"
            value={metadata.responseTime ? `${metadata.responseTime}ms` : null}
          />
          <DetailItem
            icon={Server}
            label="Server"
            value={metadata.serverHeader}
          />
          {metadata.redirected && (
            <DetailItem
              icon={ArrowRight}
              label="Redirected To"
              value={metadata.finalUrl}
            />
          )}
        </div>
      </div>

      {/* Domain Info */}
      <div className="rounded-xl border border-border bg-card p-4 sm:p-5 lg:p-6">
        <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold text-foreground sm:mb-4 sm:text-sm">
          <Globe className="h-4 w-4 text-primary" />
          Domain Information
        </h3>
        <div className="divide-y divide-border">
          <DetailItem icon={Info} label="TLD" value={domainInfo.tld} />
          <DetailItem
            icon={Info}
            label="Domain Length"
            value={`${domainInfo.domainLength} characters`}
          />
          <DetailItem
            icon={Info}
            label="Type"
            value={domainInfo.isIP ? "IP Address" : "Domain Name"}
          />
          {domainInfo.hasSubdomain && (
            <DetailItem
              icon={Info}
              label="Subdomains"
              value={domainInfo.subdomains.join(", ")}
            />
          )}
        </div>
      </div>

      {/* Warnings */}
      {warnings.length > 0 && (
        <div className="rounded-xl border border-warning/30 bg-warning/5 p-4 sm:p-5 lg:p-6">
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
