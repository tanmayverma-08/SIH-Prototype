"use client"

import React from "react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  ChartLine,
  ChartArea,
  ChartScatter,
  ChartPie,
  ChartNoAxesCombined,
  ChartBarIncreasing,
  ChartBarBig,
  TrendingUp,
  TrendingDown,
  ChartSpline,
  FileChartLine,
} from "lucide-react"

type DateRange = {
  from: string
  to: string
}

type MetricPoint = {
  ts: string
  value: number
  lower?: number
  upper?: number
}

type HeatCell = {
  day: number // 0-6 (Sun-Sat)
  hour: number // 0-23
  intensity: number // 0..1
}

type SentimentPoint = {
  ts: string
  positive: number
  neutral: number
  negative: number
}

type AccuracyPoint = {
  ts: string
  accuracy: number // 0..1
  lower: number
  upper: number
}

type CorrelationPoint = {
  ts: string
  incidents: number
  precipMm: number
  windKph: number
}

type ComparativeSeries = {
  id: string
  label: string
  colorVar: string // css var reference like var(--chart-1)
  points: { ts: string; value: number }[]
}

export type AnalyticsDashboardProps = {
  className?: string
  style?: React.CSSProperties
  title?: string
  dateRange?: DateRange
  onDateRangeChange?: (range: DateRange) => void
  onExport?: (range: DateRange) => Promise<void> | void
  // Data props (optional – falls back to demo data)
  trend?: MetricPoint[]
  heatmap?: HeatCell[]
  sentiment?: SentimentPoint[]
  accuracy?: AccuracyPoint[]
  correlation?: CorrelationPoint[]
  comparative?: ComparativeSeries[]
}

const defaultRange: DateRange = {
  from: new Date(Date.now() - 1000 * 60 * 60 * 24 * 13).toISOString().slice(0, 10),
  to: new Date().toISOString().slice(0, 10),
}

function formatPct(n: number) {
  return `${(n * 100).toFixed(1)}%`
}

function formatK(n: number) {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`
  return `${n}`
}

function buildDemoTrend(): MetricPoint[] {
  const now = Date.now()
  const pts: MetricPoint[] = []
  for (let i = 13; i >= 0; i--) {
    const base = 180 + Math.sin(i / 2) * 60 + (i % 3 === 0 ? 40 : 0)
    const v = Math.max(20, Math.round(base + (Math.random() - 0.5) * 30))
    const ci = 20 + Math.random() * 15
    pts.push({
      ts: new Date(now - i * 24 * 3600 * 1000).toISOString().slice(0, 10),
      value: v,
      lower: Math.max(0, v - ci),
      upper: v + ci,
    })
  }
  return pts
}

function buildDemoHeatmap(): HeatCell[] {
  const cells: HeatCell[] = []
  for (let d = 0; d < 7; d++) {
    for (let h = 0; h < 24; h++) {
      // busier evenings and mid-week
      const peak = Math.max(0, Math.sin((h - 18) / 4) * 0.7) + (d >= 2 && d <= 4 ? 0.2 : 0)
      const v = Math.min(1, Math.max(0, peak + (Math.random() - 0.3) * 0.2))
      cells.push({ day: d, hour: h, intensity: v })
    }
  }
  return cells
}

function buildDemoSentiment(): SentimentPoint[] {
  const now = Date.now()
  const pts: SentimentPoint[] = []
  for (let i = 13; i >= 0; i--) {
    const pos = 0.45 + Math.sin(i / 3) * 0.06 + (Math.random() - 0.5) * 0.04
    const neg = 0.22 + Math.cos(i / 3) * 0.05 + (Math.random() - 0.5) * 0.03
    const clamp = (n: number) => Math.min(0.9, Math.max(0.05, n))
    const p = clamp(pos)
    const n = clamp(neg)
    const neutral = Math.max(0.05, 1 - p - n)
    pts.push({
      ts: new Date(now - i * 24 * 3600 * 1000).toISOString().slice(0, 10),
      positive: p,
      negative: n,
      neutral,
    })
  }
  return pts
}

function buildDemoAccuracy(): AccuracyPoint[] {
  const now = Date.now()
  const pts: AccuracyPoint[] = []
  for (let i = 13; i >= 0; i--) {
    const acc = 0.87 + Math.sin(i / 2.5) * 0.03 + (Math.random() - 0.5) * 0.015
    const low = Math.max(0.5, acc - 0.03 - Math.random() * 0.015)
    const up = Math.min(0.99, acc + 0.03 + Math.random() * 0.015)
    pts.push({
      ts: new Date(now - i * 24 * 3600 * 1000).toISOString().slice(0, 10),
      accuracy: Math.min(0.99, Math.max(0.5, acc)),
      lower: low,
      upper: up,
    })
  }
  return pts
}

function buildDemoCorrelation(): CorrelationPoint[] {
  const now = Date.now()
  const pts: CorrelationPoint[] = []
  for (let i = 13; i >= 0; i--) {
    const incidents = Math.round(120 + Math.sin(i / 1.8) * 40 + (Math.random() - 0.5) * 25)
    const precipMm = Math.max(0, Math.round(Math.sin(i / 2.2) * 10 + (Math.random() - 0.4) * 6))
    const windKph = Math.max(0, Math.round(15 + Math.cos(i / 2) * 8 + (Math.random() - 0.5) * 5))
    pts.push({
      ts: new Date(now - i * 24 * 3600 * 1000).toISOString().slice(0, 10),
      incidents,
      precipMm,
      windKph,
    })
  }
  return pts
}

function buildDemoComparative(): ComparativeSeries[] {
  const now = Date.now()
  const ts = Array.from({ length: 14 }).map((_, idx) =>
    new Date(now - (13 - idx) * 24 * 3600 * 1000).toISOString().slice(0, 10),
  )
  const mk = (label: string, colorVar: string, fn: (i: number) => number, id: string): ComparativeSeries => ({
    id,
    label,
    colorVar,
    points: ts.map((t, i) => ({ ts: t, value: Math.max(0, Math.round(fn(i))) })),
  })
  return [
    mk("Reports", "var(--chart-1)", (i) => 150 + Math.sin(i / 2) * 50 + (i % 3 === 0 ? 35 : 0), "reports"),
    mk("Verified Incidents", "var(--chart-4)", (i) => 60 + Math.cos(i / 3) * 20 + (i % 4 === 0 ? 12 : 0), "verified"),
    mk("Active Threats", "var(--chart-2)", (i) => 25 + Math.sin(i / 1.7) * 10 + (i % 5 === 0 ? 8 : 0), "active"),
  ]
}

export default function AnalyticsDashboard({
  className,
  style,
  title = "Analytics & Modeling",
  dateRange,
  onDateRangeChange,
  onExport,
  trend = buildDemoTrend(),
  heatmap = buildDemoHeatmap(),
  sentiment = buildDemoSentiment(),
  accuracy = buildDemoAccuracy(),
  correlation = buildDemoCorrelation(),
  comparative = buildDemoComparative(),
}: AnalyticsDashboardProps) {
  const [range, setRange] = React.useState<DateRange>(dateRange ?? defaultRange)
  const [compareA, setCompareA] = React.useState<string>(comparative[0]?.id ?? "reports")
  const [compareB, setCompareB] = React.useState<string>(comparative[1]?.id ?? "verified")

  React.useEffect(() => {
    if (dateRange) setRange(dateRange)
  }, [dateRange])

  function handleRangeChange(next: Partial<DateRange>) {
    const newRange = { ...range, ...next }
    setRange(newRange)
    onDateRangeChange?.(newRange)
  }

  async function handleExport() {
    try {
      if (onExport) {
        await onExport(range)
      } else {
        await new Promise((r) => setTimeout(r, 400))
      }
      toast.success("Export started", {
        description: `Generating analytics export for ${range.from} → ${range.to}`,
      })
    } catch (e) {
      toast.error("Export failed", {
        description: "Please try again later.",
      })
    }
  }

  // Derived quick stats
  const totalReports = trend.reduce((a, b) => a + (b.value ?? 0), 0)
  const last = trend[trend.length - 1]
  const prev = trend[trend.length - 2]
  const delta = last && prev ? last.value - prev.value : 0

  return (
    <section className={cn("w-full max-w-full", className)} style={style} aria-label="Analytics dashboard section">
      <div className="mb-4 flex w-full flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl md:text-2xl font-semibold tracking-tight text-foreground">{title}</h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Trend analysis, pattern recognition, predictive accuracy, and weather correlation
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select onValueChange={(v) => {
            const now = new Date()
            if (v === "7d") {
              handleRangeChange({
                from: new Date(now.getTime() - 6 * 24 * 3600 * 1000).toISOString().slice(0, 10),
                to: now.toISOString().slice(0, 10),
              })
            } else if (v === "14d") {
              handleRangeChange({
                from: new Date(now.getTime() - 13 * 24 * 3600 * 1000).toISOString().slice(0, 10),
                to: now.toISOString().slice(0, 10),
              })
            } else if (v === "30d") {
              handleRangeChange({
                from: new Date(now.getTime() - 29 * 24 * 3600 * 1000).toISOString().slice(0, 10),
                to: now.toISOString().slice(0, 10),
              })
            }
          }}>
            <SelectTrigger className="min-w-[7.5rem] bg-card">
              <SelectValue placeholder="Range" />
            </SelectTrigger>
            <SelectContent className="bg-popover">
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="14d">Last 14 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
            </SelectContent>
          </Select>
          <div className="hidden items-center gap-2 sm:flex">
            <input
              aria-label="From date"
              type="date"
              className="h-9 rounded-md border bg-card px-2 text-sm outline-none ring-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--ring)]"
              value={range.from}
              onChange={(e) => handleRangeChange({ from: e.target.value })}
            />
            <span className="text-muted-foreground text-xs">to</span>
            <input
              aria-label="To date"
              type="date"
              className="h-9 rounded-md border bg-card px-2 text-sm outline-none ring-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--ring)]"
              value={range.to}
              onChange={(e) => handleRangeChange({ to: e.target.value })}
            />
          </div>
          <Button onClick={handleExport} className="gap-2 bg-primary text-primary-foreground hover:opacity-90">
            <FileChartLine className="h-4 w-4" aria-hidden />
            Export
          </Button>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card className="bg-card border text-card-foreground">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Reports</CardTitle>
              <ChartBarIncreasing className="h-4 w-4 text-[var(--chart-1)]" aria-hidden />
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="text-2xl font-semibold">{formatK(totalReports)}</div>
            <div className="mt-1 text-xs text-muted-foreground">Aggregated over selected period</div>
          </CardContent>
        </Card>
        <Card className="bg-card border text-card-foreground">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Latest Daily Trend</CardTitle>
              {(delta ?? 0) >= 0 ? (
                <TrendingUp className="h-4 w-4 text-[var(--chart-5)]" aria-hidden />
              ) : (
                <TrendingDown className="h-4 w-4 text-[var(--destructive)]" aria-hidden />
              )}
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="text-2xl font-semibold">{last?.value ?? "-"}</div>
            <div className="mt-1 text-xs text-muted-foreground">
              {delta >= 0 ? "+" : ""}
              {delta} vs prev day
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card border text-card-foreground">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">NLP Accuracy</CardTitle>
              <ChartLine className="h-4 w-4 text-[var(--chart-4)]" aria-hidden />
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="text-2xl font-semibold">{formatPct(accuracy[accuracy.length - 1]?.accuracy ?? 0.9)}</div>
            <div className="mt-1 text-xs text-muted-foreground">With 95% CI displayed below</div>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-card border text-card-foreground">
        <CardHeader className="pb-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ChartNoAxesCombined className="h-5 w-5 text-[var(--chart-1)]" aria-hidden />
              <CardTitle className="text-base sm:text-lg">Analytics</CardTitle>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="bg-secondary text-secondary-foreground">
                Weather feeds
              </Badge>
              <Badge variant="secondary" className="bg-secondary text-secondary-foreground">
                Gov data
              </Badge>
            </div>
          </div>
          <CardDescription className="mt-2">
            Interactive charts for trends, heatmaps, sentiment, accuracy, and correlations
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <Tabs defaultValue="trend" className="w-full">
            <TabsList className="w-full justify-start gap-1 overflow-x-auto">
              <TabsTrigger value="trend" className="data-[state=active]:bg-secondary">
                <ChartArea className="mr-2 h-4 w-4" aria-hidden />
                Trends
              </TabsTrigger>
              <TabsTrigger value="heatmap" className="data-[state=active]:bg-secondary">
                <ChartBarBig className="mr-2 h-4 w-4" aria-hidden />
                Heatmap
              </TabsTrigger>
              <TabsTrigger value="sentiment" className="data-[state=active]:bg-secondary">
                <ChartPie className="mr-2 h-4 w-4" aria-hidden />
                Sentiment
              </TabsTrigger>
              <TabsTrigger value="accuracy" className="data-[state=active]:bg-secondary">
                <ChartSpline className="mr-2 h-4 w-4" aria-hidden />
                Accuracy
              </TabsTrigger>
              <TabsTrigger value="weather" className="data-[state=active]:bg-secondary">
                <ChartScatter className="mr-2 h-4 w-4" aria-hidden />
                Weather
              </TabsTrigger>
              <TabsTrigger value="compare" className="data-[state=active]:bg-secondary">
                <ChartLine className="mr-2 h-4 w-4" aria-hidden />
                Comparative
              </TabsTrigger>
            </TabsList>

            <TabsContent value="trend" className="mt-4">
              <div className="w-full">
                <ChartLineWithCI points={trend} height={220} ariaLabel="Report trend with confidence interval" />
                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                  <LegendDot label="Model prediction" color="var(--chart-1)" />
                  <LegendDot label="95% CI" color="var(--muted-foreground)" variant="dashed" />
                  <Separator orientation="vertical" className="mx-1 h-4 bg-border" />
                  <span className="text-muted-foreground">
                    Date range: {range.from} → {range.to}
                  </span>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="heatmap" className="mt-4">
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ChartBarIncreasing className="h-4 w-4 text-[var(--chart-2)]" aria-hidden />
                    <span className="text-sm font-medium">Activity by Hour × Weekday</span>
                  </div>
                  <span className="text-xs text-muted-foreground">Darker = higher activity</span>
                </div>
                <HeatmapGrid cells={heatmap} />
              </div>
            </TabsContent>

            <TabsContent value="sentiment" className="mt-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <Card className="bg-secondary border-0">
                  <CardHeader className="pb-1">
                    <CardTitle className="text-sm">Positive</CardTitle>
                    <CardDescription>Share over time</CardDescription>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <StackedAreaSmall data={sentiment.map((d) => ({ ts: d.ts, value: d.positive }))} color="var(--chart-5)" />
                  </CardContent>
                </Card>
                <Card className="bg-secondary border-0">
                  <CardHeader className="pb-1">
                    <CardTitle className="text-sm">Neutral</CardTitle>
                    <CardDescription>Share over time</CardDescription>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <StackedAreaSmall data={sentiment.map((d) => ({ ts: d.ts, value: d.neutral }))} color="var(--chart-4)" />
                  </CardContent>
                </Card>
                <Card className="bg-secondary border-0">
                  <CardHeader className="pb-1">
                    <CardTitle className="text-sm">Negative</CardTitle>
                    <CardDescription>Share over time</CardDescription>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <StackedAreaSmall data={sentiment.map((d) => ({ ts: d.ts, value: d.negative }))} color="var(--destructive)" />
                  </CardContent>
                </Card>
              </div>
              <div className="mt-4">
                <SentimentStackedArea data={sentiment} height={220} />
                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                  <LegendDot label="Positive" color="var(--chart-5)" />
                  <LegendDot label="Neutral" color="var(--chart-4)" />
                  <LegendDot label="Negative" color="var(--destructive)" />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="accuracy" className="mt-4">
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <ChartSpline className="h-4 w-4 text-[var(--chart-4)]" aria-hidden />
                  <span className="text-sm font-medium">NLP Model Accuracy with Confidence Interval</span>
                </div>
                <AccuracyChart points={accuracy} height={220} />
                <div className="mt-2 text-xs text-muted-foreground">
                  Current accuracy {formatPct(accuracy[accuracy.length - 1]?.accuracy ?? 0.9)} with 95% CI.
                </div>
              </div>
            </TabsContent>

            <TabsContent value="weather" className="mt-4">
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <ChartScatter className="h-4 w-4 text-[var(--chart-3)]" aria-hidden />
                  <span className="text-sm font-medium">Incident Correlation vs Weather</span>
                </div>
                <WeatherCorrelationChart points={correlation} height={240} />
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                  <LegendDot label="Incidents" color="var(--chart-1)" />
                  <LegendDot label="Precipitation (mm)" color="var(--chart-3)" />
                  <LegendDot label="Wind (kph)" color="var(--chart-2)" />
                  <span className="text-muted-foreground">Integrated historical weather and feeds</span>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="compare" className="mt-4">
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <ChartLine className="h-4 w-4 text-[var(--chart-1)]" aria-hidden />
                  <span className="text-sm font-medium">Comparative Analysis</span>
                  <span className="text-xs text-muted-foreground">Select two metrics to compare</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Select value={compareA} onValueChange={setCompareA}>
                    <SelectTrigger className="min-w-[10rem] bg-card">
                      <SelectValue placeholder="Series A" />
                    </SelectTrigger>
                    <SelectContent className="bg-popover">
                      {comparative.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <span className="text-xs text-muted-foreground">vs</span>
                  <Select value={compareB} onValueChange={setCompareB}>
                    <SelectTrigger className="min-w-[10rem] bg-card">
                      <SelectValue placeholder="Series B" />
                    </SelectTrigger>
                    <SelectContent className="bg-popover">
                      {comparative.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <ComparativeChart
                  a={comparative.find((s) => s.id === compareA) ?? comparative[0]}
                  b={comparative.find((s) => s.id === compareB) ?? comparative[1]}
                  height={240}
                />
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                  <LegendDot label={(comparative.find((s) => s.id === compareA) ?? comparative[0]).label} color={(comparative.find((s) => s.id === compareA) ?? comparative[0]).colorVar} />
                  <LegendDot label={(comparative.find((s) => s.id === compareB) ?? comparative[1]).label} color={(comparative.find((s) => s.id === compareB) ?? comparative[1]).colorVar} />
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </section>
  )
}

function LegendDot({ color, label, variant = "solid" }: { color: string; label: string; variant?: "solid" | "dashed" }) {
  return (
    <span className="inline-flex items-center gap-2 text-xs">
      <span
        aria-hidden
        className={cn("h-2.5 w-2.5 rounded-full", variant === "dashed" && "rounded-none h-[2px] w-4")}
        style={{
          background: variant === "solid" ? color : "transparent",
          borderBottom: variant === "dashed" ? `2px dashed ${color}` : undefined,
        }}
      />
      <span className="text-muted-foreground">{label}</span>
    </span>
  )
}

function ChartLineWithCI({
  points,
  height = 220,
  ariaLabel,
}: {
  points: MetricPoint[]
  height?: number
  ariaLabel?: string
}) {
  const width = 720
  const padding = 28
  const xs = points.map((_, i) => i)
  const ys = points.map((p) => p.value)
  const minY = Math.min(...ys, ...(points.map((p) => p.lower ?? p.value)))
  const maxY = Math.max(...ys, ...(points.map((p) => p.upper ?? p.value)))
  const x = (i: number) => padding + (i / Math.max(1, points.length - 1)) * (width - padding * 2)
  const y = (v: number) => padding + (1 - (v - minY) / Math.max(1, maxY - minY)) * (height - padding * 2)

  const path = xs.map((i) => `${i === 0 ? "M" : "L"} ${x(i)} ${y(points[i].value)}`).join(" ")
  const ciPath = (() => {
    const upper = xs.map((i) => `${x(i)} ${y(points[i].upper ?? points[i].value)}`).join(" L ")
    const lower = xs
      .slice()
      .reverse()
      .map((i) => `${x(i)} ${y(points[i].lower ?? points[i].value)}`)
      .join(" L ")
    return `M ${upper} L ${lower} Z`
  })()

  return (
    <div className="w-full overflow-x-auto">
      <svg
        role="img"
        aria-label={ariaLabel ?? "Trend chart"}
        width={width}
        height={height}
        className="block max-w-full rounded-md bg-secondary/50"
      >
        <defs>
          <linearGradient id="gradLine" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--chart-1)" stopOpacity="0.8" />
            <stop offset="100%" stopColor="var(--chart-1)" stopOpacity="0.1" />
          </linearGradient>
        </defs>
        {/* grid */}
        <GridLines width={width} height={height} padding={padding} />
        {/* CI area */}
        <path d={ciPath} fill="var(--muted-foreground)" opacity={0.12} />
        {/* line */}
        <path d={path} fill="none" stroke="var(--chart-1)" strokeWidth={2} />
        {/* area under line */}
        <path d={`${path} L ${x(points.length - 1)} ${y(minY)} L ${x(0)} ${y(minY)} Z`} fill="url(#gradLine)" opacity={0.18} />
        {/* points */}
        {xs.map((i) => (
          <circle key={i} cx={x(i)} cy={y(points[i].value)} r={2.2} fill="var(--chart-1)" />
        ))}
      </svg>
    </div>
  )
}

function GridLines({ width, height, padding }: { width: number; height: number; padding: number }) {
  const lines = 4
  return (
    <g>
      {Array.from({ length: lines + 1 }).map((_, i) => {
        const yy = padding + (i / lines) * (height - padding * 2)
        return <line key={i} x1={padding} x2={width - padding} y1={yy} y2={yy} stroke="var(--border)" strokeWidth={1} />
      })}
    </g>
  )
}

function HeatmapGrid({ cells }: { cells: HeatCell[] }) {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
  const cell = 14
  const gap = 2
  const cols = 24
  const rows = 7
  const width = cell * cols + gap * (cols - 1) + 80
  const height = cell * rows + gap * (rows - 1) + 24

  return (
    <div className="w-full overflow-x-auto">
      <svg role="img" aria-label="Activity heatmap" width={width} height={height} className="block max-w-full">
        {/* day labels */}
        {days.map((d, r) => (
          <text key={d} x={0} y={18 + r * (cell + gap)} fontSize="10" fill="var(--muted-foreground)">
            {d}
          </text>
        ))}
        {/* hour markers */}
        {Array.from({ length: 24 }).map((_, h) => (
          <text
            key={h}
            x={60 + h * (cell + gap) + 4}
            y={12}
            fontSize="9"
            fill="var(--muted-foreground)"
            textAnchor="middle"
          >
            {h}
          </text>
        ))}
        {/* cells */}
        {cells.map((c, i) => {
          const x = 60 + c.hour * (cell + gap)
          const y = 18 + c.day * (cell + gap)
          const opacity = 0.15 + c.intensity * 0.85
          return (
            <rect
              key={i}
              x={x}
              y={y}
              width={cell}
              height={cell}
              fill="var(--chart-2)"
              opacity={opacity}
              rx="2"
              ry="2"
            />
          )
        })}
      </svg>
    </div>
  )
}

function StackedAreaSmall({ data, color }: { data: { ts: string; value: number }[]; color: string }) {
  const width = 300
  const height = 80
  const padding = 8
  const xs = data.map((_, i) => i)
  const minY = 0
  const maxY = Math.max(0.01, Math.max(...data.map((d) => d.value)))
  const x = (i: number) => padding + (i / Math.max(1, data.length - 1)) * (width - padding * 2)
  const y = (v: number) => padding + (1 - (v - minY) / Math.max(0.001, maxY - minY)) * (height - padding * 2)
  const path = xs.map((i) => `${i === 0 ? "M" : "L"} ${x(i)} ${y(data[i].value)}`).join(" ")
  return (
    <svg width={width} height={height} className="block max-w-full rounded-sm bg-secondary/60">
      <path d={`${path} L ${x(data.length - 1)} ${y(minY)} L ${x(0)} ${y(minY)} Z`} fill={color} opacity={0.18} />
      <path d={path} fill="none" stroke={color} strokeWidth={1.5} />
    </svg>
  )
}

function SentimentStackedArea({ data, height = 220 }: { data: SentimentPoint[]; height?: number }) {
  const width = 720
  const padding = 28
  const xs = data.map((_, i) => i)
  const x = (i: number) => padding + (i / Math.max(1, data.length - 1)) * (width - padding * 2)
  const y = (v: number) => padding + (1 - v) * (height - padding * 2)

  const buildArea = (vals: number[], baseline: number[]) => {
    const upper = xs.map((i) => `${x(i)} ${y(vals[i] + baseline[i])}`).join(" L ")
    const lower = xs
      .slice()
      .reverse()
      .map((i) => `${x(i)} ${y(baseline[i])}`)
      .join(" L ")
    return `M ${upper} L ${lower} Z`
  }

  const positives = data.map((d) => d.positive)
  const neutrals = data.map((d) => d.neutral)
  const negatives = data.map((d) => d.negative)

  const basePos = Array(xs.length).fill(0)
  const baseNeu = positives
  const baseNeg = positives.map((p, i) => p + neutrals[i])

  const areaPos = buildArea(positives, basePos)
  const areaNeu = buildArea(neutrals, baseNeu.map(() => 0))
  const areaNeg = buildArea(negatives, baseNeg.map(() => 0))

  const line = (vals: number[], baseline: number[]) =>
    xs.map((i) => `${i === 0 ? "M" : "L"} ${x(i)} ${y(vals[i] + baseline[i])}`).join(" ")

  return (
    <div className="w-full overflow-x-auto">
      <svg role="img" aria-label="Sentiment stacked area" width={width} height={height} className="block max-w-full rounded-md bg-secondary/50">
        <GridLines width={width} height={height} padding={padding} />
        <path d={areaPos} fill="var(--chart-5)" opacity={0.22} />
        <path d={areaNeu} fill="var(--chart-4)" opacity={0.22} />
        <path d={areaNeg} fill="var(--destructive)" opacity={0.18} />
        <path d={line(positives, basePos)} fill="none" stroke="var(--chart-5)" strokeWidth={1.5} />
        <path d={line(neutrals, basePos)} fill="none" stroke="var(--chart-4)" strokeWidth={1.5} />
        <path d={line(negatives, basePos)} fill="none" stroke="var(--destructive)" strokeWidth={1.5} />
      </svg>
    </div>
  )
}

function AccuracyChart({ points, height = 220 }: { points: AccuracyPoint[]; height?: number }) {
  const width = 720
  const padding = 28
  const xs = points.map((_, i) => i)
  const minY = Math.min(...points.map((p) => p.lower))
  const maxY = Math.max(...points.map((p) => p.upper))
  const x = (i: number) => padding + (i / Math.max(1, points.length - 1)) * (width - padding * 2)
  const y = (v: number) => padding + (1 - (v - minY) / Math.max(0.001, maxY - minY)) * (height - padding * 2)
  const path = xs.map((i) => `${i === 0 ? "M" : "L"} ${x(i)} ${y(points[i].accuracy)}`).join(" ")
  const ci = (() => {
    const upper = xs.map((i) => `${x(i)} ${y(points[i].upper)}`).join(" L ")
    const lower = xs
      .slice()
      .reverse()
      .map((i) => `${x(i)} ${y(points[i].lower)}`)
      .join(" L ")
    return `M ${upper} L ${lower} Z`
  })()

  return (
    <div className="w-full overflow-x-auto">
      <svg role="img" aria-label="Accuracy with confidence interval" width={width} height={height} className="block max-w-full rounded-md bg-secondary/50">
        <GridLines width={width} height={height} padding={padding} />
        <path d={ci} fill="var(--chart-4)" opacity={0.12} />
        <path d={path} fill="none" stroke="var(--chart-4)" strokeWidth={2} />
        {xs.map((i) => (
          <circle key={i} cx={x(i)} cy={y(points[i].accuracy)} r={2} fill="var(--chart-4)" />
        ))}
        {/* axis labels */}
        <text x={padding} y={12} fontSize="10" fill="var(--muted-foreground)">
          100%
        </text>
        <text x={padding} y={height - 6} fontSize="10" fill="var(--muted-foreground)">
          0%
        </text>
      </svg>
    </div>
  )
}

function WeatherCorrelationChart({ points, height = 240 }: { points: CorrelationPoint[]; height?: number }) {
  const width = 720
  const padding = 28
  const xs = points.map((_, i) => i)
  const maxInc = Math.max(...points.map((p) => p.incidents))
  const maxPrec = Math.max(1, ...points.map((p) => p.precipMm))
  const maxWind = Math.max(1, ...points.map((p) => p.windKph))

  const x = (i: number) => padding + (i / Math.max(1, points.length - 1)) * (width - padding * 2)
  const yInc = (v: number) => padding + (1 - v / Math.max(1, maxInc)) * (height - padding * 2)
  const yPrec = (v: number) => padding + (1 - v / Math.max(1, maxPrec)) * (height - padding * 2)
  const yWind = (v: number) => padding + (1 - v / Math.max(1, maxWind)) * (height - padding * 2)

  const line = (vals: number[], yFn: (v: number) => number) =>
    xs.map((i) => `${i === 0 ? "M" : "L"} ${x(i)} ${yFn(vals[i])}`).join(" ")

  const incidents = points.map((p) => p.incidents)
  const precip = points.map((p) => p.precipMm)
  const wind = points.map((p) => p.windKph)

  return (
    <div className="w-full overflow-x-auto">
      <svg role="img" aria-label="Incidents vs weather correlation" width={width} height={height} className="block max-w-full rounded-md bg-secondary/50">
        <GridLines width={width} height={height} padding={padding} />
        {/* areas */}
        <path
          d={`${line(precip, yPrec)} L ${x(points.length - 1)} ${yPrec(0)} L ${x(0)} ${yPrec(0)} Z`}
          fill="var(--chart-3)"
          opacity={0.14}
        />
        <path
          d={`${line(wind, yWind)} L ${x(points.length - 1)} ${yWind(0)} L ${x(0)} ${yWind(0)} Z`}
          fill="var(--chart-2)"
          opacity={0.12}
        />
        {/* lines */}
        <path d={line(incidents, yInc)} fill="none" stroke="var(--chart-1)" strokeWidth={2} />
        <path d={line(precip, yPrec)} fill="none" stroke="var(--chart-3)" strokeWidth={1.5} />
        <path d={line(wind, yWind)} fill="none" stroke="var(--chart-2)" strokeWidth={1.5} />
        {/* points */}
        {xs.map((i) => (
          <circle key={`i-${i}`} cx={x(i)} cy={yInc(incidents[i])} r={2} fill="var(--chart-1)" />
        ))}
        {xs.map((i) => (
          <circle key={`p-${i}`} cx={x(i)} cy={yPrec(precip[i])} r={1.8} fill="var(--chart-3)" />
        ))}
        {xs.map((i) => (
          <circle key={`w-${i}`} cx={x(i)} cy={yWind(wind[i])} r={1.8} fill="var(--chart-2)" />
        ))}
      </svg>
    </div>
  )
}

function ComparativeChart({
  a,
  b,
  height = 240,
}: {
  a: ComparativeSeries
  b: ComparativeSeries
  height?: number
}) {
  const width = 720
  const padding = 28
  const xs = a.points.map((_, i) => i)
  const allVals = [...a.points.map((p) => p.value), ...b.points.map((p) => p.value)]
  const maxY = Math.max(1, ...allVals)
  const x = (i: number) => padding + (i / Math.max(1, a.points.length - 1)) * (width - padding * 2)
  const y = (v: number) => padding + (1 - v / maxY) * (height - padding * 2)

  const lineA = xs.map((i) => `${i === 0 ? "M" : "L"} ${x(i)} ${y(a.points[i].value)}`).join(" ")
  const lineB = xs.map((i) => `${i === 0 ? "M" : "L"} ${x(i)} ${y(b.points[i].value)}`).join(" ")

  return (
    <div className="w-full overflow-x-auto">
      <svg role="img" aria-label="Comparative line chart" width={width} height={height} className="block max-w-full rounded-md bg-secondary/50">
        <GridLines width={width} height={height} padding={padding} />
        <path d={`${lineA} L ${x(a.points.length - 1)} ${y(0)} L ${x(0)} ${y(0)} Z`} fill={a.colorVar} opacity={0.12} />
        <path d={`${lineB} L ${x(b.points.length - 1)} ${y(0)} L ${x(0)} ${y(0)} Z`} fill={b.colorVar} opacity={0.10} />
        <path d={lineA} fill="none" stroke={a.colorVar} strokeWidth={2} />
        <path d={lineB} fill="none" stroke={b.colorVar} strokeWidth={2} strokeDasharray="4 3" />
        {xs.map((i) => (
          <circle key={`a-${i}`} cx={x(i)} cy={y(a.points[i].value)} r={2} fill={a.colorVar} />
        ))}
        {xs.map((i) => (
          <rect key={`b-${i}`} x={x(i) - 1.6} y={y(b.points[i].value) - 1.6} width={3.2} height={3.2} fill={b.colorVar} />
        ))}
      </svg>
    </div>
  )
}