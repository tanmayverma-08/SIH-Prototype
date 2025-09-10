"use client"

import React from "react"
import { Upload, FileUp, FileChartLine, ListFilter, FileText, FileCheck2, FileX2, UserRoundCheck, ScanFace, Clapperboard, Newspaper, SquareDashedKanban } from "lucide-react"
import { toast } from "sonner"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import { Switch } from "@/components/ui/switch"

type Severity = "low" | "moderate" | "high" | "critical"
type Status = "pending" | "verified" | "rejected"
type DisasterType = "earthquake" | "flood" | "wildfire" | "storm" | "landslide" | "volcanic" | "other"

type Report = {
  id: string
  title: string
  description: string
  type: DisasterType
  severity: Severity
  status: Status
  timestamp: number
  location: { lat: number; lng: number; label?: string }
  media?: { name: string; kind: "image" | "video" | "audio" | "file"; url?: string }[]
  submittedBy?: string
}

type OfflineQueueItem = {
  tempId: string
  reportDraft: Omit<Report, "id" | "status" | "timestamp"> & { timestamp?: number }
  progress: number
  state: "queued" | "syncing" | "failed" | "synced" | "conflict"
  conflictWith?: Report
}

interface ReportsManagementProps {
  className?: string
  initialReports?: Report[]
  allowAudio?: boolean
  allowVideo?: boolean
  allowImages?: boolean
}

const DEFAULT_REPORTS: Report[] = [
  {
    id: "rpt_001",
    title: "Rising river levels near downtown bridge",
    description: "Water is approaching the lower walkway. Sandbags in place.",
    type: "flood",
    severity: "moderate",
    status: "pending",
    timestamp: Date.now() - 1000 * 60 * 45,
    location: { lat: 37.7749, lng: -122.4194, label: "Downtown Bridge" },
    submittedBy: "0x12A3...9Bf2",
    media: [{ name: "river.jpg", kind: "image" }],
  },
  {
    id: "rpt_002",
    title: "Wildfire smoke spotted west ridge",
    description: "Light smoke visible; wind picking up.",
    type: "wildfire",
    severity: "high",
    status: "verified",
    timestamp: Date.now() - 1000 * 60 * 60 * 8,
    location: { lat: 34.0522, lng: -118.2437, label: "West Ridge" },
    submittedBy: "0x9F21...C3a1",
    media: [{ name: "smoke.mp4", kind: "video" }],
  },
  {
    id: "rpt_003",
    title: "Minor landslide blocking rural road",
    description: "Single-lane passable with caution.",
    type: "landslide",
    severity: "low",
    status: "pending",
    timestamp: Date.now() - 1000 * 60 * 120,
    location: { lat: 47.6062, lng: -122.3321, label: "Rural Route 7" },
    submittedBy: "0x45D0...7E91",
    media: [{ name: "landslide.aac", kind: "audio" }],
  },
]

export default function ReportsManagement({
  className,
  initialReports,
  allowAudio = true,
  allowVideo = true,
  allowImages = true,
}: ReportsManagementProps) {
  const [account, setAccount] = React.useState<string | null>(null)
  const [connecting, setConnecting] = React.useState(false)

  const [reports, setReports] = React.useState<Report[]>(() => initialReports ?? DEFAULT_REPORTS)
  const [search, setSearch] = React.useState("")
  const [filterType, setFilterType] = React.useState<DisasterType | "all">("all")
  const [filterStatus, setFilterStatus] = React.useState<Status | "all">("all")
  const [filterSeverity, setFilterSeverity] = React.useState<Severity | "all">("all")
  const [sortBy, setSortBy] = React.useState<"newest" | "severity" | "status">("newest")
  const [compactRows, setCompactRows] = React.useState(false)

  const [title, setTitle] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [type, setType] = React.useState<DisasterType | undefined>(undefined)
  const [severity, setSeverity] = React.useState<Severity | undefined>(undefined)
  const [lat, setLat] = React.useState<string>("")
  const [lng, setLng] = React.useState<string>("")
  const [locationLabel, setLocationLabel] = React.useState<string>("")
  const [selectedFiles, setSelectedFiles] = React.useState<File[]>([])
  const [uploads, setUploads] = React.useState<
    { id: string; file: File; progress: number; kind: "image" | "video" | "audio" | "file"; error?: string }[]
  >([])
  const [submitting, setSubmitting] = React.useState(false)

  const [queue, setQueue] = React.useState<OfflineQueueItem[]>([])

  const filteredReports = React.useMemo(() => {
    const text = search.trim().toLowerCase()
    let list = reports.filter((r) => {
      const matchesText =
        !text ||
        r.title.toLowerCase().includes(text) ||
        r.description.toLowerCase().includes(text) ||
        r.id.toLowerCase().includes(text) ||
        (r.location.label?.toLowerCase().includes(text) ?? false)
      const matchesType = filterType === "all" ? true : r.type === filterType
      const matchesStatus = filterStatus === "all" ? true : r.status === filterStatus
      const matchesSeverity = filterSeverity === "all" ? true : r.severity === filterSeverity
      return matchesText && matchesType && matchesStatus && matchesSeverity
    })
    if (sortBy === "newest") {
      list = list.sort((a, b) => b.timestamp - a.timestamp)
    } else if (sortBy === "severity") {
      const rank: Record<Severity, number> = { low: 0, moderate: 1, high: 2, critical: 3 }
      list = list.sort((a, b) => rank[b.severity] - rank[a.severity])
    } else if (sortBy === "status") {
      const order: Record<Status, number> = { pending: 0, verified: 1, rejected: 2 }
      list = list.sort((a, b) => order[a.status] - order[b.status])
    }
    return list
  }, [reports, search, filterType, filterStatus, filterSeverity, sortBy])

  function handleFileInput(files: FileList | null) {
    if (!files) return
    const arr = Array.from(files)
    const accepted = arr.filter((f) => {
      const t = f.type
      if (allowImages && t.startsWith("image/")) return true
      if (allowVideo && t.startsWith("video/")) return true
      if (allowAudio && t.startsWith("audio/")) return true
      // Allow other files as generic if needed
      return true
    })
    setSelectedFiles((prev) => [...prev, ...accepted])
    const newUploads = accepted.map((f) => ({
      id: `${Date.now()}_${f.name}_${Math.random().toString(36).slice(2, 7)}`,
      file: f,
      progress: 0,
      kind: f.type.startsWith("image/")
        ? "image"
        : f.type.startsWith("video/")
        ? "video"
        : f.type.startsWith("audio/")
        ? "audio"
        : "file",
    }))
    setUploads((prev) => [...prev, ...newUploads])
    // Simulate upload progress
    newUploads.forEach((u) => simulateUploadProgress(u.id))
  }

  function simulateUploadProgress(id: string) {
    let p = 0
    const tick = () => {
      setUploads((prev) =>
        prev.map((u) => (u.id === id ? { ...u, progress: Math.min(100, p) } : u))
      )
      if (p >= 100) {
        toast.success("Upload complete", { description: "Your media has been uploaded." })
        return
      }
      p += 8 + Math.random() * 12
      window.setTimeout(tick, 200 + Math.random() * 200)
    }
    tick()
  }

  function removeUpload(id: string) {
    setUploads((prev) => prev.filter((u) => u.id !== id))
    setSelectedFiles((prev) => prev.filter((_f, idx) => uploads[idx]?.id !== id))
  }

  async function onSubmitReport() {
    if (!account) {
      toast.error("Connect to authenticate", { description: "Please connect your blockchain identity first." })
      return
    }
    if (!title || !description || !type || !severity) {
      toast.error("Missing information", { description: "Title, description, disaster type, and severity are required." })
      return
    }
    const latNum = parseFloat(lat)
    const lngNum = parseFloat(lng)
    if (Number.isNaN(latNum) || Number.isNaN(lngNum)) {
      toast.error("Invalid location", { description: "Latitude and longitude must be valid numbers." })
      return
    }
    setSubmitting(true)
    try {
      // Gather completed uploads
      const uploaded = uploads.filter((u) => u.progress >= 100)
      const media = uploaded.map((u) => ({
        name: u.file.name,
        kind: u.kind,
        url: `https://images.unsplash.com/photo-150${Math.floor(Math.random() * 1000)}?auto=format&fit=crop&w=600&q=60`,
      }))
      const newReport: Report = {
        id: `rpt_${Math.random().toString(36).slice(2, 8)}`,
        title,
        description,
        type,
        severity,
        status: "pending",
        timestamp: Date.now(),
        location: { lat: latNum, lng: lngNum, label: locationLabel || undefined },
        media,
        submittedBy: account,
      }
      // Simulate offline if network is unavailable
      const offline = Math.random() < 0.15
      if (offline) {
        const item: OfflineQueueItem = {
          tempId: `tmp_${Math.random().toString(36).slice(2, 8)}`,
          reportDraft: {
            title,
            description,
            type,
            severity,
            location: { lat: latNum, lng: lngNum, label: locationLabel || undefined },
            media,
            submittedBy: account ?? undefined,
          },
          progress: 0,
          state: "queued",
        }
        setQueue((prev) => [item, ...prev])
        toast("No connection", { description: "Saved to offline queue. Will sync when online." })
      } else {
        setReports((prev) => [newReport, ...prev])
        toast.success("Report submitted", { description: "Your report has been recorded and is pending review." })
      }
      // reset minimal fields
      setTitle("")
      setDescription("")
      setType(undefined)
      setSeverity(undefined)
      setLat("")
      setLng("")
      setLocationLabel("")
      setSelectedFiles([])
      setUploads([])
    } catch (e) {
      toast.error("Submission failed", { description: "Please try again." })
    } finally {
      setSubmitting(false)
    }
  }

  function useCurrentLocation() {
    if (typeof window === "undefined" || !navigator.geolocation) {
      toast.error("Geolocation unavailable", { description: "Cannot access geolocation in this environment." })
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude.toFixed(6))
        setLng(pos.coords.longitude.toFixed(6))
        toast.success("Location captured", { description: "Using your current location." })
      },
      () => {
        toast.error("Location denied", { description: "Please allow location access." })
      }
    )
  }

  function connectIdentity() {
    setConnecting(true)
    // Simulate blockchain auth and resolve address
    window.setTimeout(() => {
      const addr = `0x${Math.random().toString(16).slice(2, 6)}...${Math.random().toString(16).slice(2, 6)}`
      setAccount(addr)
      setConnecting(false)
      toast.success("Connected", { description: `Authenticated as ${addr}` })
    }, 900)
  }

  function disconnectIdentity() {
    setAccount(null)
    toast("Disconnected", { description: "You have disconnected your identity." })
  }

  function verifyReport(id: string, approve: boolean) {
    setReports((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, status: approve ? "verified" : "rejected" } : r
      )
    )
    toast.success(approve ? "Report verified" : "Report rejected")
  }

  function enqueueConflict(item: OfflineQueueItem) {
    setQueue((prev) =>
      prev.map((q) => (q.tempId === item.tempId ? { ...q, state: "conflict", conflictWith: mockServerConflict(item) } : q))
    )
  }

  function mockServerConflict(item: OfflineQueueItem): Report {
    return {
      id: "server_abc",
      title: item.reportDraft.title + " (server)",
      description: item.reportDraft.description + " — edited by reviewer",
      type: item.reportDraft.type,
      severity: item.reportDraft.severity,
      status: "pending",
      timestamp: Date.now() - 1000 * 60 * 5,
      location: item.reportDraft.location,
      submittedBy: "0xServer...Node",
      media: item.reportDraft.media,
    }
  }

  function syncAll() {
    const pending = queue.filter((q) => q.state === "queued" || q.state === "failed")
    if (pending.length === 0) {
      toast("Nothing to sync", { description: "Your offline queue is up to date." })
      return
    }
    setQueue((prev) =>
      prev.map((q) => (q.state === "queued" || q.state === "failed" ? { ...q, state: "syncing", progress: 0 } : q))
    )
    pending.forEach((item) => {
      let p = 0
      const step = () => {
        setQueue((prev) =>
          prev.map((q) => (q.tempId === item.tempId ? { ...q, progress: Math.min(100, p) } : q))
        )
        if (p >= 100) {
          // Randomly simulate conflict
          if (Math.random() < 0.25) {
            enqueueConflict(item)
            toast("Conflict detected", { description: "A server-side version exists. Resolve conflict." })
          } else {
            // success -> move to reports
            const materialized: Report = {
              id: `rpt_${Math.random().toString(36).slice(2, 8)}`,
              title: item.reportDraft.title,
              description: item.reportDraft.description,
              type: item.reportDraft.type,
              severity: item.reportDraft.severity,
              status: "pending",
              timestamp: Date.now(),
              location: item.reportDraft.location,
              media: item.reportDraft.media,
              submittedBy: item.reportDraft.submittedBy,
            }
            setReports((prev) => [materialized, ...prev])
            setQueue((prev) => prev.map((q) => (q.tempId === item.tempId ? { ...q, state: "synced" } : q)))
            toast.success("Synced", { description: materialized.title })
          }
          return
        }
        p += 10 + Math.random() * 15
        window.setTimeout(step, 250 + Math.random() * 250)
      }
      step()
    })
  }

  function resolveConflict(tempId: string, choice: "local" | "server") {
    setQueue((prev) =>
      prev.map((q) => (q.tempId === tempId ? { ...q, state: "syncing", progress: 0 } : q))
    )
    window.setTimeout(() => {
      const item = queue.find((q) => q.tempId === tempId)
      if (!item) return
      const chosen = choice === "local" ? item.reportDraft : item.conflictWith!
      const asReport: Report = {
        id: choice === "server" ? chosen.id : `rpt_${Math.random().toString(36).slice(2, 8)}`,
        title: chosen.title,
        description: chosen.description,
        type: chosen.type,
        severity: chosen.severity,
        status: "pending",
        timestamp: Date.now(),
        location: chosen.location,
        media: chosen.media,
        submittedBy: chosen.submittedBy,
      }
      setReports((prev) => [asReport, ...prev])
      setQueue((prev) => prev.filter((q) => q.tempId !== tempId))
      toast.success("Conflict resolved", { description: `Kept ${choice} version` })
    }, 700)
  }

  return (
    <section className={`w-full max-w-full ${className ?? ""}`}>
      <div aria-live="polite" className="sr-only">Reports management interface</div>

      <header className="w-full rounded-2xl bg-card border border-border p-4 sm:p-6 mb-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <FileChartLine className="h-6 w-6 text-primary" aria-hidden />
            <div>
              <h2 className="text-lg sm:text-xl font-semibold tracking-tight">Reports Management</h2>
              <p className="text-muted-foreground text-xs sm:text-sm">Submit, review, and synchronize user-generated disaster reports</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {account ? (
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="bg-secondary text-secondary-foreground">
                  <ScanFace className="h-3.5 w-3.5 mr-1" aria-hidden /> {account}
                </Badge>
                <Button variant="secondary" size="sm" onClick={disconnectIdentity} aria-label="Disconnect blockchain identity">
                  <UserRoundCheck className="h-4 w-4 mr-2" aria-hidden /> Disconnect
                </Button>
              </div>
            ) : (
              <Button onClick={connectIdentity} disabled={connecting} aria-label="Connect blockchain identity">
                <UserRoundCheck className="h-4 w-4 mr-2" aria-hidden /> {connecting ? "Connecting..." : "Connect"}
              </Button>
            )}
          </div>
        </div>
      </header>

      <Tabs defaultValue="submit" className="w-full">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <TabsList className="bg-secondary">
            <TabsTrigger value="submit" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <FileUp className="h-4 w-4 mr-2" aria-hidden /> Submit
            </TabsTrigger>
            <TabsTrigger value="history" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Newspaper className="h-4 w-4 mr-2" aria-hidden /> History
            </TabsTrigger>
            <TabsTrigger value="verify" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <FileCheck2 className="h-4 w-4 mr-2" aria-hidden /> Verification
            </TabsTrigger>
            <TabsTrigger value="offline" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <SquareDashedKanban className="h-4 w-4 mr-2" aria-hidden /> Offline Queue
            </TabsTrigger>
          </TabsList>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Switch id="compact-rows" checked={compactRows} onCheckedChange={setCompactRows} />
              <Label htmlFor="compact-rows" className="text-sm text-muted-foreground">Compact rows</Label>
            </div>
          </div>
        </div>

        <TabsContent value="submit" className="mt-4">
          <div className="w-full rounded-2xl bg-card border border-border p-4 sm:p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="min-w-0">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">Title</Label>
                    <Input
                      id="title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Concise summary (e.g., Flash flood near Market St)"
                      className="bg-secondary"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Add details that help responders assess the situation..."
                      className="bg-secondary min-h-28"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>Disaster type</Label>
                      <Select onValueChange={(v: DisasterType) => setType(v)} value={type}>
                        <SelectTrigger className="bg-secondary">
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="earthquake">Earthquake</SelectItem>
                          <SelectItem value="flood">Flood</SelectItem>
                          <SelectItem value="wildfire">Wildfire</SelectItem>
                          <SelectItem value="storm">Storm</SelectItem>
                          <SelectItem value="landslide">Landslide</SelectItem>
                          <SelectItem value="volcanic">Volcanic</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Severity</Label>
                      <Select onValueChange={(v: Severity) => setSeverity(v)} value={severity}>
                        <SelectTrigger className="bg-secondary">
                          <SelectValue placeholder="Select severity" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="low">Low</SelectItem>
                          <SelectItem value="moderate">Moderate</SelectItem>
                          <SelectItem value="high">High</SelectItem>
                          <SelectItem value="critical">Critical</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Quick tags</Label>
                      <div className="flex flex-wrap gap-2">
                        <Badge
                          onClick={() => setSeverity("critical")}
                          className="cursor-pointer bg-destructive text-destructive-foreground"
                        >
                          Critical
                        </Badge>
                        <Badge
                          onClick={() => setType("flood")}
                          className="cursor-pointer bg-primary text-primary-foreground"
                        >
                          Flood
                        </Badge>
                        <Badge
                          onClick={() => setType("wildfire")}
                          className="cursor-pointer bg-accent text-accent-foreground"
                        >
                          Wildfire
                        </Badge>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Label>Location</Label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <Input
                        inputMode="decimal"
                        pattern="[0-9\.\-]*"
                        placeholder="Latitude"
                        value={lat}
                        onChange={(e) => setLat(e.target.value)}
                        className="bg-secondary"
                        aria-label="Latitude"
                      />
                      <Input
                        inputMode="decimal"
                        pattern="[0-9\.\-]*"
                        placeholder="Longitude"
                        value={lng}
                        onChange={(e) => setLng(e.target.value)}
                        className="bg-secondary"
                        aria-label="Longitude"
                      />
                      <Input
                        placeholder="Location label (optional)"
                        value={locationLabel}
                        onChange={(e) => setLocationLabel(e.target.value)}
                        className="bg-secondary"
                        aria-label="Location label"
                      />
                    </div>
                    <div className="flex items-center gap-3">
                      <Button type="button" variant="secondary" onClick={useCurrentLocation}>
                        <FileText className="h-4 w-4 mr-2" aria-hidden /> Use current location
                      </Button>
                      <p className="text-muted-foreground text-xs">Tip: coordinates help responders act faster</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="min-w-0">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Media upload</Label>
                    <div className="rounded-xl border border-border bg-secondary p-4">
                      <div className="flex items-center justify-between gap-3 flex-wrap">
                        <div className="flex items-center gap-3">
                          <Upload className="h-5 w-5 text-primary" aria-hidden />
                          <div className="min-w-0">
                            <p className="text-sm text-muted-foreground">Images, video, or audio to support your report</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <label htmlFor="file-input" className="sr-only">Add files</label>
                          <Input
                            id="file-input"
                            type="file"
                            multiple
                            className="hidden"
                            onChange={(e) => handleFileInput(e.target.files)}
                            aria-describedby="upload-help"
                          />
                          <Button variant="secondary" onClick={() => document.getElementById("file-input")?.click()}>
                            <FileUp className="h-4 w-4 mr-2" aria-hidden /> Add files
                          </Button>
                        </div>
                      </div>
                      <div id="upload-help" className="text-xs text-muted-foreground mt-2">
                        Max 100MB each. You can continue while uploads finish.
                      </div>

                      <div className="mt-4 space-y-3 max-h-64 overflow-auto pr-1">
                        {uploads.length === 0 ? (
                          <div className="text-sm text-muted-foreground">No files added yet.</div>
                        ) : (
                          uploads.map((u) => (
                            <div key={u.id} className="flex items-center gap-3">
                              <div className="shrink-0">
                                {u.kind === "image" ? (
                                  <Newspaper className="h-4 w-4 text-foreground" aria-hidden />
                                ) : u.kind === "video" ? (
                                  <Clapperboard className="h-4 w-4 text-foreground" aria-hidden />
                                ) : u.kind === "audio" ? (
                                  <ListFilter className="h-4 w-4 text-foreground" aria-hidden />
                                ) : (
                                  <FileText className="h-4 w-4 text-foreground" aria-hidden />
                                )}
                              </div>
                              <div className="min-w-0 grow">
                                <div className="flex items-center justify-between gap-3">
                                  <p className="text-sm truncate">{u.file.name}</p>
                                  <span className="text-xs text-muted-foreground">{u.progress.toFixed(0)}%</span>
                                </div>
                                <Progress value={u.progress} className="mt-1 h-2" />
                              </div>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-muted-foreground"
                                onClick={() => removeUpload(u.id)}
                                aria-label={`Remove ${u.file.name}`}
                              >
                                <FileX2 className="h-4 w-4" aria-hidden />
                              </Button>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3">
                    <Button variant="secondary" onClick={() => {
                      setTitle(""); setDescription(""); setType(undefined); setSeverity(undefined); setLat(""); setLng(""); setLocationLabel(""); setSelectedFiles([]); setUploads([])
                    }}>
                      <StepBack className="h-4 w-4 mr-2" aria-hidden /> Reset
                    </Button>
                    <Button onClick={onSubmitReport} disabled={submitting}>
                      <InspectionPanel className="h-4 w-4 mr-2" aria-hidden /> {submitting ? "Submitting..." : "Submit report"}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="history" className="mt-4">
          <div className="w-full rounded-2xl bg-card border border-border p-4 sm:p-6">
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-[180px] grow sm:grow-0">
                <Label htmlFor="search">Search</Label>
                <Input
                  id="search"
                  placeholder="Search by title, id, or location"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="bg-secondary"
                />
              </div>
              <div className="min-w-[160px]">
                <Label>Type</Label>
                <Select value={filterType} onValueChange={(v: DisasterType | "all") => setFilterType(v)}>
                  <SelectTrigger className="bg-secondary">
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="earthquake">Earthquake</SelectItem>
                    <SelectItem value="flood">Flood</SelectItem>
                    <SelectItem value="wildfire">Wildfire</SelectItem>
                    <SelectItem value="storm">Storm</SelectItem>
                    <SelectItem value="landslide">Landslide</SelectItem>
                    <SelectItem value="volcanic">Volcanic</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="min-w-[160px]">
                <Label>Status</Label>
                <Select value={filterStatus} onValueChange={(v: Status | "all") => setFilterStatus(v)}>
                  <SelectTrigger className="bg-secondary">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="verified">Verified</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="min-w-[160px]">
                <Label>Severity</Label>
                <Select value={filterSeverity} onValueChange={(v: Severity | "all") => setFilterSeverity(v)}>
                  <SelectTrigger className="bg-secondary">
                    <SelectValue placeholder="Severity" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="moderate">Moderate</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="min-w-[160px]">
                <Label>Sort by</Label>
                <Select value={sortBy} onValueChange={(v: "newest" | "severity" | "status") => setSortBy(v)}>
                  <SelectTrigger className="bg-secondary">
                    <SelectValue placeholder="Sort" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest">Newest</SelectItem>
                    <SelectItem value="severity">Severity</SelectItem>
                    <SelectItem value="status">Status</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button variant="secondary" className="ml-auto">
                <ListFilter className="h-4 w-4 mr-2" aria-hidden /> Filters
              </Button>
            </div>

            <div className="mt-4 divide-y divide-border rounded-xl border border-border overflow-hidden">
              {filteredReports.length === 0 ? (
                <div className="p-6 text-sm text-muted-foreground">No reports found.</div>
              ) : (
                filteredReports.map((r) => (
                  <article key={r.id} className={`p-4 sm:p-5 bg-secondary ${compactRows ? "py-3" : ""}`}>
                    <div className="flex items-start gap-4 min-w-0">
                      <div className="mt-0.5 shrink-0">
                        <Badge
                          className={`${severityBadgeClass(r.severity)} uppercase`}
                          aria-label={`Severity ${r.severity}`}
                        >
                          {r.severity}
                        </Badge>
                      </div>
                      <div className="min-w-0 grow">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold text-base sm:text-lg truncate">{r.title}</h3>
                          <span className="text-xs text-muted-foreground">•</span>
                          <Badge variant="outline" className="border-border">
                            {r.type}
                          </Badge>
                          <span className="text-xs text-muted-foreground">•</span>
                          <StatusPill status={r.status} />
                        </div>
                        <p className="text-sm mt-1 line-clamp-2">{r.description}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          <span>ID: <span className="break-words">{r.id}</span></span>
                          <span>At: {r.location.label ?? `${r.location.lat.toFixed(3)}, ${r.location.lng.toFixed(3)}`}</span>
                          <span>{new Date(r.timestamp).toLocaleString()}</span>
                          {r.submittedBy && <span>By: {r.submittedBy}</span>}
                        </div>
                        {r.media && r.media.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {r.media.slice(0, 3).map((m, idx) => (
                              <Badge key={`${r.id}-${idx}`} variant="secondary" className="bg-card">
                                {mediaIcon(m.kind)}
                                <span className="ml-1">{m.name}</span>
                              </Badge>
                            ))}
                            {r.media.length > 3 && (
                              <Badge variant="outline" className="border-border">+{r.media.length - 3} more</Badge>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="shrink-0 flex flex-col gap-2">
                        <Button size="sm" variant="secondary" onClick={() => verifyReport(r.id, true)} aria-label="Verify report">
                          <FileCheck2 className="h-4 w-4 mr-2" aria-hidden /> Verify
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => verifyReport(r.id, false)} aria-label="Reject report">
                          <FileX2 className="h-4 w-4 mr-2" aria-hidden /> Reject
                        </Button>
                      </div>
                    </div>
                  </article>
                ))
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="verify" className="mt-4">
          <div className="w-full rounded-2xl bg-card border border-border p-4 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <FileCheck2 className="h-5 w-5 text-primary" aria-hidden />
                <h3 className="font-semibold">Pending verification</h3>
              </div>
              <p className="text-xs text-muted-foreground">Review incoming reports and mark status</p>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3">
              {reports.filter((r) => r.status === "pending").length === 0 ? (
                <div className="p-6 text-sm text-muted-foreground rounded-xl border border-border bg-secondary">
                  All caught up. No pending reports.
                </div>
              ) : (
                reports
                  .filter((r) => r.status === "pending")
                  .map((r) => (
                    <div key={r.id} className="rounded-xl border border-border bg-secondary p-4">
                      <div className="flex items-start gap-4">
                        <div className="shrink-0">
                          <Badge className={`${severityBadgeClass(r.severity)} uppercase`}>{r.severity}</Badge>
                        </div>
                        <div className="min-w-0 grow">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-semibold">{r.title}</h4>
                            <Badge variant="outline" className="border-border">{r.type}</Badge>
                          </div>
                          <p className="text-sm mt-1">{r.description}</p>
                          <div className="mt-2 text-xs text-muted-foreground flex flex-wrap gap-x-4 gap-y-1">
                            <span>At: {r.location.label ?? `${r.location.lat.toFixed(3)}, ${r.location.lng.toFixed(3)}`}</span>
                            <span>{new Date(r.timestamp).toLocaleString()}</span>
                          </div>
                          {r.media && r.media.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-2">
                              {r.media.map((m, idx) => (
                                <Badge key={idx} variant="secondary" className="bg-card">
                                  {mediaIcon(m.kind)}
                                  <span className="ml-1">{m.name}</span>
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="shrink-0 flex flex-col gap-2">
                          <Button size="sm" onClick={() => verifyReport(r.id, true)}>
                            <FileCheck2 className="h-4 w-4 mr-2" aria-hidden /> Verify
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => verifyReport(r.id, false)}>
                            <FileX2 className="h-4 w-4 mr-2" aria-hidden /> Reject
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="offline" className="mt-4">
          <div className="w-full rounded-2xl bg-card border border-border p-4 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ChartNoAxesCombined className="h-5 w-5 text-primary" aria-hidden />
                <h3 className="font-semibold">Offline queue</h3>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="secondary" onClick={syncAll}>
                  <Upload className="h-4 w-4 mr-2" aria-hidden /> Sync all
                </Button>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {queue.length === 0 ? (
                <div className="p-6 text-sm text-muted-foreground rounded-xl border border-border bg-secondary">
                  No items in queue.
                </div>
              ) : (
                queue.map((q) => (
                  <div key={q.tempId} className="rounded-xl border border-border bg-secondary p-4">
                    <div className="flex items-start gap-4">
                      <div className="shrink-0">
                        <Badge variant="secondary" className={queueStateBadge(q.state)}>{q.state}</Badge>
                      </div>
                      <div className="min-w-0 grow">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-semibold truncate">{q.reportDraft.title}</h4>
                          <Badge variant="outline" className="border-border">{q.reportDraft.type}</Badge>
                          <Badge className={`${severityBadgeClass(q.reportDraft.severity)} uppercase`}>{q.reportDraft.severity}</Badge>
                        </div>
                        <p className="text-sm mt-1 line-clamp-2">{q.reportDraft.description}</p>
                        <div className="mt-2">
                          <Progress value={q.progress} className="h-2" />
                          <div className="mt-1 text-xs text-muted-foreground">{q.progress.toFixed(0)}%</div>
                        </div>
                        {q.state === "conflict" && q.conflictWith && (
                          <div className="mt-3 p-3 rounded-lg bg-card border border-border">
                            <p className="text-xs text-muted-foreground">Conflict with server version “{q.conflictWith.title}”. Choose which version to keep.</p>
                            <div className="mt-2 flex items-center gap-2">
                              <ConflictDialog
                                localTitle={q.reportDraft.title}
                                serverTitle={q.conflictWith.title}
                                onChoose={(choice) => resolveConflict(q.tempId, choice)}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                      <div className="shrink-0 flex flex-col gap-2">
                        {q.state === "failed" && (
                          <Button size="sm" variant="secondary" onClick={() => syncAll()}>Retry</Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </section>
  )
}

function StatusPill({ status }: { status: Status }) {
  const style =
    status === "verified"
      ? "bg-accent text-accent-foreground"
      : status === "rejected"
      ? "bg-destructive text-destructive-foreground"
      : "bg-muted text-muted-foreground"
  return <Badge className={style}>{status}</Badge>
}

function severityBadgeClass(sev: Severity | undefined) {
  if (!sev) return "bg-muted text-muted-foreground"
  switch (sev) {
    case "low":
      return "bg-muted text-foreground"
    case "moderate":
      return "bg-primary text-primary-foreground"
    case "high":
      return "bg-chart-2 text-black"
    case "critical":
      return "bg-destructive text-destructive-foreground"
    default:
      return "bg-muted text-muted-foreground"
  }
}

function queueStateBadge(state: OfflineQueueItem["state"]) {
  switch (state) {
    case "queued":
      return "bg-muted text-muted-foreground"
    case "syncing":
      return "bg-primary text-primary-foreground"
    case "failed":
      return "bg-destructive text-destructive-foreground"
    case "synced":
      return "bg-accent text-accent-foreground"
    case "conflict":
      return "bg-chart-3 text-black"
    default:
      return "bg-muted text-muted-foreground"
  }
}

function mediaIcon(kind: "image" | "video" | "audio" | "file") {
  if (kind === "image") return <Newspaper className="h-3.5 w-3.5" aria-hidden />
  if (kind === "video") return <Clapperboard className="h-3.5 w-3.5" aria-hidden />
  if (kind === "audio") return <ListFilter className="h-3.5 w-3.5" aria-hidden />
  return <FileText className="h-3.5 w-3.5" aria-hidden />
}

function ConflictDialog({
  localTitle,
  serverTitle,
  onChoose,
}: {
  localTitle: string
  serverTitle: string
  onChoose: (choice: "local" | "server") => void
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="sm" variant="secondary">Resolve</Button>
      </DialogTrigger>
      <DialogContent className="bg-card border border-border">
        <DialogHeader>
          <DialogTitle>Resolve conflict</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Choose which version to keep. This action will finalize the sync.
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-lg border border-border p-3 bg-secondary">
            <h5 className="font-semibold text-sm">Local draft</h5>
            <p className="text-sm mt-1 break-words">{localTitle}</p>
            <Button className="mt-3 w-full" onClick={() => onChoose("local")}>
              <FileDigit className="h-4 w-4 mr-2" aria-hidden /> Keep local
            </Button>
          </div>
          <div className="rounded-lg border border-border p-3 bg-secondary">
            <h5 className="font-semibold text-sm">Server version</h5>
            <p className="text-sm mt-1 break-words">{serverTitle}</p>
            <Button variant="secondary" className="mt-3 w-full" onClick={() => onChoose("server")}>
              <FileCheck className="h-4 w-4 mr-2" aria-hidden /> Keep server
            </Button>
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Close</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}