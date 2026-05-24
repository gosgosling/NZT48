import "server-only";
import { createElement, type ReactElement } from "react";
import { renderToBuffer, type DocumentProps } from "@react-pdf/renderer";
import type { PeriodType } from "../kpi/periods";
import { buildReportPayload, type ReportPayload } from "./report-data";
import { WeeklyReportDoc } from "./weekly";
import { MonthlyReportDoc } from "./monthly";
import { QuarterlyReportDoc } from "./quarterly";
import { AnnualReportDoc } from "./annual";
import { ensureFontsRegistered } from "./fonts";

export async function renderReportPdf(
  type: PeriodType,
  ref: Date = new Date(),
): Promise<{ buffer: Buffer; payload: ReportPayload }> {
  ensureFontsRegistered();
  const payload = buildReportPayload(type, ref);
  let element;
  switch (type) {
    case "weekly":
      element = createElement(WeeklyReportDoc, { data: payload });
      break;
    case "monthly":
      element = createElement(MonthlyReportDoc, { data: payload });
      break;
    case "quarterly":
      element = createElement(QuarterlyReportDoc, { data: payload });
      break;
    case "annual":
      element = createElement(AnnualReportDoc, { data: payload });
      break;
  }
  const buffer = await renderToBuffer(
    element as ReactElement<DocumentProps>,
  );
  return { buffer, payload };
}
