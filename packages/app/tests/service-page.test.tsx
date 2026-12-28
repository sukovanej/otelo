import { captureArtifact } from "@solidjs/diagnostics";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";

import type { Service, SpanGroups } from "@otelo/api";
import { createDeferred, createHeldAnswers, expectNoReactivityMistakes } from "@otelo/testing";

import { createFakeApi } from "./fake-api";
import {
  toEmptyMetricSeries,
  toLogGroups,
  toRouteGroup,
  toService,
  toSpanGroups,
  toTraces,
} from "./fixtures";
import { mountApp } from "./mount";

const EMPTY_SECTIONS = {
  getSpanGroups: () => Promise.resolve(toSpanGroups([])),
  getTraces: () => Promise.resolve(toTraces([])),
  getLogGroups: () => Promise.resolve(toLogGroups([])),
  getMetricSeries: (name: string) => Promise.resolve(toEmptyMetricSeries(name)),
};

test("a service page shows a skeleton of its charts while the other sections show their answers", async () => {
  const service = createDeferred<Service>();
  const api = createFakeApi({ ...EMPTY_SECTIONS, getService: () => service.promise });
  const skeletons = page.getByRole("status", { name: "Loading" });

  const { artifact } = await captureArtifact(async () => {
    mountApp(api, "/services/api");
    await expect.element(page.getByText("No trace of api failed in this range.")).toBeVisible();
    await expect.element(page.getByRole("heading", { name: "CPU and memory" })).toBeVisible();
    await expect.poll(() => skeletons.elements().length).toBe(4);

    service.resolve(toService("api"));
    await expect.poll(() => skeletons.elements().length).toBe(0);
    await expect.element(page.getByRole("heading", { name: "Latency" })).toBeVisible();
  });

  expectNoReactivityMistakes(artifact);
});

test("a service page shows the routes of a new range while its charts load", async () => {
  const service = createHeldAnswers(toService("api"));
  const routes = createHeldAnswers<SpanGroups>(toSpanGroups([toRouteGroup("GET", "/orders")]));
  const api = createFakeApi({
    ...EMPTY_SECTIONS,
    getService: (_name, _query, signal) => service.answer(signal),
    getSpanGroups: (query, signal) =>
      query.by?.includes("http.route") ? routes.answer(signal) : Promise.resolve(toSpanGroups([])),
  });

  const { artifact } = await captureArtifact(async () => {
    mountApp(api, "/services/api");
    await expect.element(page.getByRole("row", { name: /\/orders/ })).toBeInTheDocument();
    await userEvent.click(page.getByRole("button", { name: /^Earlier by/ }));
    await expect.poll(() => routes.held.length).toBe(1);

    routes.releaseAll(toSpanGroups([toRouteGroup("GET", "/refunds")]));
    await expect.element(page.getByRole("row", { name: /\/refunds/ })).toBeInTheDocument();
    await expect.poll(() => isPanelLoading("Latency")).toBe(true);

    service.releaseAll(toService("api"));
    await expect.poll(() => isPanelLoading("Latency")).toBe(false);
  });

  expectNoReactivityMistakes(artifact);
});

test("a service page keeps its other sections when its summary fails for a new range", async () => {
  const service = createHeldAnswers(toService("api"));
  const api = createFakeApi({
    ...EMPTY_SECTIONS,
    getService: (_name, _query, signal) => service.answer(signal),
    getSpanGroups: (query) =>
      Promise.resolve(
        toSpanGroups(query.by?.includes("http.route") ? [toRouteGroup("GET", "/orders")] : []),
      ),
  });
  const routeRow = page.getByRole("row", { name: /\/orders/ });
  const latencyHeading = page.getByRole("heading", { name: "Latency", exact: true });

  const { artifact } = await captureArtifact(async () => {
    mountApp(api, "/services/api");
    await expect.element(routeRow).toBeInTheDocument();
    await expect.element(latencyHeading).toBeInTheDocument();

    await userEvent.click(page.getByRole("button", { name: /^Earlier by/ }));
    await expect.poll(() => service.held.length).toBe(1);
    service.held[0]?.reject(new Error("The daemon is busy"));
    await expect.element(page.getByText("The daemon is busy")).toBeInTheDocument();
    await expect.element(latencyHeading).not.toBeInTheDocument();
    await expect.element(routeRow).toBeInTheDocument();
    await expect.element(page.getByRole("heading", { name: "Failed traces" })).toBeInTheDocument();

    await userEvent.click(page.getByRole("button", { name: /^Earlier by/ }));
    await expect.poll(() => service.held.length).toBe(2);
    service.releaseAll(toService("api"));
    await expect.element(latencyHeading).toBeInTheDocument();
    await expect.element(page.getByText("The daemon is busy")).not.toBeInTheDocument();
  });

  expectNoReactivityMistakes(artifact);
});

function isPanelLoading(title: string): boolean {
  const heading = page.getByRole("heading", { name: title, exact: true }).element();
  return heading.closest("section")?.getAttribute("aria-busy") === "true";
}
