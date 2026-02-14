"use client";

import React from "react";

import {
  Link2,
  Brain,
  FileText,
  MousePointerClick,
  AlertTriangle,
  Info,
  ShieldAlert,
  UserCheck,
  DollarSign,
  KeyRound,
} from "lucide-react";

interface MessageDetailsProps {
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
  warnings: string[];
  linksFound: string[];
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
        <p className="break-all text-xs text-foreground sm:text-sm">{value}</p>
      </div>
    </div>
  );
}

export function MessageDetails({
  details,
  warnings,
  linksFound,
}: MessageDetailsProps) {
  return (
    <div className="stagger-children grid gap-3 sm:grid-cols-2 sm:gap-4">
      {/* Phishing Indicators */}
      <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold text-foreground sm:mb-4 sm:text-sm">
          <ShieldAlert className="h-4 w-4 text-primary" />
          Phishing Indicators
        </h3>
        <div className="divide-y divide-border">
          <DetailRow
            icon={Link2}
            label="Links in Message"
            value={
              details.phishingIndicators.hasLinks
                ? details.phishingIndicators.hasSuspiciousLinks
                  ? "Suspicious links detected"
                  : `${linksFound.length} link(s) found - appear normal`
                : "No links found"
            }
            status={
              details.phishingIndicators.hasSuspiciousLinks
                ? "danger"
                : details.phishingIndicators.hasLinks
                  ? "warning"
                  : "ok"
            }
          />
          <DetailRow
            icon={UserCheck}
            label="Impersonation"
            value={
              details.phishingIndicators.impersonation
                ? "May be impersonating a known brand or authority"
                : "No impersonation detected"
            }
            status={details.phishingIndicators.impersonation ? "danger" : "ok"}
          />
        </div>
      </div>

      {/* Social Engineering */}
      <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold text-foreground sm:mb-4 sm:text-sm">
          <Brain className="h-4 w-4 text-primary" />
          Social Engineering
        </h3>
        <div className="divide-y divide-border">
          <DetailRow
            icon={Info}
            label="Tactics Detected"
            value={
              details.socialEngineering.notes === "No social engineering detected"
                ? "No manipulation tactics found"
                : `Tactics: ${details.socialEngineering.notes}`
            }
            status={
              details.socialEngineering.urgency ||
              details.socialEngineering.fear ||
              details.socialEngineering.greed
                ? "danger"
                : details.socialEngineering.authority
                  ? "warning"
                  : "ok"
            }
          />
          <DetailRow
            icon={Info}
            label="Emotional Manipulation"
            value={
              details.socialEngineering.fear
                ? "Uses fear to manipulate"
                : details.socialEngineering.greed
                  ? "Uses greed/rewards to entice"
                  : details.socialEngineering.urgency
                    ? "Creates false urgency"
                    : "No emotional manipulation"
            }
            status={
              details.socialEngineering.fear || details.socialEngineering.greed
                ? "danger"
                : details.socialEngineering.urgency
                  ? "warning"
                  : "ok"
            }
          />
        </div>
      </div>

      {/* Content Analysis */}
      <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold text-foreground sm:mb-4 sm:text-sm">
          <FileText className="h-4 w-4 text-primary" />
          Content Analysis
        </h3>
        <div className="divide-y divide-border">
          <DetailRow
            icon={FileText}
            label="Content Quality"
            value={details.contentAnalysis.notes}
            status={details.contentAnalysis.grammarIssues ? "warning" : "ok"}
          />
          <DetailRow
            icon={Info}
            label="Greeting Style"
            value={
              details.contentAnalysis.genericGreeting
                ? "Generic greeting (Dear Customer, etc.) - typical of mass phishing"
                : "No generic greeting detected"
            }
            status={details.contentAnalysis.genericGreeting ? "warning" : "ok"}
          />
          <DetailRow
            icon={KeyRound}
            label="Personal Info Request"
            value={
              details.contentAnalysis.personalInfoRequest
                ? "Requests sensitive personal information"
                : "No personal information requested"
            }
            status={
              details.contentAnalysis.personalInfoRequest ? "danger" : "ok"
            }
          />
        </div>
      </div>

      {/* Action Requests */}
      <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold text-foreground sm:mb-4 sm:text-sm">
          <MousePointerClick className="h-4 w-4 text-primary" />
          Action Requests
        </h3>
        <div className="divide-y divide-border">
          <DetailRow
            icon={MousePointerClick}
            label="Summary"
            value={details.actionRequests.notes}
            status={
              details.actionRequests.sendMoney ||
              details.actionRequests.shareCredentials
                ? "danger"
                : details.actionRequests.clickLink ||
                    details.actionRequests.callNumber
                  ? "warning"
                  : "ok"
            }
          />
          <DetailRow
            icon={DollarSign}
            label="Money Request"
            value={
              details.actionRequests.sendMoney
                ? "Asks you to send money or make a payment"
                : "No money requested"
            }
            status={details.actionRequests.sendMoney ? "danger" : "ok"}
          />
        </div>
      </div>

      {/* Links Found */}
      {linksFound.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-4 sm:col-span-2 sm:p-5">
          <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold text-foreground sm:mb-4 sm:text-sm">
            <Link2 className="h-4 w-4 text-primary" />
            Links Found ({linksFound.length})
          </h3>
          <ul className="space-y-2">
            {linksFound.map((link, i) => (
              <li
                key={`${link}-${i}`}
                className="flex items-start gap-2 rounded-lg border border-border bg-secondary/40 p-2.5 text-xs sm:p-3 sm:text-sm"
              >
                <Link2 className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="break-all text-foreground">{link}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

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
