"use client";

import React from "react";
import DashboardHeader from "@/components/dashboard-header";
import MetricsOverview, { type MetricsOverviewData } from "@/components/metrics-overview";
import AnalyticsDashboard from "@/components/analytics-dashboard";
import SocialMediaMonitor, { type SocialPost } from "@/components/social-media-monitor";
import AlertSystem from "@/components/alert-system";
import { ReportSubmission } from "@/components/report-submission";
import { LocationHazardSearch } from "@/components/location-hazard-search";
import InteractiveMap, { type Hotspot } from "@/components/interactive-map";
import { NewsAndAdvisories } from "@/components/news-and-advisories";

type NavKey = "overview" | "reports" | "analytics" | "map" | "settings";

export default function Page() {
  const [nav, setNav] = React.useState<NavKey>("overview");
  const [language, setLanguage] = React.useState<string>("en");
  const [notifications, setNotifications] = React.useState<number>(2);
  const [apiOnline, setApiOnline] = React.useState<boolean>(true);
  const [syncStatus, setSyncStatus] = React.useState<"idle" | "syncing" | "ok" | "error">("ok");
  const [lastSync, setLastSync] = React.useState<Date | undefined>(new Date());

  const metricsData: MetricsOverviewData = React.useMemo(
    () => ({
      totalReports: 18452,
      totalReportsChange: 3.2,
      activeThreats: 12,
      activeThreatsChange: -1.4,
      threatLevel: "moderate",
      verifiedIncidents: 624,
      verifiedIncidentsChange: 0.8,
      affectedPopulation: 128430,
      affectedPopulationChange: 1.1,
      systemStatus: "operational",
      processingRatePerMin: 86,
      processingChange: 0.4,
    }),
    []
  );

  const socialPosts: SocialPost[] = React.useMemo(
    () => [
      {
        id: "p1",
        platform: "x",
        author: "Ravi Kumar",
        handle: "ravik",
        timestamp: Date.now() - 1000 * 60 * 5,
        text:
          "Floodwater entered ground floor near MG Road. People moving to upper floors. Need sandbags and pumps.",
        language: "en",
        translatedText: undefined,
        mediaUrl: "https://images.unsplash.com/photo-1520975693415-44e5510a8d5d?q=80&w=400&auto=format&fit=crop",
        location: { name: "Bengaluru - MG Road", lat: 12.974, lng: 77.609 },
        disasterType: "flooding",
        urgency: "high",
        sentiment: -0.45,
        confidence: 0.78,
        verified: false,
        impactSignals: ["infrastructure damage", "evacuation", "waterlogging"],
      },
      {
        id: "p2",
        platform: "instagram",
        author: "Meera",
        timestamp: Date.now() - 1000 * 60 * 34,
        text:
          "Heavy winds last night, a few trees down but roads mostly clear this morning.",
        language: "en",
        mediaUrl:
          "https://images.unsplash.com/photo-1501854140801-50d01698950b?q=80&w=400&auto=format&fit=crop",
        location: { name: "Mumbai - Bandra" },
        disasterType: "storm",
        urgency: "medium",
        sentiment: 0.12,
        confidence: 0.72,
        verified: true,
        impactSignals: ["road obstruction", "power outage"],
      },
      {
        id: "p3",
        platform: "youtube",
        author: "Relief Watch",
        timestamp: Date.now() - 1000 * 60 * 90,
        text:
          "Compilation of neighborhood reports from last 24 hours. Volunteers requested near riverbank.",
        language: "en",
        mediaUrl:
          "https://images.unsplash.com/photo-1512295767273-ac109ac3acfa?q=80&w=400&auto=format&fit=crop",
        location: { name: "Kolkata - Howrah Bridge" },
        disasterType: "flooding",
        urgency: "high",
        sentiment: -0.18,
        confidence: 0.83,
        verified: true,
        impactSignals: ["volunteer requests", "school closure", "shelters"],
      },
      {
        id: "p4",
        platform: "reddit",
        author: "field_ops_bot",
        timestamp: Date.now() - 1000 * 60 * 140,
        text:
          "Seismic sensors detected minor aftershocks. No damage reported yet. Monitoring continues.",
        language: "en",
        mediaUrl:
          "https://images.unsplash.com/photo-1501785888041-af3ef285b470?q=80&w=400&auto=format&fit=crop",
        location: { name: "Dehradun" },
        disasterType: "earthquake",
        urgency: "low",
        sentiment: 0.05,
        confidence: 0.9,
        verified: true,
        impactSignals: ["aftershocks", "monitoring"],
      },
    ],
    []
  );

  // Dummy hotspots for the map (normalized positions 0..1)
  const hotspots: Hotspot[] = React.useMemo(
    () => [
      {
        id: "h1",
        x: 0.62,
        y: 0.48,
        type: "flooding",
        reports: 312,
        sentiment: "negative",
        impact: "high",
        title: "Bengaluru Urban Flooding",
        summary: "Waterlogging across central wards; pumps deployed; traffic diversions in effect.",
        lastUpdated: "12m ago",
      },
      {
        id: "h2",
        x: 0.41,
        y: 0.52,
        type: "storm",
        reports: 128,
        sentiment: "neutral",
        impact: "medium",
        title: "Mumbai Coastal Storm Cells",
        summary: "Short, intense squalls; localized treefall and power flickers reported.",
        lastUpdated: "27m ago",
      },
      {
        id: "h3",
        x: 0.72,
        y: 0.62,
        type: "tsunami",
        reports: 64,
        sentiment: "negative",
        impact: "low",
        title: "Bay Disturbance Watch",
        summary: "Far-off seismic activity being monitored; precautionary coastal watch.",
        lastUpdated: "1h ago",
      },
    ],
    []
  );

  // Dummy data for News & Advisories
  const news = React.useMemo(
    () => [
      { id: "n1", title: "Monsoon surge brings heavy rainfall to coastal districts", source: "Times Network", time: "15m ago", url: "https://news.example.com/monsoon-surge", summary: "IMD warns of continuing downpours over next 24 hours." },
      { id: "n2", title: "Volunteers mobilize pumps in low-lying areas", source: "City Herald", time: "48m ago", summary: "Civic teams coordinate with residents to clear waterlogging." },
    ],
    []
  );
  const alarms = React.useMemo(
    () => [
      { id: "a1", title: "Urban flood alert for central zones", level: "warning", issuer: "City EOC", time: "10m ago", area: "Zone 2, 3", link: "https://alerts.example.gov/flood" },
      { id: "a2", title: "Coastal wind advisory up to 60 km/h", level: "watch", issuer: "IMD", time: "35m ago", area: "Coastal belt" },
      { id: "a3", title: "Evacuation drill guidance for riverbank wards", level: "info", issuer: "DDMA", time: "2h ago" },
    ],
    []
  );
  const guidelines = React.useMemo(
    () => [
      { id: "g1", title: "Household flood readiness checklist", authority: "NDMA", updated: "Aug 2025", link: "https://ndma.gov.in/guidelines/flood-readiness" },
      { id: "g2", title: "Urban stormwater safety protocols", authority: "Municipal Corp.", updated: "Jul 2025" },
    ],
    []
  );

  const handleNavChange = (value: NavKey) => {
    setNav(value);
    if (value === "overview") {
      setNotifications((n) => n); // no-op
    }
  };

  const handleManualRefresh = async () => {
    setSyncStatus("syncing");
    await new Promise((r) => setTimeout(r, 700));
    setLastSync(new Date());
    setSyncStatus("ok");
    setNotifications((n) => Math.max(0, n - 1));
  };

  return (
    <main className="min-h-dvh bg-background text-foreground px-3 sm:px-4 md:px-6 py-3 sm:py-4 space-y-4">
      <DashboardHeader
        navValue={nav}
        onNavChange={handleNavChange}
        notificationsCount={notifications}
        userName="Ops Commander"
        userEmail="ops@sentinel.gov"
        verified
        authStatus="authenticated"
        defaultLanguage={language}
        onLanguageChange={setLanguage}
        apiOnline={apiOnline}
        syncStatus={syncStatus}
        onSearchSelect={() => {
          // Simulate updates to API status when performing a search
          setApiOnline(true);
          setSyncStatus("syncing");
          setTimeout(() => setSyncStatus("ok"), 600);
        }}
      />

      {nav === "overview" && (
        <div className="space-y-4">
          <MetricsOverview
            data={metricsData}
            live
            onViewReports={() => setNav("reports")}
            onOpenThreats={() => setNav("analytics")}
            onVerifyIncident={() => setNav("reports")}
            onManagePopulation={() => setNav("analytics")}
            onSystemSettings={() => setNav("settings")}
          />

          <LocationHazardSearch />

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            {/* Interactive Map with dummy data */}
            <InteractiveMap className="xl:col-span-2" hotspots={hotspots} initialZoom={1} />

            <SocialMediaMonitor
              posts={socialPosts}
              lastSync={lastSync}
              onRefresh={handleManualRefresh}
              autoRefreshInterval={0}
              className="self-start"
            />
          </div>

          <NewsAndAdvisories news={news} alarms={alarms} guidelines={guidelines} />

          <AnalyticsDashboard />
        </div>
      )}

      {nav === "analytics" && (
        <div className="space-y-4">
          <AnalyticsDashboard />
        </div>
      )}

      {nav === "reports" && (
        <div className="rounded-lg border border-border bg-card p-6 space-y-4">
          <div>
            <h3 className="text-base sm:text-lg font-semibold">Submit a Disaster Report</h3>
            <p className="text-xs text-muted-foreground mt-1">Provide details and upload photos/videos/audio or PDFs as evidence.</p>
          </div>
          <ReportSubmission />
        </div>
      )}

      {nav === "map" && (
        <div className="space-y-4">
          <InteractiveMap hotspots={hotspots} initialZoom={1.1} />
        </div>
      )}

      {nav === "settings" && (
        <div className="space-y-4">
          <AlertSystem />
        </div>
      )}
    </main>
  );
}