import { useEffect, useMemo, useState } from "react";
import { MM_PER_INCH, markerStyle, parseSavedCustomScenarios } from "./common";
import { loadScenarioFiles } from "./scenarios";
import "./PrintScenarios.css";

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

  const objectiveBase = printFriendly
    ? `/images/objectives/print-friendly`
    : `/images/objectives`;

  const zoneBase = printFriendly
    ? `/images/zones/print-friendly`
    : `/images/zones`;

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
                <span className="marker-measurement">
                  O{index + 1}: {marker.xy[0]}, {marker.xy[1]} in
                </span>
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
  const [scenarioGroups, setScenarioGroups] = useState({});
  const [customScenarios, setCustomScenarios] = useState({});
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [deploymentOverrides, setDeploymentOverrides] = useState({});
  const [printFriendly, setPrintFriendly] = useState(false);
  const [gridOn, setGridOn] = useState(false);
  const [measurementsOn, setMeasurementsOn] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    loadScenarioFiles()
      .then(({ scenarios, scenarioGroups: loadedGroups }) => {
        setDefaults(scenarios);
        setScenarioGroups(loadedGroups);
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
          checked={gridOn}
          onChange={(event) => setGridOn(event.target.checked)}
          />
          Grid
          </label>
          <label className="checkbox-label">
          <input
          type="checkbox"
          checked={measurementsOn}
          onChange={(event) => setMeasurementsOn(event.target.checked)}
          />
          Measurements
          </label>
      </fieldset>

      <fieldset className="print-selection-panel">
        <legend>Choose scenarios</legend>
        {Object.entries(scenarioGroups).map(([filename, entries]) => (
          <section className="print-scenario-group" key={filename}>
            <h2>{filename}</h2>
            {entries.map(([id, scenario]) => (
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
                    <option value="" disabled>deployment</option>
                    <option value="baseline">Baseline</option>
                    <option value="cornerEdge">Corner Edge</option>
                    <option value="cornerSquare">Corner Square</option>
                  </select>
                )}
              </label>
            ))}
          </section>
        ))}
        {Object.keys(customScenarios).length > 0 && (
          <section className="print-scenario-group">
            <h2>My custom scenarios</h2>
            {Object.entries(customScenarios).map(([id, scenario]) => (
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
              </label>
            ))}
          </section>
        )}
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
