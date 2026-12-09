import { useEffect, useMemo, useState } from "react";
import { BOARD_SIZE, MM_PER_INCH, markerStyle, parseSavedCustomScenarios } from "./common";
import { loadScenarioFiles } from "./scenarios";
import { getDeploymentImage } from "./deployments";
import "./Printer.css";

function displayValue(value) {
  if (!value) return "Unspecified";
  const labels = {
    baseline: "Baseline",
    cornerEdge: "Corner Edge",
    cornerSquare: "Corner Square",
    open: "Open",
    hidden: "Hidden",
    nominated: "Nominated",
  };
  return labels[value] ?? value;
}

function formatRule(originalRule) {
  const rule = typeof originalRule === "string"
    ? { rule: originalRule }
    : originalRule ?? {};

  switch (rule.rule) {
    case "decreasing":
      return "Decreasing";
    case "Reset Scenario Points":
      return `Reset Scenario Points${rule.turns?.length ? ` on turns ${rule.turns.join(", ")}` : ""}`;
    case "Reset Alignment":
      return `Reset Alignment${rule.turns?.length ? ` on turns ${rule.turns.join(", ")}` : ""}`;
    case "special":
      return [rule.description, rule.value ? `Value: ${rule.value}` : ""]
        .filter(Boolean)
        .join(" — ") || "Special";
    default:
      return rule.rule ?? "Rule";
  }
}

function ScenarioCard({
  scenario,
  id,
  printFriendly,
  gridOn,
  measurementsOn,
  deploymentType,
}) {
  const title = scenario.title ?? id;
  const format = scenario.format ?? {};
  const lengthConfig = format.length;
  const length = lengthConfig
    ? `${displayValue(lengthConfig.mode)} (${lengthConfig.turns})`
    : "Not specified";
  const deployment = deploymentType ?? format.deployment;
  const interactions = scenario.interactions ?? [];
  const objectives = scenario.objectives ?? [];
  const zones = scenario.zones ?? [];

  const objectiveBase = printFriendly
    ? `/images/objectives/print-friendly`
    : `/images/objectives`;

  const zoneBase = printFriendly
    ? `/images/zones/print-friendly`
    : `/images/zones`;

  const deploymentImage = getDeploymentImage(deployment, format);

  return (
    <article className="print-scenario">
      <header className="print-scenario-header">
        <h2>{title}</h2>
      </header>

      <div className="print-scenario-layout">
        <div
          className={`print-board${printFriendly ? " print-friendly" : ""}${measurementsOn ? " with-measurements" : ""}`}
          role="img"
          aria-label={`${title} board layout${measurementsOn ? " with measurements" : ""}${gridOn ? " with grid" : ""}`}
        >
          {printFriendly ? "" : (
            <img
              className="battlefield"
              src="/images/battlefield.webp"
              alt=""
              aria-hidden="true"
            />
          )}

          {gridOn && (
            <img
              className="battlefield-grid"
              src="/images/battlefield-grid.svg"
              alt=""
              aria-hidden="true"
            />
          )}

          {deploymentImage && (
            <img
              className={`deployment-overlay${printFriendly ? " print-friendly" : ""}`}
              src={deploymentImage}
              alt=""
              aria-hidden="true"
            />
          )}

          {objectives.map((marker, index) => (
            <div
              className="print-marker-wrap objective"
              key={`objective-${index}`}
              style={markerStyle(marker, 50 / MM_PER_INCH, true)}
            >
              <img
                className={`marker objective ${marker.alignment}`}
                src={`${objectiveBase}/${marker.size}-${marker.alignment}.svg`}
                alt=""
              />
              {measurementsOn && (
                <>
                  {marker.xy[0] < 12 && (
                    <span className="marker-measurement objective-measurement-left">
                      {marker.xy[0]}
                    </span>
                  )}

                  {marker.xy[0] > 12 && (
                    <span className="marker-measurement objective-measurement-right">
                      {BOARD_SIZE - marker.xy[0]}
                    </span>
                  )}

                  {marker.xy[1] < 12 && (
                    <span className="marker-measurement objective-measurement-top">
                      {marker.xy[1]}
                    </span>
                  )}

                  {marker.xy[1] > 12 && (
                    <span className="marker-measurement objective-measurement-bottom">
                      {BOARD_SIZE - marker.xy[1]}
                    </span>
                  )}
                </>
              )}
            </div>
          ))}

          {zones.map((marker, index) => (
            <div
              className="print-marker-wrap zone"
              key={`zone-${index}`}
              style={markerStyle(marker, marker.size)}
            >
              <img
                className={`marker zone ${marker.alignment}`}
                src={`${zoneBase}/${marker.size}-${marker.alignment}.svg`}
                alt=""
              />
              {measurementsOn && (
                <>
                  {marker.xy[0] < 12 - marker.size && (
                    <span className="marker-measurement zone-measurement-left">
                      {marker.xy[0]}
                    </span>
                  )}

                  {marker.xy[0] > 12 - marker.size && (
                    <span className="marker-measurement zone-measurement-right">
                      {BOARD_SIZE - marker.xy[0] - marker.size}
                    </span>
                  )}

                  {marker.xy[1] < 12 - marker.size && (
                    <span className="marker-measurement zone-measurement-top">
                      {marker.xy[1]}
                    </span>
                  )}

                  {marker.xy[1] > 12 - marker.size && (
                    <span className="marker-measurement zone-measurement-bottom">
                      {BOARD_SIZE - marker.xy[1] - marker.size}
                    </span>
                  )}
                </>
              )}
            </div>
          ))}
        </div>

        <div className="print-scenario-details">
          <p><strong>Game length:</strong> {length}</p>
          {deployment != null && (
            <p><strong>Deployment:</strong> {displayValue(deployment)}</p>
          )}
          {scenario.vimType != null && (
            <p><strong>VIM:</strong> {displayValue(scenario.vimType)}</p>
          )}

          {interactions.length > 0 && (
            <section>
              <h3>Interactions:</h3>
              {interactions.map((interaction, index) => (
                <p key={`interaction-${index}`}>
                  {interaction.action != null ? `${interaction.action}` : ""}
                  {interaction.type != null ? ` (${interaction.type})` : ""}
                  {interaction.quantity != null ? ` (${interaction.quantity})` : ""}
                </p>
