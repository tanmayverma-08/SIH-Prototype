"use client"

import React from "react"
import { LayoutDashboard, BadgeAlert, BadgeCheck, CircleUser, WifiHigh, FolderSync, ShieldOff } from "lucide-react"
import { cn } from "@/lib/utils"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { toast } from "sonner"

type NavKey = "overview" | "reports" | "analytics" | "map" | "settings"
type SyncStatus = "idle" | "syncing" | "ok" | "error"
type AuthStatus = "authenticated" | "guest" | "expired"

interface SearchOption {
  id: string
  label: string
  type: "location" | "incident"
  keywords?: string[]
}

interface DashboardHeaderProps {
  className?: string
  style?: React.CSSProperties
  navValue?: NavKey
  onNavChange?: (value: NavKey) => void
  notificationsCount?: number
  userName?: string
  userEmail?: string
  verified?: boolean
  authStatus?: AuthStatus
  onSignOut?: () => void
  onManageAccount?: () => void
  onLanguageChange?: (lang: string) => void
  defaultLanguage?: string
  apiOnline?: boolean
  syncStatus?: SyncStatus
  onSearchSelect?: (option: SearchOption) => void
  searchPlaceholder?: string
  languages?: { value: string; label: string }[]
}

const DEFAULT_LANGUAGES = [
  { value: "en", label: "English" },
  { value: "hi", label: "हिन्दी" },
  { value: "bn", label: "বাংলা" },
  { value: "ta", label: "தமிழ்" },
  { value: "te", label: "తెలుగు" },
]

const DEFAULT_OPTIONS: SearchOption[] = [
  { id: "loc-nd", label: "New Delhi, India", type: "location", keywords: ["delhi", "ndls", "india"] },
  { id: "loc-mum", label: "Mumbai, India", type: "location", keywords: ["mumbai", "bombay", "mh"] },
  { id: "loc-blr", label: "Bengaluru, India", type: "location", keywords: ["bangalore", "blr", "ka"] },
  { id: "inc-flood", label: "Flooding", type: "incident", keywords: ["water", "rain", "river"] },
  { id: "inc-fire", label: "Wildfire", type: "incident", keywords: ["fire", "forest", "smoke"] },
  { id: "inc-quake", label: "Earthquake", type: "incident", keywords: ["quake", "seismic", "aftershock"] },
]

function useDebouncedValue<T>(value: T, delay = 150) {
  const [debounced, setDebounced] = React.useState(value)
  React.useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(id)
  }, [value, delay])
  return debounced
}

function StatusPill({
  icon: Icon,
  label,
  tone,
  pulse = false,
}: {
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>
  label: string
  tone: "success" | "warn" | "error" | "muted" | "brand"
  pulse?: boolean
}) {
  const tones: Record<typeof tone, string> = {
    success: "text-[--color-success] bg-[color:rgb(34_197_94_/_.12)]",
    warn: "text-[--color-intransit] bg-[color:rgb(198_224_98_/_.12)]",
    error: "text-[--color-destructive] bg-[color:rgb(239_68_68_/_.12)]",
    muted: "text-[--color-muted-foreground] bg-[color:rgb(145_151_159_/_.12)]",
    brand: "text-[--color-brand] bg-[color:rgb(255_138_90_/_.12)]",
  }
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium",
        "border border-[--color-border]",
        tones[tone],
      )}
      aria-live="polite"
    >
      <Icon className={cn("size-3.5", pulse && "animate-pulse")} aria-hidden="true" />
      <span className="min-w-0 truncate">{label}</span>
    </span>
  )
}

function SearchAutocomplete({
  options = DEFAULT_OPTIONS,
  placeholder = "Search locations, incidents…",
  onSelect,
}: {
  options?: SearchOption[]
  placeholder?: string
  onSelect?: (option: SearchOption) => void
}) {
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const debounced = useDebouncedValue(query, 120)
  const inputRef = React.useRef<HTMLInputElement>(null)

  const filtered = React.useMemo(() => {
    const q = debounced.trim().toLowerCase()
    if (!q) return options
    return options.filter((o) => {
      const hay = [o.label, ...(o.keywords || [])].join(" ").toLowerCase()
      return hay.includes(q)
    })
  }, [debounced, options])

  const handleSelect = (value: string) => {
    const hit = options.find((o) => o.id === value)
    if (hit) {
      onSelect?.(hit)
      toast.success(`Searching: ${hit.label}`, { description: hit.type === "location" ? "Centering map and loading signals" : "Filtering incidents and analytics" })
      setOpen(false)
      setQuery("")
      // Refocus input for rapid workflows
      requestAnimationFrame(() => {
        inputRef.current?.focus()
      })
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild aria-label="Open search">
        <div className="relative w-full min-w-0">
          <Input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setOpen(true)}
            placeholder={placeholder}
            className={cn(
              "w-full bg-[--color-card] text-[--foreground] placeholder:text-[--color-muted-foreground]",
              "border border-[--color-input] focus-visible:ring-1 focus-visible:ring-[--ring]",
              "pr-3 pl-9 h-10 rounded-md",
            )}
            aria-autocomplete="list"
            role="combobox"
            aria-expanded={open}
            aria-controls="search-command-list"
          />
          <LayoutDashboard className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[--color-muted-foreground]" aria-hidden="true" />
        </div>
      </PopoverTrigger>
      <PopoverContent
        className="p-0 w-[min(36rem,90vw)] bg-[--popover] border border-[--border] shadow-lg rounded-lg"
        align="start"
        sideOffset={8}
      >
        <Command shouldFilter={false}>
          <CommandInput
            value={query}
            onValueChange={setQuery}
            placeholder="Type to filter…"
            autoFocus
          />
          <CommandList id="search-command-list">
            <CommandEmpty>No results found.</CommandEmpty>
            <CommandGroup heading="Results">
              {filtered.map((opt) => (
                <CommandItem
                  key={opt.id}
                  value={opt.id}
                  onSelect={handleSelect}
                  className="flex items-center gap-2"
                >
                  <span
                    className={cn(
                      "inline-flex h-5 items-center rounded px-1.5 text-[10px] font-semibold",
                      opt.type === "location"
                        ? "bg-[color:rgb(198_224_98_/_.12)] text-[--color-intransit]"
                        : "bg-[color:rgb(255_138_90_/_.12)] text-[--color-brand]",
                    )}
                  >
                    {opt.type === "location" ? "LOC" : "INC"}
                  </span>
                  <span className="min-w-0 truncate text-sm">{opt.label}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

export default function DashboardHeader({
  className,
  style,
  navValue = "overview",
  onNavChange,
  notificationsCount = 0,
  userName = "Guest User",
  userEmail,
  verified = false,
  authStatus = "guest",
  onSignOut,
  onManageAccount,
  onLanguageChange,
  defaultLanguage,
  apiOnline = true,
  syncStatus = "ok",
  onSearchSelect,
  searchPlaceholder,
  languages = DEFAULT_LANGUAGES,
}: DashboardHeaderProps) {
  const initials = React.useMemo(() => {
    const parts = userName.trim().split(" ").filter(Boolean)
    const chars = parts.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "")
    return chars.join("") || "U"
  }, [userName])

  const navItems: { key: NavKey; label: string }[] = [
    { key: "overview", label: "Overview" },
    { key: "reports", label: "Reports" },
    { key: "analytics", label: "Analytics" },
    { key: "map", label: "Map View" },
    { key: "settings", label: "Settings" },
  ]

  const handleNavChange = (val: string) => {
    const key = val as NavKey
    onNavChange?.(key)
  }

  const statusTone = apiOnline ? "success" : "error"
  const statusLabel = apiOnline ? "API Online" : "API Offline"

  let syncTone: "success" | "warn" | "muted" | "error" | "brand" = "muted"
  let syncLabel = "Idle"
  let syncPulse = false
  if (syncStatus === "syncing") {
    syncTone = "brand"
    syncLabel = "Syncing"
    syncPulse = true
  } else if (syncStatus === "ok") {
    syncTone = "success"
    syncLabel = "Synced"
  } else if (syncStatus === "error") {
    syncTone = "error"
    syncLabel = "Sync Error"
  }

  const notifTone = notificationsCount > 0 ? "brand" : "muted"
  const notifLabel = notificationsCount > 0 ? `${notificationsCount} Alerts` : "No Alerts"

  return (
    <header
      className={cn(
        "w-full max-w-full bg-[--color-card] text-[--foreground] rounded-md border border-[--color-border]",
        "px-3 sm:px-4 md:px-5 py-2.5 sm:py-3",
        className,
      )}
      style={style}
      role="banner"
    >
      <div className="flex w-full items-center gap-2 sm:gap-3 md:gap-4 min-w-0">
        {/* Brand */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-[--color-surface-2] border border-[--color-border]">
            <LayoutDashboard className="size-5 text-[--color-brand]" aria-hidden="true" />
          </span>
          <div className="hidden sm:flex flex-col leading-tight">
            <span className="text-sm sm:text-base font-semibold tracking-tight text-[--foreground]">
              Sentinel Response
            </span>
            <span className="text-[10px] sm:text-xs text-[--color-muted-foreground]">
              Disaster Monitoring & Early Warning
            </span>
          </div>
        </div>

        {/* Divider */}
        <Separator orientation="vertical" className="mx-1 hidden md:block h-8 bg-[--color-border]" />

        {/* Navigation Tabs */}
        <div className="hidden md:flex min-w-0">
          <Tabs value={navValue} onValueChange={handleNavChange}>
            <TabsList className="h-9 bg-[--color-secondary] border border-[--color-border]">
              {navItems.map((item) => (
                <TabsTrigger
                  key={item.key}
                  value={item.key}
                  className={cn(
                    "data-[state=active]:bg-[--color-popover] data-[state=active]:text-[--foreground]",
                    "rounded-md px-3 py-1 text-sm font-medium",
                  )}
                  aria-label={item.label}
                >
                  <span className="min-w-0 truncate">{item.label}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        {/* Search */}
        <div className="flex-1 min-w-0">
          <SearchAutocomplete
            onSelect={(opt) => onSearchSelect?.(opt)}
            placeholder={searchPlaceholder || "Search locations, incidents…"}
          />
        </div>

        {/* Right cluster */}
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          {/* System status */}
          <div className="hidden lg:flex items-center gap-1.5">
            <StatusPill icon={WifiHigh} label={statusLabel} tone={statusTone as any} pulse={!apiOnline} />
            <StatusPill icon={FolderSync} label={syncLabel} tone={syncTone} pulse={syncPulse} />
          </div>

          {/* Notifications */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "relative h-9 px-3 rounded-md bg-[--color-secondary] border-[--color-border] text-[--foreground]",
                  "hover:bg-[--color-popover] hover:text-[--foreground]",
                )}
                aria-label="Notifications"
              >
                <BadgeAlert className="size-4" aria-hidden="true" />
                {notificationsCount > 0 && (
                  <span
                    className="absolute -top-1 -right-1 rounded-full bg-[--color-brand] text-[--primary-foreground] text-[10px] px-1.5 py-0.5 font-semibold border border-[--color-border]"
                    aria-label={`${notificationsCount} new alerts`}
                  >
                    {notificationsCount}
                  </span>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72 bg-[--popover] border-[--border]">
              <DropdownMenuLabel>Notifications</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                {notificationsCount > 0 ? (
                  <>
                    <DropdownMenuItem className="flex items-start gap-2">
                      <BadgeAlert className="mt-0.5 size-4 text-[--color-brand]" />
                      <div className="min-w-0">
                        <p className="text-sm text-[--foreground] truncate">New incident spike detected</p>
                        <small className="text-xs">Analytics flagged unusual activity near Mumbai</small>
                      </div>
                    </DropdownMenuItem>
                    <DropdownMenuItem className="flex items-start gap-2">
                      <BadgeAlert className="mt-0.5 size-4 text-[--color-brand]" />
                      <div className="min-w-0">
                        <p className="text-sm text-[--foreground] truncate">Data sync completed</p>
                        <small className="text-xs">All streams are up-to-date</small>
                      </div>
                    </DropdownMenuItem>
                  </>
                ) : (
                  <DropdownMenuItem className="text-sm text-[--color-muted-foreground]">No new alerts</DropdownMenuItem>
                )}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Language selector */}
          <Select
            defaultValue={defaultLanguage}
            onValueChange={(val) => onLanguageChange?.(val)}
          >
            <SelectTrigger
              className="w-[4.75rem] h-9 bg-[--color-secondary] border-[--color-border] text-[--foreground] hover:bg-[--color-popover]"
              aria-label="Language"
            >
              <SelectValue placeholder="EN" />
            </SelectTrigger>
            <SelectContent className="bg-[--popover] border-[--border]">
              {languages.map((l) => (
                <SelectItem key={l.value} value={l.value}>
                  {l.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Profile */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className={cn(
                  "h-9 px-2 sm:px-3 rounded-md bg-[--color-secondary] border border-[--color-border]",
                  "hover:bg-[--color-popover] text-[--foreground]",
                )}
                aria-label="Account menu"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Avatar className="size-6 border border-[--color-border]">
                    <AvatarFallback className="bg-[--color-muted] text-[--foreground] text-xs">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="hidden sm:flex flex-col text-left leading-tight min-w-0">
                    <span className="text-xs font-semibold truncate">{userName}</span>
                    <span className="flex items-center gap-1">
                      {verified ? (
                        <Badge variant="secondary" className="h-5 px-1.5 gap-1 bg-[color:rgb(34_197_94_/_.12)] text-[--color-success] border-[--color-border]">
                          <BadgeCheck className="size-3" /> Verified
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="h-5 px-1.5 gap-1 bg-[color:rgb(239_68_68_/_.12)] text-[--color-destructive] border-[--color-border]">
                          <ShieldOff className="size-3" /> Unverified
                        </Badge>
                      )}
                    </span>
                  </div>
                  <CircleUser className="size-4 text-[--color-muted-foreground] sm:hidden" aria-hidden="true" />
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72 bg-[--popover] border-[--border]">
              <DropdownMenuLabel>Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <div className="px-2 py-2">
                <div className="flex items-center gap-3">
                  <Avatar className="size-9 border border-[--color-border]">
                    <AvatarFallback className="bg-[--color-muted] text-[--foreground] text-sm">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[--foreground] truncate">{userName}</p>
                    {userEmail && <small className="text-xs text-[--color-muted-foreground] truncate">{userEmail}</small>}
                    <div className="mt-1">
                      {authStatus === "authenticated" ? (
                        <StatusPill icon={BadgeCheck} label="Authenticated" tone="success" />
                      ) : authStatus === "expired" ? (
                        <StatusPill icon={ShieldOff} label="Session expired" tone="error" />
                      ) : (
                        <StatusPill icon={CircleUser} label="Guest" tone="muted" />
                      )}
                    </div>
                  </div>
                </div>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem onSelect={(e) => { e.preventDefault(); onManageAccount?.(); }}>
                  Manage account
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={(e) => { e.preventDefault(); toast.info("Blockchain/Aadhaar verification"); }}>
                  Verification
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={(e) => {
                  e.preventDefault()
                  if (onSignOut) {
                    onSignOut()
                  } else {
                    toast.message("Signed out")
                  }
                }}
              >
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}