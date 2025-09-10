"use client";

import React from "react";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Newspaper, Megaphone, ShieldAlert, ExternalLink } from "lucide-react";

interface NewsItem {
  id: string;
  title: string;
  source: string;
  time: string;
  url?: string;
  summary?: string;
}

interface AlarmItem {
  id: string;
  title: string;
  level: "info" | "watch" | "warning" | "emergency";
  issuer: string;
  time: string;
  area?: string;
  link?: string;
}

interface GuidelineItem {
  id: string;
  title: string;
  authority: string;
  updated: string;
  link?: string;
}

export interface NewsAndAdvisoriesProps {
  className?: string;
  news: NewsItem[];
  alarms: AlarmItem[];
  guidelines: GuidelineItem[];
}

export const NewsAndAdvisories = ({ className, news, alarms, guidelines }: NewsAndAdvisoriesProps) => {
  const levelClasses = (level: AlarmItem["level"]) => {
    switch (level) {
      case "info":
        return "bg-secondary text-secondary-foreground";
      case "watch":
        return "bg-chart-4/20 text-chart-4";
      case "warning":
        return "bg-chart-2/20 text-chart-2";
      case "emergency":
        return "bg-destructive text-destructive-foreground";
      default:
        return "bg-secondary text-secondary-foreground";
    }
  };

  const renderLinkOrText = (
    title: string,
    url: string | undefined,
    className?: string
  ) => {
    if (url) {
      return (
        <a
          href={url}
          target="_blank"
          rel="noreferrer noopener"
          className={`hover:underline ${className}`}
        >
          {title}
          <ExternalLink className="w-3 h-3 inline-block ml-1 opacity-70" />
        </a>
      );
    }
    return <span className={className}>{title}</span>;
  };

  return (
    <div
      className={`rounded-lg border bg-card p-4 sm:p-6 ${className ?? ""}`}
      role="region"
      aria-label="News and Advisories"
    >
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-foreground">News & Advisories</h2>
        <p className="text-xs text-muted-foreground">Live updates</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Related News */}
        <section aria-labelledby="news-heading">
          <div className="flex items-center gap-2 mb-3">
            <Newspaper className="w-4 h-4 text-muted-foreground" />
            <h3 id="news-heading" className="text-sm font-medium text-foreground">
              Related News
            </h3>
          </div>
          {news.length === 0 ? (
            <p className="text-sm text-muted-foreground">No items</p>
          ) : (
            <ul className="space-y-3">
              {news.map((item) => (
                <li key={item.id} className="text-xs text-muted-foreground">
                  <div className="mb-1">
                    {renderLinkOrText(item.title, item.url, "text-foreground font-medium")}
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span>{item.source}</span>
                    {item.summary && (
                      <>
                        <Separator className="w-px h-2 bg-muted-foreground/30" />
                        <span className="max-w-full truncate">{item.summary}</span>
                      </>
                    )}
                    <Separator className="w-px h-2 bg-muted-foreground/30" />
                    <span>{item.time}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Government Alarms */}
        <section aria-labelledby="alarms-heading">
          <div className="flex items-center gap-2 mb-3">
            <Megaphone className="w-4 h-4 text-muted-foreground" />
            <h3 id="alarms-heading" className="text-sm font-medium text-foreground">
              Government Alarms
            </h3>
          </div>
          {alarms.length === 0 ? (
            <p className="text-sm text-muted-foreground">No items</p>
          ) : (
            <ul className="space-y-3">
              {alarms.map((item) => (
                <li key={item.id} className="text-xs text-muted-foreground">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge className={`text-[10px] px-2 py-0 h-4 ${levelClasses(item.level)}`}>
                      {item.level.toUpperCase()}
                    </Badge>
                    {renderLinkOrText(item.title, item.link, "text-foreground font-medium")}
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span>{item.issuer}</span>
                    {item.area && (
                      <>
                        <Separator className="w-px h-2 bg-muted-foreground/30" />
                        <span>{item.area}</span>
                      </>
                    )}
                    <Separator className="w-px h-2 bg-muted-foreground/30" />
                    <span>{item.time}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Guidelines */}
        <section aria-labelledby="guidelines-heading">
          <div className="flex items-center gap-2 mb-3">
            <ShieldAlert className="w-4 h-4 text-muted-foreground" />
            <h3 id="guidelines-heading" className="text-sm font-medium text-foreground">
              Guidelines
            </h3>
          </div>
          {guidelines.length === 0 ? (
            <p className="text-sm text-muted-foreground">No items</p>
          ) : (
            <ul className="space-y-3">
              {guidelines.map((item) => (
                <li key={item.id} className="text-xs text-muted-foreground">
                  <div className="mb-1">
                    {renderLinkOrText(
                      item.title,
                      item.link,
                      "text-foreground font-medium"
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span>{item.authority}</span>
                    <Separator className="w-px h-2 bg-muted-foreground/30" />
                    <span>Updated {item.updated}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};