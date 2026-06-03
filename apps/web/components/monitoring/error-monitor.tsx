"use client";

import { useEffect } from "react";

import { registerWindowErrorMonitoring } from "@/lib/error-monitoring";

export function ErrorMonitor() {
  useEffect(() => registerWindowErrorMonitoring(), []);
  return null;
}
