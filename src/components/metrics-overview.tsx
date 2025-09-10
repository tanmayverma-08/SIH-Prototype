"use client";

import * as React from "react";
import { ChartArea, Gauge, MonitorCheck, MonitorDot, TrendingUp, ChartBarDecreasing, Percent, SquareActivity, ChartPie, ChartNoAxesCombined } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { toast } from "sonner";

type ThreatLevel = "low" | "moderate" | "high" | "critical";
type SystemStatus = "operational" | "degraded" | "maintenance" | "offline";

export interface MetricsOverviewData {
  totalReports: number;
  totalReportsChange: number; // percent, can be negative
  activeThreats: number;
  activeThreatsChange: number; // percent
  threatLevel: ThreatLevel;
  verifiedIncidents: number;
  verifiedIncidentsChange: number; // percent
  affectedPopulation: number;
  affectedPopulationChange: number; // percent
  systemStatus: SystemStatus;
  processingRatePerMin: number;
  processingChange: number; // percent
}

interface QuickActions {
  onViewReports?: () => void;
  onOpenThreats?: () => void;
  onVerifyIncident?: () => void;
  onManagePopulation?: () => void;
  onSystemSettings?: () => void;
}

export interface MetricsOverviewProps extends Partial<QuickActions> {
  className?: string;
  live?: boolean;
  pollIntervalMs?: number;
  data: MetricsOverviewData;
}

const numberFmt = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 });
const percentFmt = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });

function statusColor(level: ThreatLevel) {
  switch (level) {
    case "low":
      return { bg: "bg-[var(--color-surface-2)]", dot: "bg-[var(--color-success)]", text: "text-[var(--color-on-surface)]" };
    case "moderate":
      return { bg: "bg-[var(--color-surface-2)]", dot: "bg-[var(--color-accent)]", text: "text-[var(--color-on-surface)]" };
    case "high":
      return { bg: "bg-[var(--color-surface-2)]", dot: "bg-[var(--color-chart-3)]", text: "text-[var(--color-on-surface)]" };
    case "critical":
      return { bg: "bg-[var(--color-surface-2)]", dot: "bg-[var(--color-destructive)]", text: "text-[var(--color-on-surface)]" };
  }
}

function systemPill(status: SystemStatus) {
  switch (status) {
    case "operational":
      return { label: "Operational", dot: "bg-[var(--color-success)]", className: "bg-[var(--color-surface-2)] text-[var(--color-on-surface)]" };
    case "degraded":
      return { label: "Degraded", dot: "bg-[var(--color-chart-3)]", className: "bg-[var(--color-surface-2)] text-[var(--color-on-surface)]" };
    case "maintenance":
      return { label: "Maint.", dot: "bg-[var(--color-accent)]", className: "bg-[var(--color-surface-2)] text-[var(--color-on-surface)]" };
    case "offline":
      return { label: "Offline", dot: "bg-[var(--color-destructive)]", className: "bg-[var(--color-surface-2)] text-[var(--color-on-surface)]" };
  }
}

type TrendProps = { value: number; ariaLabel: string };

function TrendBadge({ value, ariaLabel }: TrendProps) {
  const positive = value >= 0;
  return (
    <span
      aria-label={ariaLabel}
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
        "border",
        positive
          ? "border-transparent bg-[color:rgb(34_197_94_/_.12)] text-[var(--color-success)]"
          : "border-transparent bg-[color:rgb(239_68_68_/_.12)] text-[var(--color-destructive)]"
      )}
    >
      {positive ? (
        <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
      ) : (
        <ChartBarDecreasing className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      <span className="sr-only">{positive ? "Increase" : "Decrease"}:</span>
      {percentFmt.format(Math.abs(value))}%
    </span>
  );
}

type MetricCardProps = {
  title: string;
  icon: React.ReactNode;
  value: string;
  sublabel?: React.ReactNode;
  trend: number;
  actions?: React.ReactNode;
  "aria-label"?: string;
};

function MetricCard({
  title,
  icon,
  value,
  sublabel,
  trend,
  actions,
  "aria-label": ariaLabel,
}: MetricCardProps) {
  return (
    <Card
      role="region"
      aria-label={ariaLabel ?? title}
      className={cn(
        "bg-card text-card-foreground border border-border",
        "rounded-[var(--radius)] shadow-sm transition-colors"
      )}
    >
      <CardHeader className="space-y-2 pb-2">
        <div className="flex items-center gap-2">
          <div
            className={cn(
              "inline-flex h-8 w-8 items-center justify-center rounded-md",
              "bg-[var(--color-surface-2)] text-[var(--color-on-surface)]"
            )}
            aria-hidden="true"
          >
            {icon}
          </div>
          <CardTitle className="text-sm font-semibold text-[var(--color-on-surface)] min-w-0 truncate">
            {title}
          </CardTitle>
          <div className="ml-auto">
            <TrendBadge value={trend} ariaLabel={`${title} trend`} />
          </div>
        </div>
        {sublabel ? (
          <div className="text-xs text-muted-foreground min-w-0 break-words">{sublabel}</div>
        ) : null}
      </CardHeader>
      <CardContent className="pt-2">
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <div className="text-2xl font-semibold tracking-tight">{value}</div>
          </div>
          {actions ? <div className="shrink-0">{actions}</div> : null}
        </div>
      </CardContent>
    </Card>
  );
}

export default function MetricsOverview({
  className,
  live = true,
  pollIntervalMs = 8000,
  data,
  onViewReports,
  onOpenThreats,
  onVerifyIncident,
  onManagePopulation,
  onSystemSettings,
}: MetricsOverviewProps) {
  const [metrics, setMetrics] = React.useState<MetricsOverviewData>(data);

  React.useEffect(() => {
    setMetrics(data);
  }, [data]);

  React.useEffect(() => {
    if (!live) return;
    let mounted = true;
    const id = setInterval(() => {
      if (!mounted) return;
      setMetrics((prev) => {
        // lightweight pseudo-real-time drift
        const drift = (v: number, maxDelta: number, floor = 0) =>
          Math.max(floor, Math.round(v + (Math.random() * 2 - 1) * maxDelta));
        const changeDrift = (pct: number) =>
          Math.max(-99, Math.min(99, +(pct + (Math.random() * 2 - 1) * 1.2).toFixed(1)));
        const threatLevel: ThreatLevel =
          prev.activeThreats > 15
            ? "critical"
            : prev.activeThreats > 8
            ? "high"
            : prev.activeThreats > 3
            ? "moderate"
            : "low";
        const systemStatus: SystemStatus =
          prev.activeThreats > 20
            ? "degraded"
            : prev.systemStatus === "maintenance"
            ? "maintenance"
            : "operational";
        return {
          ...prev,
          totalReports: drift(prev.totalReports, 25),
          totalReportsChange: changeDrift(prev.totalReportsChange),
          activeThreats: drift(prev.activeThreats, 2),
          activeThreatsChange: changeDrift(prev.activeThreatsChange),
          threatLevel,
          verifiedIncidents: drift(prev.verifiedIncidents, 1),
          verifiedIncidentsChange: changeDrift(prev.verifiedIncidentsChange),
          affectedPopulation: drift(prev.affectedPopulation, 250),
          affectedPopulationChange: changeDrift(prev.affectedPopulationChange),
          processingRatePerMin: Math.max(0, +(prev.processingRatePerMin + (Math.random() * 2 - 1) * 3).toFixed(0)),
          processingChange: changeDrift(prev.processingChange),
          systemStatus,
        };
      });
    }, pollIntervalMs);
    return () => {
      mounted = false;
      clearInterval(id);
    };
  }, [live, pollIntervalMs]);

  const threatColors = statusColor(metrics.threatLevel);
  const sys = systemPill(metrics.systemStatus);

  const handle = (fn: (() => void) | undefined, fallbackMsg: string) => () => {
    if (fn) return fn();
    toast(fallbackMsg);
  };

  return (
    <TooltipProvider delayDuration={200}>
      <section
        className={cn(
          "w-full max-w-full",
          "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5",
          className
        )}
        aria-label="Key performance metrics"
      >
        <MetricCard
          title="Total Reports"
          aria-label="Total reports collected"
          icon={<ChartArea className="h-4 w-4 text-[var(--color-chart-1)]" />}
          value={numberFmt.format(metrics.totalReports)}
          sublabel={
            <span className="inline-flex items-center gap-1">
              <Percent className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
              <span>Change</span>
            </span>
          }
          trend={metrics.totalReportsChange}
          actions={
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="secondary"
                  size="sm"
                  className="bg-secondary text-secondary-foreground hover:bg-[var(--color-surface-2)]"
                  onClick={handle(onViewReports, "Opening reports...")}
                >
                  <ChartNoAxesCombined className="mr-1.5 h-3.5 w-3.5" />
                  View
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top" asChild>
                <div className="text-xs">Open all collected reports</div>
              </TooltipContent>
            </Tooltip>
          }
        />

        <Card className={cn("bg-card text-card-foreground border border-border rounded-[var(--radius)] shadow-sm")}>
          <CardHeader className="space-y-2 pb-2">
            <div className="flex items-center gap-2">
              <div className={cn("inline-flex h-8 w-8 items-center justify-center rounded-md", threatColors.bg, threatColors.text)}>
                <SquareActivity className="h-4 w-4" aria-hidden="true" />
              </div>
              <CardTitle className="text-sm font-semibold text-[var(--color-on-surface)] min-w-0 truncate">
                Active Threat Alerts
              </CardTitle>
              <div className="ml-auto">
                <TrendBadge value={metrics.activeThreatsChange} ariaLabel="Active threat trend" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Threat level</span>
              <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium", threatColors.bg, threatColors.text, "border border-border")}>
                <span className={cn("h-1.5 w-1.5 rounded-full", threatColors.dot, "animate-pulse")} aria-hidden="true" />
                {metrics.threatLevel.charAt(0).toUpperCase() + metrics.threatLevel.slice(1)}
              </span>
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="flex items-end justify-between gap-4">
              <div className="min-w-0">
                <div className="text-2xl font-semibold tracking-tight">{numberFmt.format(metrics.activeThreats)}</div>
                <div className="mt-1 text-xs text-muted-foreground">alerts monitoring</div>
              </div>
              <div className="flex items-center gap-2">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="bg-secondary text-secondary-foreground hover:bg-[var(--color-surface-2)]"
                      onClick={handle(onOpenThreats, "Opening threat center...")}
                    >
                      <ChartPie className="mr-1.5 h-3.5 w-3.5" />
                      Review
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="top" asChild>
                    <div className="text-xs">Review active alerts</div>
                  </TooltipContent>
                </Tooltip>
              </div>
            </div>
          </CardContent>
        </Card>

        <MetricCard
          title="Verified Incidents"
          aria-label="Verified incidents"
          icon={<MonitorCheck className="h-4 w-4 text-[var(--color-chart-5)]" />}
          value={numberFmt.format(metrics.verifiedIncidents)}
          sublabel={<span className="text-xs">confirmed by analysts</span>}
          trend={metrics.verifiedIncidentsChange}
          actions={
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="secondary"
                  size="sm"
                  className="bg-secondary text-secondary-foreground hover:bg-[var(--color-surface-2)]"
                  onClick={handle(onVerifyIncident, "Opening incident queue...")}
                >
                  <MonitorCheck className="mr-1.5 h-3.5 w-3.5" />
                  Verify
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top" asChild>
                <div className="text-xs">Open verification queue</div>
              </TooltipContent>
            </Tooltip>
          }
        />

        <MetricCard
          title="Affected Population"
          aria-label="Estimated affected population"
          icon={<ChartArea className="h-4 w-4 text-[var(--color-accent)]" />}
          value={numberFmt.format(metrics.affectedPopulation)}
          sublabel={<span className="text-xs">estimated individuals</span>}
          trend={metrics.affectedPopulationChange}
          actions={
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="secondary"
                  size="sm"
                  className="bg-secondary text-secondary-foreground hover:bg-[var(--color-surface-2)]"
                  onClick={handle(onManagePopulation, "Opening population impact...")}
                >
                  <ChartNoAxesCombined className="mr-1.5 h-3.5 w-3.5" />
                  Manage
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top" asChild>
                <div className="text-xs">Adjust impact assumptions</div>
              </TooltipContent>
            </Tooltip>
          }
        />

        <Card className="bg-card text-card-foreground border border-border rounded-[var(--radius)] shadow-sm">
          <CardHeader className="space-y-2 pb-2">
            <div className="flex items-center gap-2">
              <div className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-[var(--color-surface-2)] text-[var(--color-on-surface)]">
                <Gauge className="h-4 w-4" aria-hidden="true" />
              </div>
              <CardTitle className="text-sm font-semibold text-[var(--color-on-surface)] min-w-0 truncate">
                System Processing
              </CardTitle>
              <div className="ml-auto">
                <TrendBadge value={metrics.processingChange} ariaLabel="Processing trend" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge
                variant="secondary"
                className={cn(
                  "rounded-full px-2 py-0.5 text-[11px] font-medium border border-border",
                  sys.className
                )}
              >
                <span className={cn("mr-1 inline-block h-1.5 w-1.5 rounded-full", sys.dot, metrics.systemStatus !== "offline" ? "animate-pulse" : "")} aria-hidden="true" />
                {sys.label}
              </Badge>
              <div className="text-xs text-muted-foreground" aria-live="polite">
                <span className="sr-only">Processing rate:</span>
                {numberFmt.format(metrics.processingRatePerMin)}/min
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="flex items-end justify-between gap-4">
              <div className="min-w-0">
                <div className="text-2xl font-semibold tracking-tight">
                  {metrics.systemStatus === "offline" ? "Paused" : "Active"}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">pipeline health</div>
              </div>
              <div className="flex items-center gap-2">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="bg-secondary text-secondary-foreground hover:bg-[var(--color-surface-2)]"
                      onClick={handle(onSystemSettings, "Opening system settings...")}
                    >
                      <MonitorDot className="mr-1.5 h-3.5 w-3.5" />
                      Settings
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="top" asChild>
                    <div className="text-xs">Manage processing pipelines</div>
                  </TooltipContent>
                </Tooltip>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>
    </TooltipProvider>
  );
}