import type { Severity } from "@/lib/types";

export interface ScenarioAlarm {
  site_id: string;
  severity: Severity;
  alarm_type: string;
  managed_object: string;
  detail: string;
}

export interface Scenario {
  key: string;
  title: string;
  summary: string;
  alarms: ScenarioAlarm[];
}

/** The three faults the Simulate panel raises — each a burst the way the element managers send it. */
export const SCENARIOS: Scenario[] = [
  {
    key: "fibre-cut",
    title: "Fibre cut on an aggregation ring",
    summary: "Banjara Hills hub loses its ring; five sites drop, one of them a hospital zone.",
    alarms: [
      { site_id: "HYD-HUB-01", severity: "Critical", alarm_type: "LOS", managed_object: "PORT 1/1/4 ring east",
        detail: "LOS (loss of signal) on port 1/1/4, ring east" },
      { site_id: "HYD-101", severity: "Critical", alarm_type: "S1 link down", managed_object: "eNB S1-U", detail: "S1 link down" },
      { site_id: "HYD-102", severity: "Critical", alarm_type: "S1 link down", managed_object: "eNB S1-U", detail: "S1 link down" },
      { site_id: "HYD-103", severity: "Critical", alarm_type: "S1 link down", managed_object: "eNB S1-U", detail: "S1 link down" },
      { site_id: "HYD-104", severity: "Critical", alarm_type: "S1 link down", managed_object: "eNB S1-U", detail: "S1 link down" },
      { site_id: "HYD-105", severity: "Critical", alarm_type: "S1 link down", managed_object: "eNB S1-U", detail: "S1 link down" },
      { site_id: "HYD-HUB-01", severity: "Major", alarm_type: "Protection", managed_object: "PORT 1/1/4 ring east",
        detail: "Ring protection not engaged on port 1/1/4" },
    ],
  },
  {
    key: "mains-failure",
    title: "Mains failure at a hub",
    summary: "Secunderabad hub drops to battery; three sites behind it are at risk.",
    alarms: [
      { site_id: "HYD-HUB-02", severity: "Major", alarm_type: "Mains failure", managed_object: "PSU", detail: "Mains failure" },
      { site_id: "HYD-HUB-02", severity: "Major", alarm_type: "On battery", managed_object: "Rectifier", detail: "Rectifier on battery" },
      { site_id: "HYD-HUB-02", severity: "Minor", alarm_type: "Battery discharge", managed_object: "Battery string 1",
        detail: "Battery discharge, 78% remaining" },
      { site_id: "HYD-HUB-02", severity: "Major", alarm_type: "Low battery", managed_object: "Battery string 1",
        detail: "Low battery voltage warning" },
    ],
  },
  {
    key: "radio-fault",
    title: "Radio fault at one site",
    summary: "One sector at Malkajgiri degrades; the rest of the network is clean.",
    alarms: [
      { site_id: "HYD-203", severity: "Major", alarm_type: "VSWR high", managed_object: "Sector 2 RRU",
        detail: "VSWR high (2.7) on sector 2" },
      { site_id: "HYD-203", severity: "Major", alarm_type: "Cell unavailable", managed_object: "Sector 2 cell",
        detail: "Cell unavailable, sector 2" },
    ],
  },
];
