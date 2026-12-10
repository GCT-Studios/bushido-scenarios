import { useEffect, useMemo, useState } from "react";
import { BOARD_SIZE, MM_PER_INCH, markerStyle, parseSavedCustomScenarios } from "./common";
import { loadScenarioFiles } from "./scenarios";
import { getDeploymentImage, getDeploymentOptions } from "./deployments";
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
  const rule =
    typeof originalRule === "string"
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
  vimType,
}) {
  const title = scenario.title ?? id;
  const format = scenario.format ?? {};
  const lengthConfig = format.length;
  const length = lengthConfig
    ? `${displayValue(lengthConfig.mode)} (${lengthConfig.turns})`
    : "Not specified";
  const deployment = deploymentType ?? format.deployment;
  const selectedVimType = vimType ?? scenario.vimType;
  const interactions = scenario.interactions ?? [];
  const objectives = scenario.objectives ?? [];
  const zones = scenario.zones ?? [];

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
          aria-label={`${title} board layout${deployment ? ` with ${displayValue(deployment)} deployment` : ""}${measurementsOn ? " with measurements" : ""}${gridOn ? " with grid" : ""}`}
        >
          {!printFriendly && (
            <img
              className="battlefield"
              src="/images/battlefield.webp"
              alt=""
              aria-hidden="true"
            />
          )}

          {gridOn && (
            <img
              className={`battlefield-grid${printFriendly ? " print-friendly" : ""}`}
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
              className={`print-marker-wrap objective${printFriendly ? " print-friendly" : ""}`}
              key={`objective-${index}`}
              style={markerStyle(marker, 50 / MM_PER_INCH, true)}
            >
              <img
                className={`marker objective ${marker.alignment}`}
                src={`/images/objectives/${marker.size}-${marker.alignment}.svg`}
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
              className={`print-marker-wrap zone${printFriendly ? " print-friendly" : ""}`}
              key={`zone-${index}`}
              style={markerStyle(marker, marker.size)}
            >
              <img
                className={`marker zone ${marker.alignment}`}
                src={`/images/zones/${marker.size}-${marker.alignment}.svg`}
                alt=""
              />
              {measurementsOn && (
                <>
                  {marker.xy[0] < 15 - marker.size && (
                    <span className="marker-measurement zone-measurement-left">
                      {marker.xy[0]}
                    </span>
                  )}
                  {marker.xy[0] > 15 - marker.size && (
                    <span className="marker-measurement zone-measurement-right">
                      {BOARD_SIZE - marker.xy[0] - marker.size}
                    </span>
                  )}
                  {marker.xy[1] < 15 - marker.size && (
                    <span className="marker-measurement zone-measurement-top">
                      {marker.xy[1]}
                    </span>
                  )}
                  {marker.xy[1] > 15 - marker.size && (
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
          {selectedVimType != null && (
            <p><strong>VIM:</strong> {displayValue(selectedVimType)}</p>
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
              ))}
            </section>
          )}

          {(scenario.vps ?? []).length > 0 && (
            <section>
              <h3>Victory Points:</h3>
              <ol>
                {scenario.vps.map((vp, index) => (
                  <li key={`vp-${index}`}>{vp}</li>
                ))}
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
  const [selectedIds, setSelectedIds] = useState([]);
  const [deploymentOverrides, setDeploymentOverrides] = useState({});
  const [vimTypeOverrides, setVimTypeOverrides] = useState({});
  const [printFriendly, setPrintFriendly] = useState(false);
  const [gridOn, setGridOn] = useState(false);
  const [measurementsOn, setMeasurementsOn] = useState(false);
  const [error, setError] = useState("");
  const [scenarioSearch, setScenarioSearch] = useState("");
  const isFirefox = /Firefox|FxiOS/i.test(navigator.userAgent);

  const allScenarios = useMemo(() => {
    if (!defaults) return [];
    return [...Object.entries(defaults), ...Object.entries(customScenarios)];
  }, [defaults, customScenarios]);

  const scenariosById = useMemo(
    () => new Map(allScenarios),
    [allScenarios]
  );

  const selectedScenarios = selectedIds
    .map((id) => {
      const scenario = scenariosById.get(id);
      return scenario ? [id, scenario] : null;
    })
    .filter(Boolean);

  const scenarioPages = [];
  for (let index = 0; index < selectedScenarios.length; index += 2) {
    scenarioPages.push(selectedScenarios.slice(index, index + 2));
  }

  function removeScenario(id) {
    setSelectedIds((current) => current.filter((selectedId) => selectedId !== id));

    setDeploymentOverrides((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });

    setVimTypeOverrides((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  }

  function moveScenario(id, direction) {
    setSelectedIds((current) => {
      const from = current.indexOf(id);
      const to = from + direction;

      if (from < 0 || to < 0 || to >= current.length) return current;

      const next = [...current];
      [next[from], next[to]] = [next[to], next[from]];
      return next;
    });
  }

  function selectAll() {
    setSelectedIds(allScenarios.map(([id]) => id));
  }

  function clearSelection() {
    setSelectedIds([]);
  }

  useEffect(() => {
    loadScenarioFiles()
      .then(({ scenarios, scenarioGroups: loadedGroups }) => {
        setDefaults(scenarios);
        setScenarioGroups(loadedGroups);
        setCustomScenarios(parseSavedCustomScenarios());
      })
      .catch((loadError) => setError(loadError.message));
  }, []);

  function updateDeploymentType(id, deploymentType) {
    setDeploymentOverrides((current) => ({
      ...current,
      [id]: deploymentType || undefined,
    }));
  }

  function updateVimType(id, vimType) {
    setVimTypeOverrides((current) => ({
      ...current,
      [id]: vimType || undefined,
    }));
  }

  if (error) return <p className="print-page-error" role="alert">{error}</p>;
  if (!defaults) return <p className="print-page-loading">Loading scenarios…</p>;

  return (
    <main className="print-page">
      <div className="toolbar">
        <fieldset className="print-options-panel">
          <legend>Print</legend>
          <span className="checkbox-group">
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
          </span>
          <button
            type="button"
            className="create-button"
            disabled={(selectedScenarios.length === 0) || isFirefox}
            onClick={() => window.print()}
          >
            {isFirefox
              ? <small><em>Printing not supported in Firefox.</em></small>
              : "Print / Save PDF"}
          </button>
        </fieldset>
      </div>

      <fieldset className="print-selection-panel">
        <legend>Choose scenarios</legend>
        <div className="print-selection-top">
          <input
            type="search"
            className="scenario-search"
            value={scenarioSearch}
            placeholder="Filter scenarios"
            aria-label="Filter scenarios"
            onChange={(event) => setScenarioSearch(event.target.value)}
          />

          <button type="button" onClick={selectAll}>Select all</button>

          <select
            className="scenario-select"
            aria-label="Select a scenario"
            value=""
            onChange={(event) => {
              const id = event.target.value;
              if (!id) return;
              setSelectedIds((current) => current.includes(id) ? current : [...current, id]);
            }}
          >
            <option value="">Select a scenario…</option>

            {Object.entries(scenarioGroups).map(([filename, entries]) => {
              const matches = entries.filter(([id, scenario]) => {
                const title = scenario.title || "Untitled scenario";
                return (
                  !selectedIds.includes(id) &&
                  title.toLowerCase().includes(scenarioSearch.trim().toLowerCase())
                );
              });

              if (matches.length === 0) return null;

              return (
                <optgroup key={filename} label={filename}>
                  {matches.map(([id, scenario]) => (
                    <option key={id} value={id}>
                      {scenario.title || "Untitled scenario"}
                    </option>
                  ))}
                </optgroup>
              );
            })}

            {Object.keys(customScenarios).length > 0 && (() => {
              const matches = Object.entries(customScenarios).filter(([id, scenario]) => {
                const title = scenario.title || "Untitled scenario";
                return (
                  !selectedIds.includes(id) &&
                  title.toLowerCase().includes(scenarioSearch.trim().toLowerCase())
                );
              });

              return matches.length > 0 ? (
                <optgroup label="My custom scenarios">
                  {matches.map(([id, scenario]) => (
                    <option key={id} value={id}>
                      {scenario.title || "Untitled scenario"}
                    </option>
                  ))}
                </optgroup>
              ) : null;
            })()}
          </select>

          <button type="button" onClick={clearSelection}>Clear selection</button>
        </div>
        <div className="print-selection-bottom">
          {selectedScenarios.length > 0 && (
            <div className="selected-scenario-list">
              {selectedScenarios.map(([id, scenario], index) => {
                const format = scenario.format ?? {};
                const title = scenario.title || "Untitled scenario";
                const needsDeployment = !format.deployment;
                const needsVimType = format.VIM === true && !scenario.vimType;

                return (
                  <div className="selected-scenario-item" key={id}>

                    <span className="move-scenario-item">
                      <button
                        type="button"
                        onClick={() => moveScenario(id, -1)}
                        disabled={index === 0}
                        aria-label={`Move ${title} up`}
                      >
                        <i class="bi bi-caret-up"></i>
                      </button>
                      <button
                        type="button"
                        onClick={() => moveScenario(id, 1)}
                        disabled={index === selectedScenarios.length - 1}
                        aria-label={`Move ${title} down`}
                      >
                        <i class="bi bi-caret-down"></i>
                      </button>
                    </span>

                    <span>{title}</span>
                    <div className="selected-scenario-controls">

                      {needsVimType && (
                        <select
                          aria-label={`VIM type for ${title}`}
                          value={vimTypeOverrides[id] ?? ""}
                          onChange={(event) =>
                            updateVimType(id, event.target.value)
                          }
                        >
                          <option value="">VIM type</option>
                          <option value="hidden">Hidden</option>
                          <option value="open">Open</option>
                          <option value="nominated">Nominated</option>
                        </select>
                      )}

                      {needsDeployment && (
                        <select
                          aria-label={`Deployment for ${title}`}
                          value={deploymentOverrides[id] ?? ""}
                          onChange={(event) =>
                            updateDeploymentType(id, event.target.value)
                          }
                        >
                          <option value="">Deployment</option>
                          {getDeploymentOptions(format).map(({ value }) => (
                            <option key={value} value={value}>
                              {value}
                            </option>
                          ))}
                        </select>
                      )}

                      <button
                        type="button"
                        onClick={() => removeScenario(id)}
                        aria-label={`Remove ${title}`}
                      >
                        <i className="bi bi-dash-square" aria-hidden="true"></i>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </fieldset>

      <section className="print-preview-list" aria-label="Selected scenarios preview">
        {selectedScenarios.length === 0 ? (
          <p className="print-empty-state">
            Choose one or more scenarios to preview them here.
          </p>
        ) : (
          scenarioPages.map((pair, pageIndex) => (
            <div className="print-scenario-page" key={pageIndex}>
              {pair.map(([id, scenario]) => (
                <ScenarioCard
                  key={id}
                  id={id}
                  scenario={scenario}
                  printFriendly={printFriendly}
                  gridOn={gridOn}
                  measurementsOn={measurementsOn}
                  deploymentType={deploymentOverrides[id]}
                  vimType={vimTypeOverrides[id]}
                />
              ))}
            </div>
          ))
        )}
      </section>
    </main>
  );
}