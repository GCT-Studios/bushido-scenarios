import { useEffect, useMemo, useState } from "react";
import { parse } from "yaml";
import { MM_PER_INCH, markerStyle, parseSavedCustomScenarios } from "./scenarioFunctions";
import "./PrintScenarios.css";

const markerColors = {
  neutral: "#DCCB76",
  player1: "#FFFFFF",
  player2: "#000000",
  player3: "#8A00FF",
  player4: "#00FF39",
};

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
    case "resetSP":
      return `Reset SP${rule.turns?.length ? ` on turns ${rule.turns.join(", ")}` : ""}`;
    case "resetA":
      return `Reset A${rule.turns?.length ? ` on turns ${rule.turns.join(", ")}` : ""}`;
    case "special":
      return [rule.description, rule.value ? `Value: ${rule.value}` : ""]
        .filter(Boolean)
        .join(" — ") || "Special";
    default:
      return rule.rule ?? "Rule";
  }
}

function ScenarioCard({ scenario, id, printFriendly, measurementsOn, deploymentType }) {
  const title = scenario.title ?? id;
  const length = scenario.length
    ? `${displayValue(scenario.length.mode)} game, ${scenario.length.turns} turns`
    : "Not specified";
  const interactions = scenario.interactions ?? [];
  const objectives = scenario.objectives ?? [];
  const zones = scenario.zones ?? [];

  return (
    <article className="print-scenario">
      <header className="print-scenario-header">
        <h2>{title}</h2>
        <p>{length}</p>
      </header>

      <div className="print-scenario-layout">
        <div
          className={`print-board${printFriendly ? " print-friendly" : ""}${measurementsOn ? " with-measurements" : ""}`}
          role="img"
          aria-label={`${title} board layout${measurementsOn ? " with measurements" : ""}`}
        >
          {measurementsOn && (
            <div className="board-measurements" aria-hidden="true">
              {[0, 4, 8, 12, 16, 20, 24].map((value) => (
                <span
                  key={`x-${value}`}
                  className="board-x-label"
                  style={{ left: `${(value / 24) * 100}%` }}
                >
                  {value}
                </span>
              ))}
              {[0, 4, 8, 12, 16, 20, 24].map((value) => (
                <span
                  key={`y-${value}`}
                  className="board-y-label"
                  style={{ top: `${(value / 24) * 100}%` }}
                >
                  {value}
                </span>
              ))}
            </div>
          )}

          {objectives.map((marker, index) => (
            <div
              className="print-marker-wrap"
              key={`objective-${index}`}
              style={markerStyle(marker, marker.size / MM_PER_INCH, true)}
            >
              <img
                className={`marker objective ${marker.alignment}`}
                src={`/images/objectives/${marker.size}-${marker.alignment}.svg`}
                alt=""
                style={{
                  ...markerStyle(marker, marker.size / MM_PER_INCH, true),
                  "--marker-src": `url("/images/objectives/${marker.size}-${marker.alignment}.svg")`,
                }}
              />
              {measurementsOn && (
                <span className="marker-measurement">
                  O{index + 1}: {marker.xy[0]}, {marker.xy[1]} in
                </span>
              )}
            </div>
          ))}
          {zones.map((marker, index) => (
            <div
              className="print-marker-wrap"
              key={`zone-${index}`}
              style={markerStyle(marker, marker.size)}
            >
              <img
                className={`marker zone ${marker.alignment}`}
                src={`/images/zones/${marker.size}-${marker.alignment}.svg`}
                alt=""
                style={{
                  ...markerStyle(marker, marker.size / MM_PER_INCH, true),
                  "--marker-src": `url("/images/zones/${marker.size}-${marker.alignment}.svg")`,
                }}
              />
              {measurementsOn && (
                <span className="marker-measurement">
                  Z{index + 1}: {marker.xy[0]}, {marker.xy[1]} in
                </span>
              )}
            </div>
          ))}
        </div>

        <div className="print-scenario-details">
          <p><strong>Deployment:</strong> {displayValue(deploymentType)}</p>
          <p>
            <strong>VIM:</strong>{" "}
            {scenario.vim
              ? `Yes${scenario.vimType ? ` — ${displayValue(scenario.vimType)}` : ""}`
              : "No"}
          </p>
          <p><strong>Objectives:</strong> {objectives.length}</p>
          <p><strong>Zones:</strong> {zones.length}</p>

          {interactions.length > 0 && (
            <section>
              <h3>Interactions</h3>
              <ul>
                {interactions.map((interaction, index) => (
                  <li key={`interaction-${index}`}>
                    {[interaction.action, interaction.type]
                      .filter(Boolean)
                      .map(displayValue)
                      .join(" — ") || "Interaction"}
                    {interaction.quantity != null
                      ? ` (quantity: ${interaction.quantity})`
                      : ""}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {(scenario.vps ?? []).length > 0 && (
            <section>
              <h3>Victory Points</h3>
              <ul>
                {scenario.vps.map((vp, index) => <li key={`vp-${index}`}>{vp}</li>)}
              </ul>
            </section>
          )}

          {(scenario.rules ?? []).length > 0 && (
            <section>
              <h3>Rules</h3>
              <ul>
                {scenario.rules.map((rule, index) => (
                  <li key={`rule-${index}`}>{formatRule(rule)}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </article>
  );
}

export default function PrintScenarios() {
  const [defaults, setDefaults] = useState(null);
  const [customScenarios, setCustomScenarios] = useState({});
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [deploymentOverrides, setDeploymentOverrides] = useState({});
  const [printFriendly, setPrintFriendly] = useState(false);
  const [measurementsOn, setMeasurementsOn] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/scenarios.yaml")
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Could not load scenarios.yaml (${response.status})`);
        }
        return response.text();
      })
      .then((text) => {
        const parsed = parse(text);
        if (!parsed || typeof parsed !== "object") {
          throw new Error("scenarios.yaml contains no scenario data");
        }
        setDefaults(parsed);
        setCustomScenarios(parseSavedCustomScenarios());
      })
      .catch((loadError) => setError(loadError.message));
  }, []);

  const allScenarios = useMemo(() => {
    if (!defaults) return [];
    return [...Object.entries(defaults), ...Object.entries(customScenarios)];
  }, [defaults, customScenarios]);

  const selectedScenarios = allScenarios.filter(([id]) => selectedIds.has(id));

  function toggleScenario(id) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAll() {
    setSelectedIds(new Set(allScenarios.map(([id]) => id)));
  }

  function clearSelection() {
    setSelectedIds(new Set());
  }

  function updateDeploymentType(id, deploymentType) {
    setDeploymentOverrides((current) => ({
      ...current,
      [id]: deploymentType || undefined,
    }));
  }

  if (error) return <p className="print-page-error" role="alert">{error}</p>;
  if (!defaults) return <p className="print-page-loading">Loading scenarios…</p>;

  return (
    <main className="print-page">
      <header className="print-page-heading">
        <div>
          <h1>Print scenarios</h1>
          <p>Select the scenarios and printing options.</p>
        </div>
        <div className="print-actions">
          <button type="button" onClick={selectAll}>Select all</button>
          <button type="button" onClick={clearSelection}>Clear selection</button>
          <button
            type="button"
            className="create-button"
            disabled={selectedScenarios.length === 0}
            onClick={() => window.print()}
          >
            Print / Save as PDF
          </button>
        </div>
      </header>

      <fieldset className="print-options-panel">
        <legend>Print options</legend>
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={printFriendly}
            onChange={(event) => setPrintFriendly(event.target.checked)}
          />
          Print-friendly
        </label>
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={measurementsOn}
            onChange={(event) => setMeasurementsOn(event.target.checked)}
          />
          Measurements on
        </label>
      </fieldset>

      <fieldset className="print-selection-panel">
        <legend>Choose scenarios</legend>
        {allScenarios.map(([id, scenario]) => (
          <label className="print-scenario-option" key={id}>
            <input
              type="checkbox"
              checked={selectedIds.has(id)}
              onChange={() => toggleScenario(id)}
            />
            <span className="print-scenario-title">{scenario.title || "Untitled scenario"}</span>
            {!scenario.deploymentType && (
              <select
                className="deployment-type-select"
                aria-label={`Deployment type for ${scenario.title || "Untitled scenario"}`}
                value={deploymentOverrides[id] ?? ""}
                onClick={(event) => event.stopPropagation()}
                onChange={(event) => updateDeploymentType(id, event.target.value)}
              >
                <option value="">Add deployment type</option>
                <option value="baseline">Baseline</option>
                <option value="cornerEdge">Corner Edge</option>
                <option value="cornerSquare">Corner Square</option>
              </select>
            )}
            <small>{Object.hasOwn(defaults, id) ? "Default" : "Custom"}</small>
          </label>
        ))}
      </fieldset>

      <section className="print-preview-list" aria-label="Selected scenarios preview">
        {selectedScenarios.length === 0 ? (
          <p className="print-empty-state">Choose one or more scenarios to preview them here.</p>
        ) : (
          selectedScenarios.map(([id, scenario]) => (
            <ScenarioCard
              key={id}
              id={id}
              scenario={scenario}
              printFriendly={printFriendly}
              measurementsOn={measurementsOn}
              deploymentType={deploymentOverrides[id] ?? scenario.deploymentType}
            />
          ))
        )}
      </section>
    </main>
  );
}
