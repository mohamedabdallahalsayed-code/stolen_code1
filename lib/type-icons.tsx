"use client";

import React from "react";
import {
  Sword,
  Scan,
  Monitor,
  FileText,
  Camera,
  Box,
  Sparkles,
  Search,
  BarChart3,
  type LucideIcon,
} from "lucide-react";

export const TYPE_ICONS: Record<string, LucideIcon> = {
  video: Camera,
  physical_object: Box,
  digital_device: Monitor,
  document: FileText,
  weapon: Sword,
  forensic: Scan,
  photo: Camera,
};

export const REVEAL_TYPE_ICONS: Record<string, LucideIcon> = {
  new_evidence: Sparkles,
  dialogue_unlock: Search,
  suspect_stress_delta: BarChart3,
};

export function EvidenceTypeIcon({
  type,
  size = 14,
  className = "",
}: {
  type: string;
  size?: number;
  className?: string;
}) {
  const Icon = TYPE_ICONS[type] || FileText;
  return <Icon size={size} className={className} />;
}
