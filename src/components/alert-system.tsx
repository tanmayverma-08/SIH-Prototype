"use client"

import * as React from "react"
import { toast } from "sonner"
import {
  OctagonAlert,
  TriangleAlert,
  Siren,
  MailWarning,
  CircleAlert,
  BadgeAlert,
  CloudAlert,
  BookAlert,
  MessageCircleWarning,
  Webhook,
  FileWarning,
  ShieldAlert,
  Signal,
} from "lucide-react"

import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Checkbox } from "@/components/ui/checkbox"
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip"
import { Progress } from "@/components/ui/progress"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"

type ChannelKey = "sms" | "email" | "push" | "voice" | "webhook"
type Severity = "info" | "watch" | "warning" | "severe" | "critical"

interface AlertSystemProps {
  className?: string
  defaultLanguage?: string
  supportedLanguages?: { code: string; label: string }[]
  onComposeSubmit?: (payload: {
    title: string
    severity: Severity
    area: string
    language: string
    message: string
    channels: Partial<Record<ChannelKey, boolean>>
  }) => Promise<void> | void
}

const LANGS_DEFAULT: { code: string; label: string }[] = [
  { code: "en", label: "English" },
  { code: "es", label: "Español" },
  { code: "fr", label: "Français" },
  { code: "de", label: "Deutsch" },
]

const SEVERITY_META: Record<
  Severity,
  { label: string; icon: React.ElementType; tone: string; description: string }
> = {
  info: { label: "Info", icon: CircleAlert, tone: "bg-muted text-foreground", description: "General information" },
  watch: { label: "Watch", icon: BadgeAlert, tone: "bg-chart-4/20 text-chart-4", description: "Be aware, monitor" },
  warning: {
    label: "Warning",
    icon: TriangleAlert,
    tone: "bg-chart-3/20 text-chart-3",
    description: "Elevated risk detected",
  },
  severe: {
    label: "Severe",
    icon: FileWarning,
    tone: "bg-chart-2/20 text-chart-2",
    description: "Severe impact likely",
  },
  critical: {
    label: "Critical",
    icon: OctagonAlert,
    tone: "bg-destructive/20 text-destructive",
    description: "Immediate danger",
  },
}

export default function AlertSystem({
  className,
  defaultLanguage = "en",
  supportedLanguages = LANGS_DEFAULT,
  onComposeSubmit,
}: AlertSystemProps) {
  const [severity, setSeverity] = React.useState<Severity>("warning")
  const [language, setLanguage] = React.useState<string>(defaultLanguage)
  const [channels, setChannels] = React.useState<Record<ChannelKey, boolean>>({
    sms: true,
    email: true,
    push: false,
    voice: false,
    webhook: false,
  })
  const [title, setTitle] = React.useState("")
  const [area, setArea] = React.useState("")
  const [message, setMessage] = React.useState("")
  const [saving, setSaving] = React.useState(false)

  const handleChannelToggle = (k: ChannelKey, v: boolean) => {
    setChannels((prev) => ({ ...prev, [k]: v }))
  }

  const submitCompose = async () => {
    if (!title.trim() || !message.trim() || !area.trim()) {
      toast.error("Please complete Title, Affected Area, and Message.")
      return
    }
    setSaving(true)
    try {
      const payload = {
        title: title.trim(),
        severity,
        area: area.trim(),
        language,
        message: message.trim(),
        channels,
      }
      if (onComposeSubmit) {
        await onComposeSubmit(payload)
      } else {
        await new Promise((r) => setTimeout(r, 900))
      }
      toast.success("Alert composed and queued for distribution.")
      setTitle("")
      setArea("")
      setMessage("")
    } catch (e) {
      toast.error("Failed to submit alert. Try again.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className={["w-full max-w-full", className].filter(Boolean).join(" ")}>
      <TooltipProvider delayDuration={150}>
        <div className="w-full">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-semibold tracking-tight flex items-center gap-2">
                <Siren className="h-5 w-5 text-primary" aria-hidden="true" />
                Alert System
              </h2>
              <p className="text-sm text-muted-foreground mt-1 truncate">
                Create, distribute, and monitor early warning notifications
              </p>
            </div>
            <div className="hidden sm:flex items-center gap-2">
              <Button
                variant="outline"
                className="bg-secondary hover:bg-secondary/80"
                onClick={() => toast.message("Draft saved")}
              >
                Save Draft
              </Button>
              <Button className="bg-primary text-primary-foreground hover:opacity-90" onClick={submitCompose} disabled={saving}>
                {saving ? "Submitting..." : "Send Alert"}
              </Button>
            </div>
          </div>

          <Tabs defaultValue="compose" className="w-full">
            <TabsList className="flex w-full overflow-x-auto">
              <TabsTrigger value="compose" className="min-w-0">
                Compose
              </TabsTrigger>
              <TabsTrigger value="distribute" className="min-w-0">
                Distribute
              </TabsTrigger>
              <TabsTrigger value="monitor" className="min-w-0">
                Monitor
              </TabsTrigger>
              <TabsTrigger value="automation" className="min-w-0">
                Automation
              </TabsTrigger>
              <TabsTrigger value="contacts" className="min-w-0">
                Contacts
              </TabsTrigger>
              <TabsTrigger value="integrations" className="min-w-0">
                Integrations
              </TabsTrigger>
            </TabsList>

            <TabsContent value="compose" className="focus-visible:outline-none">
              <div className="grid gap-4 md:grid-cols-2">
                <Card className="bg-card">
                  <CardHeader className="space-y-1">
                    <CardTitle className="text-base">Alert Details</CardTitle>
                    <CardDescription>Severity, title, affected area and language</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-3">
                      <Label htmlFor="severity">Severity level</Label>
                      <Select onValueChange={(v) => setSeverity(v as Severity)} defaultValue={severity}>
                        <SelectTrigger id="severity" className="bg-secondary">
                          <SelectValue placeholder="Select severity" />
                        </SelectTrigger>
                        <SelectContent className="bg-popover">
                          {Object.entries(SEVERITY_META).map(([key, meta]) => {
                            const Icon = meta.icon
                            return (
                              <SelectItem key={key} value={key}>
                                <span className="flex items-center gap-2">
                                  <span className={`inline-flex h-6 w-6 items-center justify-center rounded-md ${meta.tone}`}>
                                    <Icon className="h-4 w-4" aria-hidden="true" />
                                  </span>
                                  <span className="min-w-0">
                                    <span className="font-medium">{meta.label}</span>
                                    <span className="ml-2 text-muted-foreground">{meta.description}</span>
                                  </span>
                                </span>
                              </SelectItem>
                            )
                          })}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="grid gap-3">
                      <Label htmlFor="title">Title</Label>
                      <Input
                        id="title"
                        placeholder="e.g., Flash Flood Warning for Riverside County"
                        className="bg-secondary"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                      />
                    </div>

                    <div className="grid gap-3">
                      <Label htmlFor="area">Affected area</Label>
                      <Input
                        id="area"
                        placeholder="City, county, coordinates or region"
                        className="bg-secondary"
                        value={area}
                        onChange={(e) => setArea(e.target.value)}
                      />
                      <p className="text-xs text-muted-foreground">
                        Use comma-separated regions or include geo-coordinates. Long areas will wrap.
                      </p>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="grid gap-3">
                        <Label htmlFor="language">Language</Label>
                        <Select onValueChange={(v) => setLanguage(v)} defaultValue={language}>
                          <SelectTrigger id="language" className="bg-secondary">
                            <SelectValue placeholder="Select language" />
                          </SelectTrigger>
                          <SelectContent className="bg-popover">
                            {supportedLanguages.map((l) => (
                              <SelectItem key={l.code} value={l.code}>
                                {l.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="grid gap-3">
                        <Label htmlFor="template">Message template</Label>
                        <Select
                          onValueChange={(v) => {
                            // Prefill based on simple template choice
                            if (v === "impact") setMessage("Severe weather expected. Take protective action. Follow official guidance.")
                            if (v === "evac") setMessage("Evacuation advised in the affected area. Use designated routes and stay informed.")
                            if (v === "allclear") setMessage("All clear. Hazards have subsided. Resume normal activities with caution.")
                          }}
                        >
                          <SelectTrigger id="template" className="bg-secondary">
                            <SelectValue placeholder="Choose template (optional)" />
                          </SelectTrigger>
                          <SelectContent className="bg-popover">
                            <SelectItem value="impact">Impact-based Warning</SelectItem>
                            <SelectItem value="evac">Evacuation Advisory</SelectItem>
                            <SelectItem value="allclear">All Clear</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="grid gap-3">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="message">Message</Label>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-8 px-2 text-muted-foreground">
                              <BookAlert className="h-4 w-4" aria-hidden="true" />
                              <span className="sr-only">Template guidance</span>
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent side="left" className="bg-popover">
                            Keep it concise, action-oriented, and include who/what/where/when.
                          </TooltipContent>
                        </Tooltip>
                      </div>
                      <Textarea
                        id="message"
                        placeholder="Write the public-facing alert message..."
                        className="bg-secondary min-h-28"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                      />
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>{message.length} characters</span>
                        <span>Auto-translated copies can be reviewed in Distribute</span>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="flex items-center justify-end gap-2">
                    <Button
                      variant="outline"
                      className="bg-secondary hover:bg-secondary/80"
                      onClick={() => toast.message("Draft saved")}
                    >
                      Save Draft
                    </Button>
                    <Button className="bg-primary text-primary-foreground hover:opacity-90" onClick={submitCompose} disabled={saving}>
                      {saving ? "Submitting..." : "Send Alert"}
                    </Button>
                  </CardFooter>
                </Card>

                <Card className="bg-card">
                  <CardHeader className="space-y-1">
                    <CardTitle className="text-base">Distribution Channels</CardTitle>
                    <CardDescription>Configure where and how this alert is sent</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-3">
                      <ChannelRow
                        icon={<MessageCircleWarning className="h-4 w-4" aria-hidden="true" />}
                        label="SMS"
                        description="Concise text message to subscribers"
                        checked={channels.sms}
                        onCheckedChange={(v) => handleChannelToggle("sms", v)}
                      />
                      <ChannelRow
                        icon={<MailWarning className="h-4 w-4" aria-hidden="true" />}
                        label="Email"
                        description="Rich email to all distribution lists"
                        checked={channels.email}
                        onCheckedChange={(v) => handleChannelToggle("email", v)}
                      />
                      <ChannelRow
                        icon={<Siren className="h-4 w-4" aria-hidden="true" />}
                        label="Push Notification"
                        description="Mobile and web push to app users"
                        checked={channels.push}
                        onCheckedChange={(v) => handleChannelToggle("push", v)}
                      />
                      <ChannelRow
                        icon={<CloudAlert className="h-4 w-4" aria-hidden="true" />}
                        label="Voice Call"
                        description="Automated IVR call for critical alerts"
                        checked={channels.voice}
                        onCheckedChange={(v) => handleChannelToggle("voice", v)}
                      />
                      <ChannelRow
                        icon={<Webhook className="h-4 w-4" aria-hidden="true" />}
                        label="Webhook"
                        description="POST to external systems and partners"
                        checked={channels.webhook}
                        onCheckedChange={(v) => handleChannelToggle("webhook", v)}
                      />
                    </div>

                    <Separator className="my-1" />

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="grid gap-2">
                        <Label htmlFor="window">Delivery window (minutes)</Label>
                        <Input id="window" type="number" min={0} className="bg-secondary" placeholder="e.g., 10" />
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="ttl">Message TTL (hours)</Label>
                        <Input id="ttl" type="number" min={1} className="bg-secondary" placeholder="e.g., 24" />
                      </div>
                    </div>

                    <div className="rounded-md bg-secondary p-3 text-xs text-muted-foreground">
                      Tip: Use critical severity to automatically enable Voice and Push with high-priority delivery.
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-card md:col-span-2">
                  <CardHeader className="space-y-1">
                    <CardTitle className="text-base">Escalation & Coordination</CardTitle>
                    <CardDescription>Set procedures and contacts for response</CardDescription>
                  </CardHeader>
                  <CardContent className="grid gap-4 lg:grid-cols-3">
                    <div className="space-y-3">
                      <Label>Escalation policy</Label>
                      <div className="space-y-2 rounded-lg bg-secondary p-3">
                        <EscalationStep index={1} title="Acknowledge within 10 min" role="On-call Duty Officer" />
                        <EscalationStep index={2} title="Activate EOC if severe" role="Incident Commander" />
                        <EscalationStep index={3} title="Notify public information officer" role="Communications Lead" />
                      </div>
                    </div>
                    <div className="space-y-3">
                      <Label>Response checklists</Label>
                      <div className="space-y-2 rounded-lg bg-secondary p-3">
                        <ChecklistItem label="Verify source data and thresholds" />
                        <ChecklistItem label="Confirm affected area and population" />
                        <ChecklistItem label="Coordinate with local agencies" />
                        <ChecklistItem label="Publish in multiple languages" />
                      </div>
                    </div>
                    <div className="space-y-3">
                      <Label>Emergency contacts</Label>
                      <div className="space-y-2 rounded-lg bg-secondary p-3">
                        <ContactRow name="J. Patel" role="Incident Cmd" status="Available" />
                        <ContactRow name="M. Chen" role="PIO" status="On duty" />
                        <ContactRow name="A. Gomez" role="Ops" status="Available" />
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full bg-surface-2/50 hover:bg-surface-2"
                          onClick={() => toast.message("Add contact")}
                        >
                          Add contact
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="distribute" className="focus-visible:outline-none">
              <div className="grid gap-4 md:grid-cols-2">
                <Card className="bg-card">
                  <CardHeader className="space-y-1">
                    <CardTitle className="text-base">Language Review</CardTitle>
                    <CardDescription>Multi-language message templates</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <ScrollArea className="h-[300px] rounded-md bg-secondary p-3">
                      <div className="space-y-4">
                        {supportedLanguages.map((l) => (
                          <div key={l.code} className="rounded-md bg-card p-3">
                            <div className="mb-2 flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="bg-secondary">
                                  {l.label}
                                </Badge>
                                <span className="text-xs text-muted-foreground">Auto-generated</span>
                              </div>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 px-2"
                                onClick={() => toast.message(`Requested translation review: ${l.label}`)}
                              >
                                Request Review
                              </Button>
                            </div>
                            <Textarea
                              className="bg-secondary min-h-24"
                              defaultValue={message || "Translated message will appear here..."}
                            />
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </CardContent>
                  <CardFooter className="justify-end">
                    <Button className="bg-primary text-primary-foreground hover:opacity-90" onClick={() => toast.success("Templates updated")}>
                      Save Templates
                    </Button>
                  </CardFooter>
                </Card>

                <Card className="bg-card">
                  <CardHeader className="space-y-1">
                    <CardTitle className="text-base">Recipient Groups</CardTitle>
                    <CardDescription>Control distribution lists and segments</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <RecipientGroup name="All Subscribers" count={12540} defaultChecked />
                      <RecipientGroup name="First Responders" count={320} />
                      <RecipientGroup name="Local Agencies" count={54} />
                      <RecipientGroup name="Hospitals & Clinics" count={88} />
                      <RecipientGroup name="Schools" count={132} />
                      <RecipientGroup name="Transportation" count={41} />
                    </div>
                    <Separator />
                    <div className="grid gap-2">
                      <Label htmlFor="filter">Geo-filter</Label>
                      <Input id="filter" placeholder="Filter recipients by region, zip, or polygon ID" className="bg-secondary" />
                      <p className="text-xs text-muted-foreground">Leave blank to include all regions.</p>
                    </div>
                  </CardContent>
                  <CardFooter className="justify-between">
                    <div className="text-xs text-muted-foreground">Estimated reach</div>
                    <div className="flex items-center gap-2">
                      <Signal className="h-4 w-4 text-chart-5" aria-hidden="true" />
                      <span className="text-sm font-medium">~ 13.1k recipients</span>
                    </div>
                  </CardFooter>
                </Card>

                <Card className="bg-card md:col-span-2">
                  <CardHeader className="space-y-1">
                    <CardTitle className="text-base">Confirmation & Feedback</CardTitle>
                    <CardDescription>Track delivery confirmations and feedback signals</CardDescription>
                  </CardHeader>
                  <CardContent className="grid lg:grid-cols-3 gap-4">
                    <Metric title="Delivered" value="92%" tone="text-chart-5" bar={92} />
                    <Metric title="Confirmed" value="67%" tone="text-chart-4" bar={67} />
                    <Metric title="Escalations" value="12" tone="text-chart-2" />
                    <div className="lg:col-span-3">
                      <ScrollArea className="h-[220px] rounded-md bg-secondary p-3">
                        <div className="space-y-3">
                          <FeedbackRow name="R. Singh" channel="SMS" message="Received and sheltering." />
                          <FeedbackRow name="K. Lee" channel="Email" message="Roads blocked near 5th Ave." />
                          <FeedbackRow name="D. Silva" channel="Push" message="All clear at my location." />
                          <FeedbackRow name="Ops Bot" channel="Webhook" message="Municipal sirens activated." />
                        </div>
                      </ScrollArea>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="monitor" className="focus-visible:outline-none">
              <div className="grid gap-4 lg:grid-cols-3">
                <Card className="bg-card lg:col-span-2">
                  <CardHeader className="space-y-1">
                    <CardTitle className="text-base">Active Alerts Timeline</CardTitle>
                    <CardDescription>Current and recent alerts with status</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-[320px]">
                      <ul className="space-y-4">
                        <TimelineItem
                          time="09:42"
                          title="Flash Flood Warning"
                          area="Riverside County"
                          severity="severe"
                          confirmations={64}
                          deliveries={92}
                        />
                        <TimelineItem
                          time="08:15"
                          title="Heat Advisory"
                          area="Central District"
                          severity="warning"
                          confirmations={38}
                          deliveries={81}
                        />
                        <TimelineItem
                          time="Yesterday"
                          title="Wildfire Watch"
                          area="North Hills"
                          severity="watch"
                          confirmations={71}
                          deliveries={88}
                        />
                        <TimelineItem
                          time="Yesterday"
                          title="Chemical Spill - Shelter in Place"
                          area="Industrial Zone B"
                          severity="critical"
                          confirmations={54}
                          deliveries={75}
                        />
                      </ul>
                    </ScrollArea>
                  </CardContent>
                </Card>

                <Card className="bg-card">
                  <CardHeader className="space-y-1">
                    <CardTitle className="text-base">Response Coordination</CardTitle>
                    <CardDescription>Team tasks and acknowledgements</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <ChecklistItem label="PIO drafted media release" defaultChecked />
                    <ChecklistItem label="Shelter locations updated" />
                    <ChecklistItem label="Road closures verified" />
                    <ChecklistItem label="Mutual aid requested" />
                  </CardContent>
                  <CardFooter className="justify-end">
                    <Button variant="outline" className="bg-secondary hover:bg-secondary/80" onClick={() => toast.message("Shared updates")}>
                      Share Updates
                    </Button>
                  </CardFooter>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="automation" className="focus-visible:outline-none">
              <div className="grid gap-4 md:grid-cols-2">
                <Card className="bg-card">
                  <CardHeader className="space-y-1">
                    <CardTitle className="text-base">Automated Triggers</CardTitle>
                    <CardDescription>Fire alerts when data thresholds are met</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <AutomationRule
                      icon={<ShieldAlert className="h-4 w-4" aria-hidden="true" />}
                      title="Air Quality Index"
                      description="Send Warning when AQI > 150"
                    />
                    <AutomationRule
                      icon={<Signal className="h-4 w-4" aria-hidden="true" />}
                      title="Seismic Activity"
                      description="Send Critical when magnitude ≥ 5.0 within 50km"
                      defaultEnabled
                    />
                    <AutomationRule
                      icon={<CloudAlert className="h-4 w-4" aria-hidden="true" />}
                      title="Rainfall Rate"
                      description="Send Severe when > 30mm/hr for 15 mins"
                    />
                  </CardContent>
                </Card>

                <Card className="bg-card">
                  <CardHeader className="space-y-1">
                    <CardTitle className="text-base">Threshold Configuration</CardTitle>
                    <CardDescription>Set sensitivity to reduce false alarms</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid gap-2">
                      <Label htmlFor="aqi">AQI threshold</Label>
                      <Input id="aqi" type="number" min={0} className="bg-secondary" defaultValue={150} />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="magnitude">Seismic magnitude</Label>
                      <Input id="magnitude" type="number" step="0.1" min={0} className="bg-secondary" defaultValue={5.0} />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="rain">Rainfall rate (mm/hr)</Label>
                      <Input id="rain" type="number" step="1" min={0} className="bg-secondary" defaultValue={30} />
                    </div>
                  </CardContent>
                  <CardFooter className="justify-end">
                    <Button className="bg-primary text-primary-foreground hover:opacity-90" onClick={() => toast.success("Thresholds saved")}>
                      Save Thresholds
                    </Button>
                  </CardFooter>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="contacts" className="focus-visible:outline-none">
              <div className="grid gap-4 md:grid-cols-2">
                <Card className="bg-card">
                  <CardHeader className="space-y-1">
                    <CardTitle className="text-base">Emergency Contacts</CardTitle>
                    <CardDescription>Manage key responders and roles</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <ContactRow name="J. Patel" role="Incident Cmd" status="Available" showActions />
                    <ContactRow name="M. Chen" role="PIO" status="On duty" showActions />
                    <ContactRow name="A. Gomez" role="Ops" status="Available" showActions />
                    <ContactRow name="S. Ibrahim" role="Logistics" status="Off duty" showActions />
                  </CardContent>
                  <CardFooter className="justify-end">
                    <Button variant="outline" className="bg-secondary hover:bg-secondary/80" onClick={() => toast.message("Add contact")}>
                      Add Contact
                    </Button>
                  </CardFooter>
                </Card>

                <Card className="bg-card">
                  <CardHeader className="space-y-1">
                    <CardTitle className="text-base">Recipient Confirmation</CardTitle>
                    <CardDescription>Who has confirmed receipt</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <ConfirmationRow name="All Subscribers" confirmed={67} total={100} />
                    <ConfirmationRow name="First Responders" confirmed={83} total={100} />
                    <ConfirmationRow name="Local Agencies" confirmed={58} total={100} />
                    <ConfirmationRow name="Hospitals & Clinics" confirmed={71} total={100} />
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="integrations" className="focus-visible:outline-none">
              <div className="grid gap-4 md:grid-cols-2">
                <Card className="bg-card">
                  <CardHeader className="space-y-1">
                    <CardTitle className="text-base">External Warning Systems</CardTitle>
                    <CardDescription>Connect and sync with partner platforms</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <IntegrationRow
                      icon={<Webhook className="h-4 w-4" aria-hidden="true" />}
                      name="CAP Feed (Common Alerting Protocol)"
                      status="Connected"
                    />
                    <IntegrationRow
                      icon={<Siren className="h-4 w-4" aria-hidden="true" />}
                      name="Municipal Siren Network"
                      status="Connected"
                    />
                    <IntegrationRow
                      icon={<MailWarning className="h-4 w-4" aria-hidden="true" />}
                      name="National SMS Gateway"
                      status="Degraded"
                    />
                    <IntegrationRow
                      icon={<CloudAlert className="h-4 w-4" aria-hidden="true" />}
                      name="Weather Data Provider"
                      status="Connected"
                    />
                  </CardContent>
                  <CardFooter className="justify-end">
                    <Button variant="outline" className="bg-secondary hover:bg-secondary/80" onClick={() => toast.message("Sync requested")}>
                      Sync Now
                    </Button>
                  </CardFooter>
                </Card>

                <Card className="bg-card">
                  <CardHeader className="space-y-1">
                    <CardTitle className="text-base">Inbound Data Health</CardTitle>
                    <CardDescription>Throughput and error rate overview</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <HealthRow label="CAP Events/min" value="128" />
                    <HealthRow label="Seismic Signals/min" value="54" />
                    <HealthRow label="Weather Updates/min" value="76" />
                    <HealthRow label="Ingest Error Rate" value="0.8%" tone="text-chart-2" />
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>

          <div className="mt-4 sm:hidden">
            <Button className="w-full bg-primary text-primary-foreground hover:opacity-90" onClick={submitCompose} disabled={saving}>
              {saving ? "Submitting..." : "Send Alert"}
            </Button>
          </div>
        </div>
      </TooltipProvider>
    </section>
  )
}

function ChannelRow({
  icon,
  label,
  description,
  checked,
  onCheckedChange,
}: {
  icon: React.ReactNode
  label: string
  description: string
  checked?: boolean
  onCheckedChange?: (checked: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-secondary px-3 py-2">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-card">
            {icon}
          </span>
          <span className="font-medium">{label}</span>
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground break-words">{description}</p>
      </div>
      <Switch
        aria-label={`${label} channel toggle`}
        checked={checked}
        onCheckedChange={onCheckedChange}
      />
    </div>
  )
}

function EscalationStep({ index, title, role }: { index: number; title: string; role: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 inline-flex h-6 w-6 items-center justify-center rounded-md bg-card text-muted-foreground text-xs">
        {index}
      </span>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <TriangleAlert className="h-4 w-4 text-chart-3" aria-hidden="true" />
          <span className="font-medium">{title}</span>
        </div>
        <p className="text-xs text-muted-foreground mt-0.5">{role}</p>
      </div>
    </div>
  )
}

function ChecklistItem({ label, defaultChecked }: { label: string; defaultChecked?: boolean }) {
  const [checked, setChecked] = React.useState<boolean>(!!defaultChecked)
  return (
    <label className="flex items-start gap-3 rounded-md border border-border/70 bg-secondary p-2">
      <Checkbox checked={checked} onCheckedChange={(v) => setChecked(Boolean(v))} aria-label={label} />
      <span className="min-w-0 text-sm">{label}</span>
    </label>
  )
}

function ContactRow({
  name,
  role,
  status,
  showActions,
}: {
  name: string
  role: string
  status: string
  showActions?: boolean
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-secondary px-3 py-2">
      <div className="flex items-center gap-3 min-w-0">
        <Avatar className="h-8 w-8">
          <AvatarFallback className="bg-card text-foreground">{initials(name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium truncate">{name}</span>
            <Badge variant="outline" className="bg-card text-xs">{role}</Badge>
          </div>
          <p className="text-xs text-muted-foreground">{status}</p>
        </div>
      </div>
      {showActions ? (
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" className="h-8 bg-card hover:bg-card/80" onClick={() => toast.message(`Pinged ${name}`)}>
            Ping
          </Button>
          <Button size="sm" variant="ghost" className="h-8 px-2" onClick={() => toast.message(`Editing ${name}`)}>
            Edit
          </Button>
        </div>
      ) : null}
    </div>
  )
}

function RecipientGroup({ name, count, defaultChecked }: { name: string; count: number; defaultChecked?: boolean }) {
  const [checked, setChecked] = React.useState<boolean>(!!defaultChecked)
  return (
    <div className="flex items-start gap-3 rounded-lg border border-border/70 bg-secondary p-3">
      <Checkbox checked={checked} onCheckedChange={(v) => setChecked(Boolean(v))} aria-label={name} />
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="bg-card">{count.toLocaleString()}</Badge>
          <span className="font-medium">{name}</span>
        </div>
        <p className="text-xs text-muted-foreground">Include this group in distribution</p>
      </div>
    </div>
  )
}

function Metric({ title, value, tone, bar }: { title: string; value: string; tone?: string; bar?: number }) {
  return (
    <div className="rounded-lg border border-border/70 bg-secondary p-3">
      <div className="text-xs text-muted-foreground">{title}</div>
      <div className={["text-lg font-semibold mt-1", tone].filter(Boolean).join(" ")}>{value}</div>
      {typeof bar === "number" ? <Progress value={bar} className="mt-2" /> : null}
    </div>
  )
}

function FeedbackRow({ name, channel, message }: { name: string; channel: string; message: string }) {
  return (
    <div className="flex items-start gap-3 rounded-md border border-border/70 bg-card p-3">
      <Avatar className="h-8 w-8">
        <AvatarFallback className="bg-secondary text-foreground">{initials(name)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="bg-secondary">{channel}</Badge>
          <span className="font-medium">{name}</span>
        </div>
        <p className="text-sm break-words">{message}</p>
      </div>
      <Button size="sm" variant="ghost" className="ml-auto h-8 px-2" onClick={() => toast.message("Marked as reviewed")}>
        Review
      </Button>
    </div>
  )
}

function TimelineItem({
  time,
  title,
  area,
  severity,
  confirmations,
  deliveries,
}: {
  time: string
  title: string
  area: string
  severity: Severity
  confirmations: number
  deliveries: number
}) {
  const meta = SEVERITY_META[severity]
  const Icon = meta.icon
  return (
    <li className="flex items-start gap-4 rounded-lg border border-border/70 bg-secondary p-3">
      <span className={`mt-0.5 inline-flex h-9 w-9 items-center justify-center rounded-md ${meta.tone}`}>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-xs text-muted-foreground">{time}</span>
          <span className="font-medium">{title}</span>
          <span className="text-xs text-muted-foreground">· {area}</span>
          <Badge variant="outline" className="bg-card">{meta.label}</Badge>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <CircleAlert className="h-3.5 w-3.5 text-chart-5" aria-hidden="true" />
            {deliveries}% delivered
          </span>
          <span className="inline-flex items-center gap-1">
            <BadgeAlert className="h-3.5 w-3.5 text-chart-4" aria-hidden="true" />
            {confirmations}% confirmed
          </span>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Button size="sm" variant="outline" className="h-8 bg-card hover:bg-card/80" onClick={() => toast.message("Alert details opened")}>
          Details
        </Button>
        <Button size="sm" className="h-8 bg-primary text-primary-foreground hover:opacity-90" onClick={() => toast.message("Resent alert")}>
          Resend
        </Button>
      </div>
    </li>
  )
}

function AutomationRule({
  icon,
  title,
  description,
  defaultEnabled,
}: {
  icon: React.ReactNode
  title: string
  description: string
  defaultEnabled?: boolean
}) {
  const [enabled, setEnabled] = React.useState<boolean>(!!defaultEnabled)
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-secondary px-3 py-2">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-card">
            {icon}
          </span>
          <span className="font-medium">{title}</span>
        </div>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <Switch
        aria-label={`${title} trigger toggle`}
        checked={enabled}
        onCheckedChange={(v) => {
          setEnabled(v)
          toast.message(`${title} ${v ? "enabled" : "disabled"}`)
        }}
      />
    </div>
  )
}

function IntegrationRow({
  icon,
  name,
  status,
}: {
  icon: React.ReactNode
  name: string
  status: "Connected" | "Degraded" | "Disconnected"
}) {
  const statusTone =
    status === "Connected" ? "text-chart-5" : status === "Degraded" ? "text-chart-2" : "text-muted-foreground"
  const StatusIcon = status === "Connected" ? ShieldAlert : status === "Degraded" ? TriangleAlert : CircleAlert
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-secondary px-3 py-2">
      <div className="flex items-center gap-3 min-w-0">
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-card">{icon}</span>
        <span className="font-medium truncate">{name}</span>
      </div>
      <div className="flex items-center gap-2">
        <StatusIcon className={`h-4 w-4 ${statusTone}`} aria-hidden="true" />
        <span className={["text-sm font-medium", statusTone].join(" ")}>{status}</span>
      </div>
    </div>
  )
}

function HealthRow({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-secondary px-3 py-2">
      <span className="text-sm">{label}</span>
      <span className={["text-sm font-semibold", tone || "text-foreground"].join(" ")}>{value}</span>
    </div>
  )
}

function ConfirmationRow({ name, confirmed, total }: { name: string; confirmed: number; total: number }) {
  const pct = Math.max(0, Math.min(100, Math.round((confirmed / total) * 100)))
  return (
    <div className="rounded-lg border border-border/70 bg-secondary p-3">
      <div className="flex items-center justify-between">
        <span className="font-medium">{name}</span>
        <span className="text-sm text-muted-foreground">{pct}%</span>
      </div>
      <Progress value={pct} className="mt-2" />
    </div>
  )
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/)
  const a = parts[0]?.[0] ?? ""
  const b = parts[1]?.[0] ?? ""
  return (a + b).toUpperCase() || "?"
}