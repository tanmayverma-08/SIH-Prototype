"use client"

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Separator } from "@/components/ui/separator"
import { Map, ZoomIn, Locate, Earth, CloudLightning, Tornado, ChartNoAxesCombined, MapPin, SquareDot } from "lucide-react"

type DisasterType = "tsunami" | "flooding" | "storm"

export type Hotspot = {
  id: string
  // Normalized coordinates in [0,1] relative to the map content
  x: number
  y: number
  type: DisasterType
  reports: number
  sentiment: "negative" | "neutral" | "positive"
  impact: "low" | "medium" | "high"
  title: string
  summary?: string
  lastUpdated?: string
}

type LayersState = {
  weather: boolean
  population: boolean
  infrastructure: boolean
}

export interface InteractiveMapProps {
  className?: string
  hotspots?: Hotspot[]
  initialZoom?: number
  initialCenter?: { x: number; y: number } // normalized
  defaultLayers?: Partial<LayersState>
  defaultFilters?: Partial<Record<DisasterType, boolean>>
  onHotspotSelect?: (hotspot: Hotspot) => void
  onAreaSelect?: (area: { x: number; y: number; width: number; height: number }) => void
  onSearch?: (query: string) => void
  // Optional aria-label for accessibility
  "aria-label"?: string
}

const DEFAULT_LAYERS: LayersState = {
  weather: true,
  population: false,
  infrastructure: false,
}

const DEFAULT_FILTERS: Record<DisasterType, boolean> = {
  tsunami: true,
  flooding: true,
  storm: true,
}

export default function InteractiveMap({
  className,
  hotspots = [],
  initialZoom = 1,
  initialCenter = { x: 0.5, y: 0.5 },
  defaultLayers,
  defaultFilters,
  onHotspotSelect,
  onAreaSelect,
  onSearch,
  "aria-label": ariaLabel = "Interactive disaster activity map",
}: InteractiveMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const contentRef = useRef<HTMLDivElement | null>(null)

  const [query, setQuery] = useState("")
  const [zoom, setZoom] = useState(Math.max(0.75, Math.min(3, initialZoom)))
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 }) // in px
  const [isPanning, setIsPanning] = useState(false)
  const lastPanRef = useRef<{ x: number; y: number } | null>(null)

  const [layers, setLayers] = useState<LayersState>({ ...DEFAULT_LAYERS, ...defaultLayers })
  const [filters, setFilters] = useState<Record<DisasterType, boolean>>({
    ...DEFAULT_FILTERS,
    ...defaultFilters,
  })

  const [selectedHotspot, setSelectedHotspot] = useState<Hotspot | null>(null)

  // Area selection (Shift + drag rectangle)
  const [isSelecting, setIsSelecting] = useState(false)
  const [selectionStart, setSelectionStart] = useState<{ x: number; y: number } | null>(null)
  const [selectionRect, setSelectionRect] = useState<{ x: number; y: number; width: number; height: number } | null>(
    null,
  )

  // Setup initial center -> convert normalized to pixels in current container
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const contentWidth = rect.width
    const contentHeight = rect.height
    // center pan so the normalized point moves to the center of view
    // content coordinates are scaled by zoom; so pan = centerPx - normalized * size * zoom
    const centerView = { x: contentWidth / 2, y: contentHeight / 2 }
    const target = { x: initialCenter.x * contentWidth * zoom, y: initialCenter.y * contentHeight * zoom }
    setPan({ x: centerView.x - target.x, y: centerView.y - target.y })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []) // run once on mount

  const filteredHotspots = useMemo(() => {
    return hotspots.filter((h) => filters[h.type])
  }, [hotspots, filters])

  const clampPan = useCallback((next: { x: number; y: number }) => {
    const el = containerRef.current
    if (!el) return next
    const rect = el.getBoundingClientRect()
    const viewW = rect.width
    const viewH = rect.height
    // content size at scale zoom (we keep base content as 100% of container for simplicity)
    const contentW = viewW * zoom
    const contentH = viewH * zoom
    // Allow some overflow for bounce; but clamp to avoid large blank areas
    const overflowX = Math.max(0, (contentW - viewW) / 2 + 48)
    const overflowY = Math.max(0, (contentH - viewH) / 2 + 48)
    return {
      x: Math.min(overflowX, Math.max(-overflowX, next.x)),
      y: Math.min(overflowY, Math.max(-overflowY, next.y)),
    }
  }, [zoom])

  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      const delta = -e.deltaY
      const factor = delta > 0 ? 1.1 : 0.9
      const newZoom = Math.max(0.75, Math.min(3, zoom * factor))
      setZoom((prev) => {
        const z = Math.max(0.75, Math.min(3, prev * factor))
        return z
      })
      // optional: adjust pan to zoom towards pointer
    },
    [zoom],
  )

  const startPan = (e: React.MouseEvent) => {
    if (e.shiftKey) return // shift is reserved for selection
    setIsPanning(true)
    lastPanRef.current = { x: e.clientX, y: e.clientY }
  }
  const movePan = (e: React.MouseEvent) => {
    if (!isPanning || !lastPanRef.current) return
    const dx = e.clientX - lastPanRef.current.x
    const dy = e.clientY - lastPanRef.current.y
    lastPanRef.current = { x: e.clientX, y: e.clientY }
    setPan((p) => clampPan({ x: p.x + dx, y: p.y + dy }))
  }
  const endPan = () => {
    setIsPanning(false)
    lastPanRef.current = null
  }

  const beginSelection = (e: React.MouseEvent) => {
    if (!e.shiftKey) return
    const el = containerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const start = { x: e.clientX - rect.left, y: e.clientY - rect.top }
    setIsSelecting(true)
    setSelectionStart(start)
    setSelectionRect({ x: start.x, y: start.y, width: 0, height: 0 })
  }
  const updateSelection = (e: React.MouseEvent) => {
    if (!isSelecting || !selectionStart) return
    const el = containerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const cx = e.clientX - rect.left
    const cy = e.clientY - rect.top
    const x = Math.min(selectionStart.x, cx)
    const y = Math.min(selectionStart.y, cy)
    const width = Math.abs(cx - selectionStart.x)
    const height = Math.abs(cy - selectionStart.y)
    setSelectionRect({ x, y, width, height })
  }
  const finishSelection = () => {
    if (selectionRect && onAreaSelect && containerRef.current) {
      const el = containerRef.current
      const rect = el.getBoundingClientRect()
      // Return normalized rect
      const normalized = {
        x: selectionRect.x / rect.width,
        y: selectionRect.y / rect.height,
        width: selectionRect.width / rect.width,
        height: selectionRect.height / rect.height,
      }
      onAreaSelect(normalized)
      toast.success("Area selected", { description: "Filters can be applied to this region." })
    }
    setIsSelecting(false)
    setSelectionStart(null)
    setSelectionRect(null)
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim()) {
      toast.info("Enter a location or coordinates to search")
      return
    }
    onSearch?.(query.trim())
    toast.message("Searching", { description: `Looking up "${query.trim()}"...` })
  }

  const toggleLayer = (key: keyof LayersState) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const toggleFilter = (type: DisasterType) => {
    setFilters((prev) => ({ ...prev, [type]: !prev[type] }))
  }

  const resetView = () => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }

  const centerOnSelection = () => {
    if (!selectionRect || !containerRef.current) return
    const el = containerRef.current
    const rect = el.getBoundingClientRect()
    const center = { x: selectionRect.x + selectionRect.width / 2, y: selectionRect.y + selectionRect.height / 2 }
    const viewCenter = { x: rect.width / 2, y: rect.height / 2 }
    setPan(clampPan({ x: viewCenter.x - center.x, y: viewCenter.y - center.y }))
    setZoom((z) => Math.min(3, Math.max(zoom, 1.4)))
  }

  // Determine style/color per disaster type
  const typeStyles: Record<DisasterType, { bg: string; ring: string; text: string; icon: React.ReactNode }> = {
    tsunami: {
      bg: "bg-chart-4/20", // lime-ish
      ring: "ring-chart-4/60",
      text: "text-chart-4",
      icon: <Tornado className="size-3.5" aria-hidden="true" />, // closest allowed icon for wave-like
    },
    flooding: {
      bg: "bg-chart-3/20",
      ring: "ring-chart-3/60",
      text: "text-chart-3",
      icon: <CloudLightning className="size-3.5" aria-hidden="true" />,
    },
    storm: {
      bg: "bg-chart-2/20",
      ring: "ring-chart-2/60",
      text: "text-chart-2",
      icon: <CloudLightning className="size-3.5" aria-hidden="true" />,
    },
  }

  // Hotspot size and pulse based on report volume and impact
  const markerSize = (reports: number) => {
    if (reports > 500) return 18
    if (reports > 200) return 14
    if (reports > 80) return 12
    return 10
  }
  const impactToRing = (impact: Hotspot["impact"]) => {
    if (impact === "high") return "ring-destructive/70"
    if (impact === "medium") return "ring-primary/60"
    return "ring-muted/40"
  }
  const sentimentColor = (s: Hotspot["sentiment"]) => {
    if (s === "negative") return "text-destructive"
    if (s === "positive") return "text-chart-5"
    return "text-muted-foreground"
  }

  // Render overlays as lightweight SVG layers inside content
  const renderOverlays = () => {
    return (
      <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
        {/* Weather overlay (isobands around storm-type hotspots) */}
        {layers.weather &&
          filteredHotspots
            .filter((h) => h.type === "storm")
            .map((h) => {
              const cx = `${h.x * 100}%`
              const cy = `${h.y * 100}%`
              return (
                <g key={`weather-${h.id}`} className="opacity-60">
                  <circle cx={cx} cy={cy} r={80} fill="none" className="stroke-chart-2/25" strokeWidth={1} />
                  <circle cx={cx} cy={cy} r={140} fill="none" className="stroke-chart-2/20" strokeWidth={1} />
                  <circle cx={cx} cy={cy} r={200} fill="none" className="stroke-chart-2/10" strokeWidth={1} />
                </g>
              )
            })}

        {/* Population density (subtle grid heat) */}
        {layers.population && (
          <pattern id="popGrid" width="36" height="36" patternUnits="userSpaceOnUse">
            <rect width="36" height="36" className="fill-transparent" />
            <circle cx="18" cy="18" r="2" className="fill-primary/20" />
          </pattern>
        )}
        {layers.population && <rect x="0" y="0" width="100%" height="100%" fill="url(#popGrid)" opacity="0.55" />}

        {/* Infrastructure vulnerability (angled stripes) */}
        {layers.infrastructure && (
          <pattern id="infraStripes" width="12" height="12" patternTransform="rotate(35)" patternUnits="userSpaceOnUse">
            <rect width="6" height="12" className="fill-destructive/10" />
          </pattern>
        )}
        {layers.infrastructure && (
          <rect x="0" y="0" width="100%" height="100%" fill="url(#infraStripes)" opacity="0.35" />
        )}
      </svg>
    )
  }

  // Decorative base grid for map feel
  const renderBase = () => {
    return (
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_10%_10%,rgba(255,138,90,0.06),transparent_30%),radial-gradient(circle_at_90%_20%,rgba(198,224,98,0.06),transparent_32%),radial-gradient(circle_at_70%_80%,rgba(99,102,241,0.08),transparent_32%)]" />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(to_right,transparent_0,transparent_95%,rgba(38,41,43,0.7)_100%),linear-gradient(to_bottom,transparent_0,transparent_95%,rgba(38,41,43,0.7)_100%)] bg-[size:36px_36px]"
        />
      </div>
    )
  }

  // Convert normalized x,y into pixel position inside content box
  const hotspotPositionStyle = (x: number, y: number) => {
    return {
      left: `${x * 100}%`,
      top: `${y * 100}%`,
    } as React.CSSProperties
  }

  return (
    <div
      ref={containerRef}
      className={`w-full max-w-full rounded-lg border bg-card text-foreground ${className ?? ""}`}
      aria-label={ariaLabel}
    >
      {/* Header: search and layer toggles */}
      <div className="flex w-full flex-wrap items-center gap-2 border-b border-border/70 p-3 sm:p-4">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Map className="size-5 text-muted-foreground" aria-hidden="true" />
          <div className="min-w-0">
            <div className="text-sm font-semibold leading-none text-foreground">Live Map</div>
            <div className="text-xs text-muted-foreground">Crowd reports, hotspots, and affected areas</div>
          </div>
        </div>

        <form className="flex w-full min-w-0 items-center gap-2 sm:w-auto" onSubmit={handleSearch} role="search" aria-label="Location search">
          <div className="relative w-full min-w-0 sm:w-72">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search city, region, or lat,long"
              className="w-full bg-secondary text-foreground placeholder:text-muted-foreground focus-visible:ring-primary"
              aria-label="Search location"
            />
            <Locate className="pointer-events-none absolute right-2.5 top-2.5 size-4 text-muted-foreground" aria-hidden="true" />
          </div>
          <Button type="submit" className="bg-primary text-primary-foreground hover:opacity-90">
            Go
          </Button>
        </form>

        <Separator orientation="vertical" className="hidden h-8 sm:block" />
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Switch
              id="layer-weather"
              checked={layers.weather}
              onCheckedChange={() => toggleLayer("weather")}
              aria-label="Toggle weather overlay"
            />
            <Label htmlFor="layer-weather" className="text-xs text-on-surface">
              Weather
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <Switch
              id="layer-pop"
              checked={layers.population}
              onCheckedChange={() => toggleLayer("population")}
              aria-label="Toggle population density layer"
            />
            <Label htmlFor="layer-pop" className="text-xs text-on-surface">
              Population
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <Switch
              id="layer-infra"
              checked={layers.infrastructure}
              onCheckedChange={() => toggleLayer("infrastructure")}
              aria-label="Toggle infrastructure vulnerability layer"
            />
            <Label htmlFor="layer-infra" className="text-xs text-on-surface">
              Infrastructure
            </Label>
          </div>
        </div>
      </div>

      {/* Filter chips */}
      <div className="flex items-center gap-2 border-b border-border/70 px-3 pb-3 pt-2 sm:px-4">
        <span className="text-xs text-muted-foreground">Layers:</span>
        <Badge variant="outline" className={`gap-1 border-border/70 ${layers.weather ? "bg-surface-2/40" : ""}`}>
          <CloudLightning className="size-3.5" aria-hidden="true" />
          Weather
        </Badge>
        <Badge variant="outline" className={`gap-1 border-border/70 ${layers.population ? "bg-surface-2/40" : ""}`}>
          <ChartNoAxesCombined className="size-3.5" aria-hidden="true" />
          Population
        </Badge>
        <Badge variant="outline" className={`gap-1 border-border/70 ${layers.infrastructure ? "bg-surface-2/40" : ""}`}>
          <SquareDot className="size-3.5" aria-hidden="true" />
          Infrastructure
        </Badge>

        <Separator orientation="vertical" className="mx-2 h-5" />
        <span className="text-xs text-muted-foreground">Disasters:</span>
        <button
          type="button"
          onClick={() => toggleFilter("tsunami")}
          className={`rounded-md px-2 py-1 text-xs transition-colors ${filters.tsunami ? "bg-chart-4/20 text-chart-4" : "bg-secondary text-muted-foreground hover:text-foreground"}`}
          aria-pressed={filters.tsunami}
          aria-label="Toggle tsunami"
        >
          Tsunami
        </button>
        <button
          type="button"
          onClick={() => toggleFilter("flooding")}
          className={`rounded-md px-2 py-1 text-xs transition-colors ${filters.flooding ? "bg-chart-3/20 text-chart-3" : "bg-secondary text-muted-foreground hover:text-foreground"}`}
          aria-pressed={filters.flooding}
          aria-label="Toggle flooding"
        >
          Flooding
        </button>
        <button
          type="button"
          onClick={() => toggleFilter("storm")}
          className={`rounded-md px-2 py-1 text-xs transition-colors ${filters.storm ? "bg-chart-2/20 text-chart-2" : "bg-secondary text-muted-foreground hover:text-foreground"}`}
          aria-pressed={filters.storm}
          aria-label="Toggle storms"
        >
          Storms
        </button>

        <div className="ml-auto flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={() => setZoom((z) => Math.min(3, z * 1.2))}
                aria-label="Zoom in"
                className="text-on-surface hover:bg-secondary"
              >
                <ZoomIn className="size-4" aria-hidden="true" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" asChild>
              <div className="text-xs">Zoom in (Ctrl/⌘ + Scroll)</div>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={resetView}
                aria-label="Reset view"
                className="text-on-surface hover:bg-secondary"
              >
                <Earth className="size-4" aria-hidden="true" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" asChild>
              <div className="text-xs">Reset view</div>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={() => {
                  if (!containerRef.current) return
                  const el = containerRef.current
                  const rect = el.getBoundingClientRect()
                  const viewCenter = { x: rect.width / 2, y: rect.height / 2 }
                  setPan(clampPan({ x: viewCenter.x - rect.width / 2, y: viewCenter.y - rect.height / 2 }))
                  toast.message("Centered", { description: "Map recentered to default location." })
                }}
                aria-label="Recenter"
                className="text-on-surface hover:bg-secondary"
              >
                <Locate className="size-4" aria-hidden="true" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" asChild>
              <div className="text-xs">Recenter</div>
            </TooltipContent>
          </Tooltip>
        </div>
      </div>

      {/* Map viewport */}
      <div
        className="relative w-full min-h-72 sm:min-h-[420px] md:min-h-[520px] overflow-hidden"
        onWheel={handleWheel}
        onMouseDown={(e) => {
          if (e.shiftKey) {
            beginSelection(e)
          } else {
            startPan(e)
          }
        }}
        onMouseMove={(e) => {
          if (isSelecting) updateSelection(e)
          else movePan(e)
        }}
        onMouseUp={() => {
          if (isSelecting) finishSelection()
          endPan()
        }}
        onMouseLeave={() => {
          if (isSelecting) finishSelection()
          endPan()
        }}
        aria-describedby="map-instructions"
        role="application"
      >
        {/* Instructions (visually hidden but accessible) */}
        <p id="map-instructions" className="sr-only">
          Hold Shift and drag to select an area. Drag to pan. Use the toolbar to zoom and reset view. Press Tab to
          navigate to hotspots, Enter to open details.
        </p>

        {/* Content: scaled + panned */}
        <div
          ref={contentRef}
          className="relative h-full w-full will-change-transform"
          style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transformOrigin: "center center" }}
        >
          {renderBase()}
          {renderOverlays()}

          {/* Hotspots */}
          {filteredHotspots.map((h) => {
            const size = markerSize(h.reports)
            const pulse =
              h.impact === "high"
                ? "after:absolute after:inset-0 after:rounded-full after:ring-2 after:ring-primary/50 after:animate-[ping_1.8s_ease-out_infinite]"
                : h.impact === "medium"
                ? "after:absolute after:inset-0 after:rounded-full after:ring after:ring-chart-4/40 after:animate-[ping_2.4s_ease-out_infinite]"
                : ""
            return (
              <Popover key={h.id} open={selectedHotspot?.id === h.id} onOpenChange={(open) => !open && setSelectedHotspot(null)}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedHotspot(h)
                      onHotspotSelect?.(h)
                    }}
                    className={`group absolute -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 transition-transform focus:outline-none focus:ring focus:ring-primary/60 ${typeStyles[h.type].bg} ${typeStyles[h.type].ring} ${impactToRing(h.impact)} ${pulse}`}
                    style={{ ...hotspotPositionStyle(h.x, h.y), width: size, height: size }}
                    aria-label={`${h.title}. ${h.reports} reports. Impact ${h.impact}. ${h.sentiment} sentiment.`}
                  >
                    <span className="sr-only">Hotspot</span>
                    <MapPin className={`absolute left-1/2 top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 ${typeStyles[h.type].text}`} aria-hidden="true" />
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  side="top"
                  align="center"
                  className="w-80 bg-popover text-popover-foreground"
                  onOpenAutoFocus={(e) => e.preventDefault()}
                >
                  <div className="flex items-start gap-3">
                    <div className={`flex size-9 items-center justify-center rounded-md ${typeStyles[h.type].bg} ${typeStyles[h.type].ring} ring-1`}>
                      {typeStyles[h.type].icon}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="min-w-0 truncate text-sm font-semibold">{h.title}</h3>
                        <Badge
                          className={`ml-auto text-[10px] ${h.impact === "high" ? "bg-destructive text-destructive-foreground" : h.impact === "medium" ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}
                        >
                          Impact: {h.impact}
                        </Badge>
                      </div>
                      {h.summary && <p className="mt-1 line-clamp-3 text-xs text-muted-foreground">{h.summary}</p>}
                      <div className="mt-2 grid grid-cols-3 gap-2">
                        <div className="rounded-md border border-border/70 bg-secondary p-2">
                          <div className="text-[10px] text-muted-foreground">Reports</div>
                          <div className="text-sm font-semibold text-foreground">{h.reports.toLocaleString()}</div>
                        </div>
                        <div className="rounded-md border border-border/70 bg-secondary p-2">
                          <div className="text-[10px] text-muted-foreground">Sentiment</div>
                          <div className={`text-sm font-semibold ${sentimentColor(h.sentiment)}`}>{h.sentiment}</div>
                        </div>
                        <div className="rounded-md border border-border/70 bg-secondary p-2">
                          <div className="text-[10px] text-muted-foreground">Type</div>
                          <div className={`text-sm font-semibold ${typeStyles[h.type].text}`}>{h.type}</div>
                        </div>
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="text-[10px] text-muted-foreground">Last updated {h.lastUpdated ?? "just now"}</div>
                        <div className="flex items-center gap-1">
                          <Badge variant="outline" className="border-border/70 text-[10px]">
                            Social
                          </Badge>
                          <Badge variant="outline" className="border-border/70 text-[10px]">
                            Crowd
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            )
          })}
        </div>

        {/* Selection rectangle (on viewport coordinates) */}
        {selectionRect && (
          <div
            className="pointer-events-none absolute rounded-md border border-primary/60 bg-primary/10"
            style={{
              left: selectionRect.x,
              top: selectionRect.y,
              width: selectionRect.width,
              height: selectionRect.height,
            }}
          />
        )}

        {/* Bottom-left legend */}
        <div className="pointer-events-none absolute bottom-3 left-3 flex max-w-[90%] flex-wrap items-center gap-2 rounded-md border border-border/70 bg-popover/80 p-2 backdrop-blur">
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <span className="size-2 rounded-full bg-chart-2/60 ring-1 ring-chart-2/60" />
            Storm
          </div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <span className="size-2 rounded-full bg-chart-3/60 ring-1 ring-chart-3/60" />
            Flooding
          </div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <span className="size-2 rounded-full bg-chart-4/60 ring-1 ring-chart-4/60" />
            Tsunami
          </div>
          <div className="hidden items-center gap-1 text-xs text-muted-foreground sm:flex">
            <span className="size-2 rounded-full bg-destructive/60 ring-1 ring-destructive/60" />
            High impact
          </div>
        </div>

        {/* Bottom-right helper */}
        <div className="absolute bottom-3 right-3 rounded-md border border-border/70 bg-popover/80 px-2 py-1 text-[10px] text-muted-foreground backdrop-blur">
          Hold Shift and drag to select an area
        </div>
      </div>
    </div>
  )
}