import { useEffect, useMemo, useState } from "react";
import { BOARD_SIZE, MM_PER_INCH, markerStyle, parseSavedCustomScenarios } from "./common";
import { loadScenarioFiles } from "./scenarios";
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

function ScenarioCard({ scenario, id, printFriendly, gridOn, measurementsOn, deploymentType }) {
  const title = scenario.title ?? id;
  const length = scenario.length
    ? `${displayValue(scenario.length.mode)} (${scenario.length.turns})`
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
                  {marker.xy[0] < 12 ? (
                    <span className="marker-measurement marker-measurement-left">{marker.xy[0]}</span>
                  ) : (
                    <span className="marker-measurement marker-measurement-right">{-marker.xy[0] + BOARD_SIZE}</span>
                  )}
                  {marker.xy[0] < 12 ? (
                    <span className="marker-measurement marker-measurement-top">{marker.xy[1]}</span>
                  ) : (
                    <span className="marker-measurement marker-measurement-bottom">{-marker.xy[1] + BOARD_SIZE}</span>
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
                {marker.xy[0] < 12 - marker.size ? (
                  <span className="marker-measurement marker-measurement-left">{marker.xy[0]}</span>
                ) : (
                  <span className="marker-measurement marker-measurement-right">{-marker.xy[0] - marker.size + BOARD_SIZE}</span>
                )}
                {marker.xy[0] < 12 - marker.size ? (
                  <span className="marker-measurement marker-measurement-top">{marker.xy[1]}</span>
                ) : (
                  <span className="marker-measurement marker-measurement-bottom">{-marker.xy[1] - marker.size + BOARD_SIZE}</span>
                )}
                </>
              )}
            </div>
          ))}
        </div>

        <div className="print-scenario-details">
          <p><strong>Game length:</strong> {length}</p>
          {scenario.Deployment != null ? (<p><strong>Deployment:</strong> {displayValue(deploymentType)}</p>) : null}
          {scenario.vimType != null ? (<p><strong>VIM:</strong> {displayValue(scenario.vimType)}</p>) : null}

          {interactions.length > 0 && (
            <section>
              <h3>Interactions:</h3>
                {interactions.map((interaction, index) => (
                  <p key={`interaction-${index}`}>
                    {interaction.action != null
                    ? `${interaction.action}`
                    : ""}
                    {interaction.type != null
                      ? ` (${interaction.type})`
                      : ""}
                    {interaction.quantity != null
                      ? ` (${interaction.quantity})`
                      : ""}
                  </p>
                ))}
            </section>
          )}

          {(scenario.vps ?? []).length > 0 && (
            <section>
              <h3>Victory Points:</h3>
              <ol>
                {scenario.vps.map((vp, index) => <li key={`vp-${index}`}>{vp}</li>)}
              </ol>
            </section>
          )}

          {(scenario.rules ?? []).length > 0 && (
            <section>
                {scenario.rules.map((rule, index) => (
                  <p key={`rule-${index}`}>{formatRule(rule)}</p>
                ))}
            </section>
          )}
        </div>
      </div>
    </article>
  );
}

export default function Printer() {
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
      <header className="page-heading">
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
          Grid (WiP)
          </label>
          <label className="checkbox-label">
          <input
          type="checkbox"
          checked={measurementsOn}
          onChange={(event) => setMeasurementsOn(event.target.checked)}
          />
          Measurements (WiP)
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
                    <option value="" disabled>deployment</option>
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
              gridOn={gridOn}
              measurementsOn={measurementsOn}
              deploymentType={deploymentOverrides[id] ?? scenario.deploymentType}
            />
          ))
        )}
      </section>
    </main>
  );
}
