"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { MapPin, Crosshair, Loader2, ShieldAlert, Waves, Flame, Activity, Gauge } from "lucide-react";
import { cn } from "@/lib/utils";

// Basic hazard types
type HazardType = "flooding" | "storm" | "earthquake" | "wildfire" | "tsunami" | "rip_current" | "storm_surge";

interface Hazard {
  id: string;
  type: HazardType;
  name: string;
  severity: "low" | "medium" | "high";
  distanceKm?: number; // computed relative to query point
}

interface Coords {
  lat: number;
  lng: number;
}

// Simple local gazetteer for demo (avoids external APIs)
const GAZETTEER: Record<string, { name: string; coords: Coords }[]> = {
  delhi: [{ name: "New Delhi, India", coords: { lat: 28.6139, lng: 77.2090 } }],
  mumbai: [{ name: "Mumbai, India", coords: { lat: 19.0760, lng: 72.8777 } }],
  bombay: [{ name: "Mumbai, India", coords: { lat: 19.0760, lng: 72.8777 } }],
  bengaluru: [{ name: "Bengaluru, India", coords: { lat: 12.9716, lng: 77.5946 } }],
  bangalore: [{ name: "Bengaluru, India", coords: { lat: 12.9716, lng: 77.5946 } }],
  kolkata: [{ name: "Kolkata, India", coords: { lat: 22.5726, lng: 88.3639 } }],
  chennai: [{ name: "Chennai, India", coords: { lat: 13.0827, lng: 80.2707 } }],
  hyderabad: [{ name: "Hyderabad, India", coords: { lat: 17.3850, lng: 78.4867 } }],
};

// Seed hazards with approximate coordinates for demo purposes
const HAZARD_SEEDS: Array<{ coords: Coords; hazards: Hazard[] }> = [
  {
    coords: { lat: 19.076, lng: 72.878 },
    hazards: [
      { id: "h1", type: "flooding", name: "Waterlogging near Bandra", severity: "medium" },
      { id: "h2", type: "storm_surge", name: "High tide advisory", severity: "low" },
    ],
  },
  {
    coords: { lat: 12.9716, lng: 77.5946 },
    hazards: [
      { id: "h3", type: "flooding", name: "Localized flooding - MG Road", severity: "high" },
      { id: "h4", type: "storm", name: "Gusty winds advisory", severity: "low" },
    ],
  },
  {
    coords: { lat: 22.5726, lng: 88.3639 },
    hazards: [
      { id: "h5", type: "storm", name: "Heavy rainfall alert", severity: "medium" },
      { id: "h6", type: "rip_current", name: "Riverbank caution", severity: "low" },
    ],
  },
  {
    coords: { lat: 28.6139, lng: 77.209 },
    hazards: [
      { id: "h7", type: "earthquake", name: "Minor aftershocks reported", severity: "low" },
    ],
  },
];

function haversine(a: Coords, b: Coords): number {
  const toRad = (x: number) => (x * Math.PI) / 180;
  const R = 6371; // km
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function iconFor(type: HazardType) {
  switch (type) {
    case "flooding":
    case "storm_surge":
    case "tsunami":
      return Waves;
    case "wildfire":
      return Flame;
    case "earthquake":
      return Activity;
    case "rip_current":
      return Gauge;
    case "storm":
    default:
      return ShieldAlert;
  }
}

export const LocationHazardSearch: React.FC<{ className?: string }> = ({ className }) => {
  const [query, setQuery] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [coords, setCoords] = React.useState<Coords | null>(null);
  const [resolvedName, setResolvedName] = React.useState<string | null>(null);
  const [hazards, setHazards] = React.useState<Hazard[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const resolveByText = async () => {
    setError(null);
    setHazards(null);
    setLoading(true);
    try {
      const key = query.trim().toLowerCase();
      if (!key) {
        setError("Enter a location or use GPS");
        return;
      }
      const candidates = GAZETTEER[key] ?? [];
      const target = candidates[0];
      if (!target) {
        // fuzzy check: try substrings
        const matchKey = Object.keys(GAZETTEER).find((k) => key.includes(k));
        const candidate = matchKey ? GAZETTEER[matchKey][0] : undefined;
        if (!candidate) {
          setResolvedName(query);
          setCoords(null);
          // Show generic hazards when unknown
          setHazards([
            { id: "g1", type: "storm", name: "Monsoon activity watch", severity: "low" },
            { id: "g2", type: "flooding", name: "Urban flooding risk (low areas)", severity: "medium" },
          ]);
          return;
        }
        setResolvedName(candidate.name);
        setCoords(candidate.coords);
        computeNearby(candidate.coords, candidate.name);
        return;
      }
      setResolvedName(target.name);
      setCoords(target.coords);
      computeNearby(target.coords, target.name);
    } finally {
      setLoading(false);
    }
  };

  const useGps = async () => {
    setError(null);
    setHazards(null);
    setLoading(true);
    try {
      if (!("geolocation" in navigator)) {
        setError("GPS not supported by this browser");
        return;
      }
      await new Promise<void>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const c = { lat: pos.coords.latitude, lng: pos.coords.longitude };
            setCoords(c);
            setResolvedName("Your GPS location");
            computeNearby(c, "Your GPS location");
            resolve();
          },
          (err) => {
            setError(err.message || "Could not get GPS location");
            reject(err);
          },
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 10000 }
        );
      });
    } finally {
      setLoading(false);
    }
  };

  const computeNearby = (c: Coords, name: string) => {
    // Collect hazards within ~50km, annotate distances, sort by distance then severity
    const results: Hazard[] = [];
    for (const seed of HAZARD_SEEDS) {
      const d = haversine(c, seed.coords);
      if (d <= 120) {
        for (const hz of seed.hazards) {
          results.push({ ...hz, distanceKm: Math.round(d * 10) / 10 });
        }
      }
    }
    if (results.length === 0) {
      setHazards([
        { id: "n1", type: "storm", name: "No active hazards nearby", severity: "low", distanceKm: 0 },
      ]);
      return;
    }
    const severityRank: Record<Hazard["severity"], number> = { high: 0, medium: 1, low: 2 };
    results.sort((a, b) => (a.distanceKm! - b.distanceKm!) || (severityRank[a.severity] - severityRank[b.severity]));
    setHazards(results);
  };

  return (
    <section className={cn("rounded-lg border border-border bg-card p-4 sm:p-5", className)} aria-label="Location & Hazards Search">
      <div className="flex items-start gap-3 flex-col md:flex-row md:items-center">
        <div className="flex-1 w-full min-w-0">
          <label htmlFor="loc-input" className="block text-sm font-medium text-foreground">Search by location</label>
          <div className="mt-1 flex gap-2">
            <div className="relative flex-1 min-w-0">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" aria-hidden="true" />
              <Input
                id="loc-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. Mumbai, New Delhi, Bengaluru"
                className="pl-9 h-10"
                onKeyDown={(e) => { if (e.key === "Enter") resolveByText(); }}
                aria-label="Location search input"
              />
            </div>
            <Button onClick={resolveByText} className="h-10" disabled={loading}>
              {loading ? <Loader2 className="size-4 animate-spin" /> : "Search"}
            </Button>
            <Button onClick={useGps} variant="outline" className="h-10 gap-2" disabled={loading}>
              <Crosshair className="size-4" /> Use GPS
            </Button>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">We only use your location in-browser to show nearby hazards.</p>
        </div>
      </div>

      <Separator className="my-4 bg-border" />

      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold">Location:</span>
          <Badge variant="secondary" className="bg-secondary text-foreground border-border">
            {resolvedName ?? (coords ? `${coords.lat.toFixed(3)}, ${coords.lng.toFixed(3)}` : "Not set")}
          </Badge>
          {coords && (
            <span className="text-xs text-muted-foreground">({coords.lat.toFixed(2)}, {coords.lng.toFixed(2)})</span>
          )}
        </div>
        {error && (
          <div className="text-xs text-destructive">{error}</div>
        )}
        {hazards && (
          <ul className="mt-2 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {hazards.map((hz) => {
              const Icon = iconFor(hz.type);
              const tone =
                hz.severity === "high" ? "bg-[color:rgb(239_68_68_/_.12)] text-[--color-destructive]" :
                hz.severity === "medium" ? "bg-[color:rgb(255_138_90_/_.12)] text-[--color-brand]" :
                "bg-[color:rgb(198_224_98_/_.12)] text-[--color-intransit]";
              return (
                <li key={hz.id} className={cn("rounded-md border border-border bg-secondary p-3")}> 
                  <div className="flex items-start gap-2">
                    <span className={cn("inline-flex items-center justify-center rounded-md size-8 border border-border", tone)}>
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{hz.name}</p>
                      <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="capitalize">{hz.type.replace("_", " ")}</span>
                        <span>•</span>
                        <span className="capitalize">{hz.severity} severity</span>
                        {typeof hz.distanceKm === "number" && (
                          <>
                            <span>•</span>
                            <span>{hz.distanceKm.toFixed(1)} km away</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {!hazards && !error && (
          <p className="text-xs text-muted-foreground">Enter a location or use GPS to view nearby hazards.</p>
        )}
      </div>
    </section>
  );
};