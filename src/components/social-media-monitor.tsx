"use client"

import * as React from "react"
import { toast } from "sonner"
import {
  Youtube,
  Instagram,
  Twitter,
  MessageSquareHeart,
  Captions,
  MapPinPlus,
  Radar,
  ClipboardType,
  SignalMedium,
  Tags,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select"

type Platform = "youtube" | "reddit" | "x" | "instagram"
type Urgency = "low" | "medium" | "high" | "critical"

export interface SocialPost {
  id: string
  platform: Platform
  author: string
  handle?: string
  timestamp: string | number | Date
  text: string
  language: string
  translatedText?: string
  mediaUrl?: string
  location?: {
    name: string
    lat?: number
    lng?: number
  }
  disasterType: string
  urgency: Urgency
  sentiment: number // -1 to 1
  confidence: number // 0 to 1 (model overall confidence)
  verified: boolean
  impactSignals: string[] // e.g., ["injuries reported", "infrastructure damage"]
}

interface DefaultFilters {
  platform?: Platform | "all"
  disaster?: string | "any"
  urgency?: Urgency | "any"
  locationQuery?: string
}

export interface SocialMediaMonitorProps {
  className?: string
  style?: React.CSSProperties
  posts: SocialPost[]
  isLoading?: boolean
  lastSync?: Date
  autoRefreshInterval?: number // ms, e.g., 30000
  onRefresh?: () => Promise<void> | void
  onFlag?: (id: string) => void
  onEscalate?: (id: string) => void
  onToggleVerify?: (id: string, verified: boolean) => void
  defaultFilters?: DefaultFilters
}

function platformIcon(p: Platform, className?: string) {
  const props = { className: cn("h-4 w-4", className), "aria-hidden": true }
  switch (p) {
    case "youtube":
      return <Youtube {...props} />
    case "instagram":
      return <Instagram {...props} />
    case "x":
      return <Twitter {...props} />
    case "reddit":
      return <Tags {...props} />
    default:
      return <MessageSquareHeart {...props} />
  }
}

function formatTime(t: SocialPost["timestamp"]) {
  const d = typeof t === "string" || typeof t === "number" ? new Date(t) : t
  if (Number.isNaN(d.getTime())) return ""
  return new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    month: "short",
    day: "2-digit",
  }).format(d)
}

function urgencyColor(u: Urgency) {
  switch (u) {
    case "low":
      return "bg-muted text-foreground"
    case "medium":
      return "bg-[--color-intransit] text-[--color-primary-foreground]"
    case "high":
      return "bg-[--color-chart-3] text-[--color-primary-foreground]"
    case "critical":
      return "bg-destructive text-destructive-foreground"
  }
}

function sentimentToColor(val: number) {
  // -1 (red) -> 0 (muted) -> 1 (green)
  if (val > 0.25) return "bg-[--color-chart-5]"
  if (val < -0.25) return "bg-destructive"
  return "bg-[--color-muted-foreground]"
}

function confidenceToColor(val: number) {
  if (val >= 0.8) return "bg-[--color-chart-5]"
  if (val >= 0.6) return "bg-[--color-chart-4]"
  if (val >= 0.4) return "bg-[--color-chart-3]"
  return "bg-[--color-chart-2]"
}

export default function SocialMediaMonitor({
  className,
  style,
  posts,
  isLoading,
  lastSync,
  autoRefreshInterval = 0,
  onRefresh,
  onFlag,
  onEscalate,
  onToggleVerify,
  defaultFilters,
}: SocialMediaMonitorProps) {
  const [platform, setPlatform] = React.useState<Platform | "all">(defaultFilters?.platform ?? "all")
  const [disaster, setDisaster] = React.useState<string | "any">(defaultFilters?.disaster ?? "any")
  const [urgency, setUrgency] = React.useState<Urgency | "any">(defaultFilters?.urgency ?? "any")
  const [locationQuery, setLocationQuery] = React.useState<string>(defaultFilters?.locationQuery ?? "")
  const [expandedText, setExpandedText] = React.useState<Record<string, boolean>>({})
  const [showOriginal, setShowOriginal] = React.useState<Record<string, boolean>>({})

  React.useEffect(() => {
    if (!autoRefreshInterval || autoRefreshInterval <= 0 || !onRefresh) return
    let active = true
    const id = setInterval(async () => {
      if (!active) return
      try {
        await onRefresh()
        toast.success("Feed refreshed")
      } catch {
        toast.error("Failed to auto-refresh")
      }
    }, autoRefreshInterval)
    return () => {
      active = false
      clearInterval(id)
    }
  }, [autoRefreshInterval, onRefresh])

  const onManualSync = async () => {
    if (!onRefresh) return
    try {
      await onRefresh()
      toast.success("Feed synced")
    } catch {
      toast.error("Sync failed")
    }
  }

  const disasterOptions = React.useMemo(() => {
    const set = new Set<string>()
    posts.forEach((p) => set.add(p.disasterType))
    return Array.from(set).sort()
  }, [posts])

  const filtered = React.useMemo(() => {
    return posts.filter((p) => {
      const platformOk = platform === "all" ? true : p.platform === platform
      const disasterOk = disaster === "any" ? true : p.disasterType === disaster
      const urgencyOk = urgency === "any" ? true : p.urgency === urgency
      const locationOk = locationQuery.trim()
        ? (p.location?.name || "").toLowerCase().includes(locationQuery.trim().toLowerCase())
        : true
      return platformOk && disasterOk && urgencyOk && locationOk
    })
  }, [posts, platform, disaster, urgency, locationQuery])

  const lastSyncLabel = lastSync
    ? `Last sync: ${new Intl.DateTimeFormat(undefined, {
        hour: "2-digit",
        minute: "2-digit",
        month: "short",
        day: "2-digit",
      }).format(lastSync)}`
    : "Never synced"

  return (
    <Card className={cn("w-full bg-card border-border", className)} style={style}>
      <CardHeader className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <CardTitle className="text-lg sm:text-xl flex items-center gap-2">
            <Radar className="h-5 w-5 text-[--color-brand]" aria-hidden />
            Social Media Monitor
          </CardTitle>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              className="bg-secondary text-secondary-foreground hover:bg-[--color-surface-2]"
              onClick={onManualSync}
              aria-label="Sync now"
            >
              <ClipboardType className="h-4 w-4 mr-2" aria-hidden />
              Sync
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            className="text-xs text-muted-foreground"
            aria-live="polite"
            role="status"
          >
            {lastSyncLabel}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Input
              value={locationQuery}
              onChange={(e) => setLocationQuery(e.target.value)}
              placeholder="Filter by location"
              aria-label="Filter by location"
              className="h-9 bg-secondary text-secondary-foreground border-input placeholder:text-muted-foreground"
            />
            <Select
              value={disaster}
              onValueChange={(v) => setDisaster(v as DefaultFilters["disaster"])}
            >
              <SelectTrigger
                className="h-9 w-[160px] bg-secondary text-secondary-foreground border-input"
                aria-label="Filter by disaster type"
              >
                <SelectValue placeholder="Disaster type" />
              </SelectTrigger>
              <SelectContent className="bg-popover text-popover-foreground border-input">
                <SelectItem value="any">All disasters</SelectItem>
                {disasterOptions.map((opt) => (
                  <SelectItem key={opt} value={opt}>
                    {opt.charAt(0).toUpperCase() + opt.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={urgency} onValueChange={(v) => setUrgency(v as Urgency | "any")}>
              <SelectTrigger
                className="h-9 w-[140px] bg-secondary text-secondary-foreground border-input"
                aria-label="Filter by urgency"
              >
                <SelectValue placeholder="Urgency" />
              </SelectTrigger>
              <SelectContent className="bg-popover text-popover-foreground border-input">
                <SelectItem value="any">All urgency</SelectItem>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="critical">Critical</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Tabs value={platform} onValueChange={(v) => setPlatform(v as Platform | "all")}>
          <TabsList className="bg-secondary text-secondary-foreground">
            <TabsTrigger value="all" className="data-[state=active]:bg-[--color-surface-2]">
              All
            </TabsTrigger>
            <TabsTrigger value="youtube" className="data-[state=active]:bg-[--color-surface-2]">
              <Youtube className="h-4 w-4 mr-1" aria-hidden />
              YouTube
            </TabsTrigger>
            <TabsTrigger value="reddit" className="data-[state=active]:bg-[--color-surface-2]">
              <Tags className="h-4 w-4 mr-1" aria-hidden />
              Reddit
            </TabsTrigger>
            <TabsTrigger value="x" className="data-[state=active]:bg-[--color-surface-2]">
              <Twitter className="h-4 w-4 mr-1" aria-hidden />
              X
            </TabsTrigger>
            <TabsTrigger value="instagram" className="data-[state=active]:bg-[--color-surface-2]">
              <Instagram className="h-4 w-4 mr-1" aria-hidden />
              Instagram
            </TabsTrigger>
          </TabsList>
          <TabsContent value={platform} className="mt-3" />
        </Tabs>
      </CardHeader>

      <CardContent className="space-y-3">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="rounded-lg border border-border bg-card p-3 sm:p-4"
              >
                <div className="flex gap-3">
                  <Skeleton className="h-16 w-24 rounded-md bg-muted" />
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-center gap-2">
                      <Skeleton className="h-5 w-28 bg-muted" />
                      <Skeleton className="h-5 w-16 bg-muted" />
                    </div>
                    <Skeleton className="h-4 w-full bg-muted" />
                    <Skeleton className="h-4 w-3/5 bg-muted" />
                    <div className="flex items-center gap-2 pt-1">
                      <Skeleton className="h-3 w-24 bg-muted" />
                      <Skeleton className="h-3 w-24 bg-muted" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-sm text-muted-foreground p-6 text-center border border-dashed border-border rounded-lg bg-secondary">
            No posts match the current filters.
          </div>
        ) : (
          <ul className="space-y-3">
            {filtered.map((p) => {
              const isExpanded = expandedText[p.id] ?? false
              const isShowingOriginal = showOriginal[p.id] ?? false
              const displayText =
                p.translatedText && !isShowingOriginal ? p.translatedText : p.text
              const hasLongText = displayText.length > 220
              const trimmedText = hasLongText && !isExpanded ? displayText.slice(0, 220) + "…" : displayText
              const sentimentPct = Math.round(((p.sentiment + 1) / 2) * 100)
              const confidencePct = Math.round(p.confidence * 100)

              return (
                <li
                  key={p.id}
                  className="rounded-lg border border-border bg-card transition-colors"
                >
                  <div className="p-3 sm:p-4">
                    <div className="flex items-start gap-3">
                      {/* Media thumbnail */}
                      <div className="relative w-24 h-16 shrink-0 overflow-hidden rounded-md bg-muted">
                        {p.mediaUrl ? (
                          <img
                            src={p.mediaUrl}
                            alt=""
                            className="h-full w-full object-cover max-w-full"
                            loading="lazy"
                          />
                        ) : (
                          <img
                            src="https://images.unsplash.com/photo-1520975693415-44e5510a8d5d?q=80&w=400&auto=format&fit=crop"
                            alt=""
                            className="h-full w-full object-cover max-w-full opacity-80"
                            loading="lazy"
                          />
                        )}
                      </div>

                      {/* Main content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            variant="secondary"
                            className={cn(
                              "inline-flex items-center gap-1 bg-secondary text-secondary-foreground",
                            )}
                          >
                            {platformIcon(p.platform)}
                            <span className="capitalize">{p.platform}</span>
                          </Badge>

                          <Badge className={cn("capitalize", urgencyColor(p.urgency))}>
                            <SignalMedium className="h-3.5 w-3.5 mr-1" aria-hidden />
                            {p.urgency}
                          </Badge>

                          <Badge
                            variant={p.verified ? "default" : "secondary"}
                            className={cn(
                              p.verified
                                ? "bg-[--color-chart-5] text-[--color-primary-foreground]"
                                : "bg-secondary text-secondary-foreground",
                            )}
                            aria-label={p.verified ? "Verified" : "Unverified"}
                          >
                            {p.verified ? "Verified" : "Unverified"}
                          </Badge>

                          <div className="text-xs text-muted-foreground ml-auto">
                            {formatTime(p.timestamp)}
                          </div>
                        </div>

                        <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                          <MessageSquareHeart className="h-4 w-4" aria-hidden />
                          <span className="text-foreground font-medium truncate">
                            {p.author}
                          </span>
                          {p.handle && (
                            <span className="truncate min-w-0">@{p.handle}</span>
                          )}
                          {p.location?.name && (
                            <span className="inline-flex items-center gap-1 ml-2">
                              <MapPinPlus className="h-3.5 w-3.5" aria-hidden />
                              <span className="truncate">{p.location.name}</span>
                            </span>
                          )}
                        </div>

                        <div className="mt-2 text-sm leading-relaxed break-words">
                          {trimmedText}
                          {hasLongText && (
                            <button
                              className="ml-1 text-[--color-brand] hover:underline"
                              onClick={() =>
                                setExpandedText((s) => ({ ...s, [p.id]: !isExpanded }))
                              }
                              aria-expanded={isExpanded}
                              aria-controls={`post-text-${p.id}`}
                            >
                              {isExpanded ? "Show less" : "Read more"}
                            </button>
                          )}
                          {p.translatedText && p.language && (
                            <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                              <Badge
                                variant="secondary"
                                className="bg-secondary text-secondary-foreground"
                              >
                                {p.language.toUpperCase()}
                              </Badge>
                              <button
                                className="inline-flex items-center gap-1 text-[--color-brand] hover:underline"
                                onClick={() =>
                                  setShowOriginal((s) => ({ ...s, [p.id]: !isShowingOriginal }))
                                }
                                aria-pressed={isShowingOriginal}
                              >
                                <Captions className="h-3.5 w-3.5" aria-hidden />
                                {isShowingOriginal ? "Show translation" : "Show original"}
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <Badge
                            variant="secondary"
                            className="bg-secondary text-secondary-foreground"
                          >
                            <Radar className="h-3.5 w-3.5 mr-1" aria-hidden />
                            {p.disasterType}
                          </Badge>

                          {p.impactSignals.slice(0, 4).map((sig, i) => (
                            <Badge
                              key={`${p.id}-sig-${i}`}
                              variant="secondary"
                              className="bg-[--color-surface-2] text-foreground"
                              title={sig}
                            >
                              {sig}
                            </Badge>
                          ))}
                        </div>

                        {/* Scores */}
                        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                              <span>Sentiment</span>
                              <span>{sentimentPct}%</span>
                            </div>
                            <div className="mt-1 h-2 w-full rounded-full bg-muted overflow-hidden">
                              <div
                                className={cn("h-full transition-all", sentimentToColor(p.sentiment))}
                                style={{ width: `${sentimentPct}%` }}
                                aria-label={`Sentiment ${sentimentPct} percent`}
                                role="progressbar"
                                aria-valuenow={sentimentPct}
                                aria-valuemin={0}
                                aria-valuemax={100}
                              />
                            </div>
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                              <span>Model confidence</span>
                              <span>{confidencePct}%</span>
                            </div>
                            <div className="mt-1 h-2 w-full rounded-full bg-muted overflow-hidden">
                              <div
                                className={cn("h-full transition-all", confidenceToColor(p.confidence))}
                                style={{ width: `${confidencePct}%` }}
                                aria-label={`Confidence ${confidencePct} percent`}
                                role="progressbar"
                                aria-valuenow={confidencePct}
                                aria-valuemin={0}
                                aria-valuemax={100}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            className="bg-secondary text-secondary-foreground hover:bg-[--color-surface-2]"
                            onClick={() => {
                              onFlag?.(p.id)
                              toast.message("Post flagged for review")
                            }}
                            aria-label="Flag post"
                          >
                            <Tags className="h-4 w-4 mr-2" aria-hidden />
                            Flag
                          </Button>
                          <Button
                            size="sm"
                            className="bg-[--color-brand] text-[--color-primary-foreground] hover:opacity-90"
                            onClick={() => {
                              onEscalate?.(p.id)
                              toast.success("Post escalated to incident triage")
                            }}
                            aria-label="Escalate post"
                          >
                            <SignalMedium className="h-4 w-4 mr-2" aria-hidden />
                            Escalate
                          </Button>
                          <Button
                            size="sm"
                            variant={p.verified ? "secondary" : "default"}
                            className={cn(
                              p.verified
                                ? "bg-secondary text-secondary-foreground hover:bg-[--color-surface-2]"
                                : "bg-[--color-chart-5] text-[--color-primary-foreground] hover:opacity-90",
                            )}
                            onClick={() => {
                              onToggleVerify?.(p.id, !p.verified)
                              toast.success(p.verified ? "Marked as unverified" : "Marked as verified")
                            }}
                            aria-label={p.verified ? "Mark unverified" : "Mark verified"}
                          >
                            {p.verified ? "Unverify" : "Verify"}
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}