import React from "react";
import { Fund } from "@/types";
import { FundChartDashboard } from "./FundCharts";

interface FundSummaryChartProps {
  fund: Fund;
}

export function FundSummaryChart({ fund }: FundSummaryChartProps) {
  return <FundChartDashboard fund={fund} />;
}
