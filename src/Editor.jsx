import { useEffect, useRef, useState } from "react";
import { parse, stringify } from "yaml";
import {
  BOARD_SIZE,
  MM_PER_INCH,
  clone,
  createEmptyScenario,
  markerStyle,
  parseSavedCustomScenarios,
  saveCustomScenarios,
  updateListItem,
} from "./common";
import { loadScenarioFiles } from "./scenarios";
import { getDeploymentImage, getDeploymentOptions } from "./deployments";
import "./Editor.css";
import "bootstrap-icons/font/bootstrap-icons.css";

function isScenario(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    [
      "title",
      "format",
      "objectives",
      "zones",
      "length",
      "interactions",
      "vps",
      "rules",
      "deployment",
    ].some((key) => Object.hasOwn(value, key))
  );
}

function getImportedScenario(value) {
  if (isScenario(value)) return value;
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("The YAML must contain a scenario object.");
  }

  const entry = Object.entries(value).find(([, scenario]) =>
    isScenario(scenario),
  );
  if (!entry) throw new Error("No scenario was found in the YAML file.");
  return entry[1];
}

function makeScenarioFilename(title) {
  const slug =
    (title || "custom-scenario")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "custom-scenario";
  return `${slug}.yaml`;
}

function normalizeFormat(scenario) {
  const baseFormat =
    scenario.format &&
    typeof scenario.format === "object" &&
    !Array.isArray(scenario.format)
      ? scenario.format
      : {};

  return {
    ...baseFormat,
    length:
      baseFormat.length && typeof baseFormat.length === "object"
        ? baseFormat.length
        : scenario.length && typeof scenario.length === "object"
          ? scenario.length
          : { mode: "Fixed", turns: 6 },
    deployment:
      baseFormat.deployment ?? scenario.deployment ?? scenario.Deployment ?? "",
  };
}

function normalizeScenario(scenario) {
  if (!scenario || typeof scenario !== "object") return scenario;

  const format = normalizeFormat(scenario);
  const next = { ...scenario, format };

  delete next.length;
  delete next.deployment;
  delete next.Deployment;
  delete next.deploymentType;

  return next;
}

export default function Editor() {
  const [scenarios, setScenarios] = useState(null);
  const [scenarioGroups, setScenarioGroups] = useState({});
  const [customScenarios, setCustomScenarios] = useState({});
  const [selectedId, setSelectedId] = useState("");
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState("");
  const [importError, setImportError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const importFileRef = useRef(null);

  const isCustomScenario = selectedId.startsWith("custom-");

  useEffect(() => {
    if (!loaded) return;

    try {
      saveCustomScenarios(customScenarios);
    } catch {
      setError("Could not save custom scenarios in this browser.");
    }
  }, [customScenarios, loaded]);

  useEffect(() => {
    loadScenarioFiles()
      .then(({ scenarios: loadedScenarios, scenarioGroups: loadedGroups }) => {
        const savedCustomScenarios = Object.fromEntries(
          Object.entries(parseSavedCustomScenarios()).map(([id, scenario]) => [
            id,
            normalizeScenario(scenario),
          ]),
        );
        const firstId = Object.keys(loadedScenarios)[0];

        setScenarios(loadedScenarios);
        setScenarioGroups(loadedGroups);
        setCustomScenarios(savedCustomScenarios);
        setSelectedId(firstId);
        setDraft(normalizeScenario(clone(loadedScenarios[firstId])));
        setLoaded(true);
      })
      .catch((err) => setError(err.message));
  }, []);

  function updateDraft(updater) {
    if (!isCustomScenario) return;

    const next =
      typeof updater === "function" ? updater(draft) : { ...draft, ...updater };

    setDraft(next);
    setCustomScenarios((current) => ({
      ...current,
      [selectedId]: next,
    }));
  }

  function createCustomScenario() {
    const id = `custom-${crypto.randomUUID()}`;
    const scenario = createEmptyScenario();

    setCustomScenarios((current) => ({ ...current, [id]: scenario }));
    setSelectedId(id);
    setDraft(clone(scenario));
  }

  function duplicateScenario() {
    const id = `custom-${crypto.randomUUID()}`;
    const scenario = {
      ...normalizeScenario(clone(draft)),
      title: `${draft.title || "Untitled scenario"}-copy`,
    };

    setCustomScenarios((current) => ({ ...current, [id]: scenario }));
    setSelectedId(id);
    setDraft(scenario);
  }

  function exportScenario() {
    const yaml = stringify({ [draft.title || "custom-scenario"]: draft });
    const blob = new Blob([yaml], { type: "text/yaml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = makeScenarioFilename(draft.title);
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function importScenario(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      const importedScenario = normalizeScenario(
        getImportedScenario(parse(await file.text())),
      );
      const id = `custom-${crypto.randomUUID()}`;
      setCustomScenarios((current) => ({ ...current, [id]: importedScenario }));
      setSelectedId(id);
      setDraft(clone(importedScenario));
      setImportError("");
    } catch (importFailure) {
      setImportError(`Could not import YAML: ${importFailure.message}`);
    }
  }

  function deleteCustomScenario() {
    if (!isCustomScenario) return;

    if (!window.confirm(`Delete "${draft.title || "Untitled scenario"}"?`)) {
      return;
    }

    setCustomScenarios((current) => {
      const next = { ...current };
      delete next[selectedId];
      return next;
    });

    const firstDefaultId = Object.keys(scenarios)[0];
    setSelectedId(firstDefaultId);
    setDraft(normalizeScenario(clone(scenarios[firstDefaultId])));
  }

  function deleteAllCustomScenarios() {
    const count = Object.keys(customScenarios).length;
    if (count === 0) return;

    if (
      !window.confirm(
        `Delete all ${count} custom scenarios? This cannot be undone.`,
      )
    ) {
      return;
    }

    setCustomScenarios({});

    if (isCustomScenario) {
      const firstDefaultId = Object.keys(scenarios)[0];
      setSelectedId(firstDefaultId);
      setDraft(normalizeScenario(clone(scenarios[firstDefaultId])));
    }
  }

  function selectScenario(id) {
    const scenario = customScenarios[id] ?? scenarios[id];
    if (!scenario) return;

    setSelectedId(id);
    setDraft(normalizeScenario(clone(scenario)));
  }

  function updateLength(field, value) {
    updateDraft((current) => ({
      ...current,
      format: {
        ...current.format,
        length: {
          ...(current.format.length ?? { mode: "Fixed", turns: 6 }),
          [field]: field === "turns" ? Number(value) : value,
        },
      },
    }));
  }

  function updateMarker(kind, index, patch) {
    updateDraft((current) => ({
      ...current,
      [kind]: updateListItem(current[kind] ?? [], index, patch),
    }));
  }

  function updateMarkerCoordinate(kind, index, coordinateIndex, value) {
    updateDraft((current) => ({
      ...current,
      [kind]: (current[kind] ?? []).map((marker, markerIndex) => {
        if (markerIndex !== index) return marker;

        const xy = [...marker.xy];
        xy[coordinateIndex] = Number(value);
        return { ...marker, xy };
      }),
    }));
  }

  function addMarker(kind) {
    updateDraft((current) => ({
      ...current,
      [kind]: [
        ...(current[kind] ?? []),
        {
          xy: [12, 12],
          size: kind === "objectives" ? 30 : 4,
          alignment: "neutral",
        },
      ],
    }));
  }

  function removeMarker(kind, index) {
    updateDraft((current) => ({
      ...current,
      [kind]: (current[kind] ?? []).filter(
        (_, markerIndex) => markerIndex !== index,
      ),
    }));
  }

  function updateFormat(key, value) {
    updateDraft((current) => ({
      ...current,
      format: {
        ...(current.format &&
        typeof current.format === "object" &&
        !Array.isArray(current.format)
          ? current.format
          : {}),
        [key]: value,
      },
    }));
  }

  function updateInteraction(index, patch) {
    updateDraft((current) => ({
      ...current,
      interactions: updateListItem(current.interactions ?? [], index, patch),
    }));
  }

  function addInteraction() {
    updateDraft((current) => ({
      ...current,
      interactions: [
        ...(current.interactions ?? []),
        { action: "Influence", type: "Simple" },
      ],
    }));
  }

  function removeInteraction(index) {
    updateDraft((current) => ({
      ...current,
      interactions: (current.interactions ?? []).filter(
        (_, interactionIndex) => interactionIndex !== index,
      ),
    }));
  }

  function updateVp(index, value) {
    updateDraft((current) => ({
      ...current,
      vps: (current.vps ?? []).map((vp, vpIndex) =>
        vpIndex === index ? value : vp,
      ),
    }));
  }

  function addVp() {
    updateDraft((current) => ({
      ...current,
      vps: [...(current.vps ?? []), ""],
    }));
  }

  function removeVp(index) {
    updateDraft((current) => ({
      ...current,
      vps: (current.vps ?? []).filter((_, vpIndex) => vpIndex !== index),
    }));
  }

  function updateRule(index, patch) {
    updateDraft((current) => ({
      ...current,
      rules: (current.rules ?? []).map((originalRule, ruleIndex) => {
        if (ruleIndex !== index) return originalRule;

        const rule =
          typeof originalRule === "string"
            ? { rule: originalRule }
            : originalRule;

        return { ...rule, ...patch };
      }),
    }));
  }

  function changeRuleType(index, type) {
    updateDraft((current) => ({
      ...current,
      rules: (current.rules ?? []).map((originalRule, ruleIndex) => {
        if (ruleIndex !== index) return originalRule;

        const rule =
          typeof originalRule === "string"
            ? { rule: originalRule }
            : originalRule;

        if (type === "Reset Scenario Points" || type === "Reset Alignment") {
          return { rule: type, turns: rule.turns ?? [] };
        }

        if (type === "special") {
          return {
            rule: type,
            description: rule.description ?? "",
            value: rule.value ?? "",
          };
        }

        return { rule: type };
      }),
    }));
  }

  function addRule() {
    updateDraft((current) => ({
      ...current,
      rules: [...(current.rules ?? []), { rule: "special" }],
    }));
  }

  function removeRule(index) {
    updateDraft((current) => ({
      ...current,
      rules: (current.rules ?? []).filter(
        (_, ruleIndex) => ruleIndex !== index,
      ),
    }));
  }

  if (error) {
    return <p role="alert">{error}</p>;
  }

  if (!scenarios || !draft) {
    return <p>Loading scenarios…</p>;
  }

  const title = draft.title ?? selectedId;
  const format =
    draft.format &&
    typeof draft.format === "object" &&
    !Array.isArray(draft.format)
      ? draft.format
      : {};
  const length = format.length ?? { mode: "Fixed", turns: 6 };
  const deployment = format.deployment ?? "";
  const deploymentImage = getDeploymentImage(deployment, format);
  const zones = draft.zones ?? [];
  const objectives = draft.objectives ?? [];
  const rules = draft.rules ?? [];

  return (
    <main className="app">
      <div className="toolbar">
        <fieldset>
          <legend>Library</legend>
          <select
            value={selectedId}
            onChange={(event) => selectScenario(event.target.value)}
          >
            {Object.entries(scenarioGroups).map(([filename, entries]) => (
              <optgroup key={filename} label={filename}>
                {entries.map(([id, scenario]) => (
                  <option key={id} value={id}>
                    {scenario.title ?? id}
                  </option>
                ))}
              </optgroup>
            ))}

            {Object.keys(customScenarios).length > 0 && (
              <optgroup label="My custom scenarios">
                {Object.entries(customScenarios).map(([id, scenario]) => (
                  <option key={id} value={id}>
                    {scenario.title || "Untitled scenario"}
                  </option>
                ))}
              </optgroup>
            )}
          </select>

          <span className="scenario-buttons">
            <button
              type="button"
              className="create-button"
              onClick={createCustomScenario}
              aria-label="Create blank scenario"
              title="Create blank scenario"
            >
              <i className="bi bi-plus-square" aria-hidden="true"></i>
            </button>
            <button
              type="button"
              className="create-button"
              onClick={duplicateScenario}
              aria-label="Duplicate scenario"
              title="Duplicate scenario"
            >
              <i className="bi bi-copy" aria-hidden="true"></i>
            </button>
            <button
              type="button"
              className="create-button"
              onClick={() => importFileRef.current?.click()}
              aria-label="Upload scenario from YAML"
              title="Upload new scenario"
            >
              <i className="bi bi-cloud-arrow-up" aria-hidden="true"></i>
            </button>

            {isCustomScenario && (
              <>
                <button
                  type="button"
                  onClick={exportScenario}
                  aria-label="Download scenario as YAML"
                  title="Download current scenario"
                >
                  <i className="bi bi-cloud-arrow-down" aria-hidden="true"></i>
                </button>
                <button
                  type="button"
                  className="danger-button"
                  onClick={deleteCustomScenario}
                  aria-label="Delete current scenario"
                  title="Delete current scenario"
                >
                  <i className="bi bi-trash" aria-hidden="true"></i>
                </button>
              </>
            )}

            <input
              ref={importFileRef}
              type="file"
              accept=".yaml,.yml,application/yaml,text/yaml"
              hidden
              onChange={importScenario}
            />

            {Object.keys(customScenarios).length > 0 && (
              <button
                type="button"
                className="danger-button"
                onClick={deleteAllCustomScenarios}
                aria-label="Delete all custom scenarios"
                title="Delete all custom scenarios"
              >
                <i className="bi bi-exclamation-octagon" aria-hidden="true"></i>
              </button>
            )}
          </span>
          {importError && <p role="alert">{importError}</p>}
        </fieldset>
      </div>

      <div
        disabled={!isCustomScenario}
        className="scenario-editor"
        aria-label="Scenario editor"
      >
        <div className="workspace">
          <section className="left-column" aria-label="Scenario preview">
            <fieldset>
              <legend>Preview</legend>
              <input
                type="text"
                aria-label="Scenario title"
                value={draft.title ?? ""}
                placeholder={selectedId}
                onChange={(event) => updateDraft({ title: event.target.value })}
              />
              <div
                className="preview"
                role="img"
                aria-label={`${title} scenario preview`}
              >
                <img
                  className="battlefield"
                  src="/images/battlefield.webp"
                  alt=""
                  aria-hidden="true"
                />
                <img
                  className="battlefield-grid"
                  src="/images/battlefield-grid.svg"
                  alt=""
                  aria-hidden="true"
                />
                {deploymentImage && (
                  <img
                    className="deployment-overlay"
                    src={deploymentImage}
                    alt=""
                    aria-hidden="true"
                  />
                )}
                {objectives.map((marker, index) => (
                  <img
                    key={`objective-${index}`}
                    className="marker objective"
                    src={`/images/objectives/${marker.size}-${marker.alignment}.svg`}
                    alt=""
                    style={markerStyle(marker, 50 / MM_PER_INCH, true)}
                  />
                ))}
                {zones.map((marker, index) => (
                  <img
                    key={`zone-${index}`}
                    className="marker zone"
                    src={`/images/zones/${marker.size}-${marker.alignment}.svg`}
                    alt=""
                    style={markerStyle(marker, marker.size)}
                  />
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend>Victory Points</legend>
              {(draft.vps ?? []).map((vp, index) => (
                <div className="list-editor" key={`vp-${index}`}>
                  <p className="component-title">
                    VP {index + 1}
                    {isCustomScenario && (
                      <button
                        type="button"
                        className="secondary-button danger-button"
                        onClick={() => removeVp(index)}
                        aria-label={`Remove victory point ${index + 1}`}
                      >
                        <i className="bi bi-dash-square" aria-hidden="true"></i>
                      </button>
                    )}
                  </p>
                  <textarea
                    rows="2"
                    aria-label={`Victory point ${index + 1}`}
                    value={vp}
                    onChange={(event) => updateVp(index, event.target.value)}
                  />
                </div>
              ))}
              {isCustomScenario && (
                <button
                  type="button"
                  className="create-button"
                  onClick={addVp}
                  aria-label="Add victory point"
                >
                  <i className="bi bi-plus-square" aria-hidden="true"></i>
                </button>
              )}
            </fieldset>
          </section>

          <section className="right-column" aria-label="Scenario settings">
            <fieldset>
              <legend>Format</legend>
              <div className="component-2columns">
                <select
                  aria-label="Players"
                  value={format.players ?? ""}
                  onChange={(event) =>
                    updateFormat("players", Number(event.currentTarget.value))
                  }
                >
                  <option value="2">2 Players</option>
                  <option value="3">3 Players</option>
                  <option value="4">4 Players</option>
                </select>

                <select
                  aria-label="Setup"
                  value={format.setup ?? ""}
                  onChange={(event) =>
                    updateFormat("setup", event.currentTarget.value)
                  }
                >
                  <option value="Symmetrical">Symmetrical</option>
                  <option value="Asymmetrical">Asymmetrical</option>
                </select>
              </div>

              <div className="component-bigbiglittle">
                <label>Game Length:</label>
                <select
                  aria-label="Game length mode"
                  value={length.mode}
                  onChange={(event) => updateLength("mode", event.target.value)}
                >
                  <option value="Fixed">Fixed</option>
                  <option value="Variable">Variable</option>
                </select>
                <input
                  aria-label="Game length turns"
                  type="number"
                  min="1"
                  value={length.turns}
                  onChange={(event) => updateLength("turns", event.target.value)}
                />
              </div>
              <div className="component-littlebigbig">
                {(isCustomScenario || format.VIM === true) ? (
                  <label className="vim">
                    VIM:
                    <input
                      type="checkbox"
                      checked={Boolean(format.VIM)}
                      onChange={(event) =>
                        updateFormat("VIM", event.currentTarget.checked)
                      }
                    />
                  </label>
                ) : (<div>&nbsp;</div>)}
                {(isCustomScenario || draft.vimType) ? (
                  <select
                    aria-label="VIM type"
                    value={draft.vimType ?? ""}
                    onChange={(event) =>
                      updateDraft({ vimType: event.target.value })
                    }
                    required
                  >
                    <option value="" disabled>Define VIM type</option>
                    <option value="hidden">Hidden</option>
                    <option value="open">Open</option>
                    <option value="nominated">Nominated</option>
                  </select>
                ) : (<div>&nbsp;</div>)}
                {(isCustomScenario || deployment) ? (
                  <select
                    aria-label="Deployment"
                    value={deployment}
                    onChange={(event) =>
                      updateFormat("deployment", event.target.value)
                    }
                    required
                  >
                    <option value="" disabled>Define deployment type</option>
                    {getDeploymentOptions(format).map(({ value }) => (
                      <option key={value} value={value}>{value.replace("Asymmetrical ", "")}</option>
                    ))}
                  </select>
                ) : (<div>&nbsp;</div>)}
              </div>
            </fieldset>

            {["objectives", "zones"].map((kind) => {
              const markers = draft[kind] ?? [];
              const isObjective = kind === "objectives";

              if (!isCustomScenario && markers.length === 0) return null;

              return (
                <fieldset key={kind}>
                  <legend>{isObjective ? "Objectives" : "Zones"}</legend>
                  {markers.map((marker, index) => (
                    <div className="marker-editor" key={`${kind}-${index}`}>
                      <p className="component-title">
                        {isObjective ? "Objective" : "Zone"} {index + 1}
                        {isCustomScenario && (
                          <button
                            type="button"
                            className="secondary-button danger-button"
                            onClick={() => removeMarker(kind, index)}
                            aria-label={`Remove ${isObjective ? "objective" : "zone"} ${index + 1}`}
                          >
                            <i className="bi bi-dash-square" aria-hidden="true"></i>
                          </button>
                        )}
                      </p>
                      <div className="component-biglittlebiglittle">
                        <label>X" to {isObjective ? "centre" : "left"}</label>
                        <input
                          type="number"
                          min="0"
                          max={BOARD_SIZE}
                          step="1"
                          value={marker.xy[0]}
                          onChange={(event) =>
                            updateMarkerCoordinate(kind, index, 0, event.target.value)
                          }
                        />
                        <label>Y" to {isObjective ? "centre" : "top"}</label>
                        <input
                          type="number"
                          min="0"
                          max={BOARD_SIZE}
                          step="1"
                          value={marker.xy[1]}
                          onChange={(event) =>
                            updateMarkerCoordinate(kind, index, 1, event.target.value)
                          }
                        />
                      </div>
                      <div className="component-2columns">
                        <select
                          aria-label={`${isObjective ? "Objective" : "Zone"} ${index + 1} size`}
                          value={marker.size}
                          onChange={(event) =>
                            updateMarker(kind, index, { size: event.target.value })
                          }
                        >
                          {isObjective ? (
                            <>
                              <option value="30">30 mm</option>
                              <option value="50">50 mm</option>
                              <option value="any">any</option>
                            </>
                          ) : (
                            <>
                              <option value="4">4 inches</option>
                              <option value="8">8 inches</option>
                            </>
                          )}
                        </select>
                        <select
                          aria-label={`${isObjective ? "Objective" : "Zone"} ${index + 1} alignment`}
                          value={marker.alignment}
                          onChange={(event) =>
                            updateMarker(kind, index, { alignment: event.target.value })
                          }
                        >
                          <option value="neutral">neutral</option>
                          <option value="White">White</option>
                          <option value="Black">Black</option>
                          <option value="Purple">Purple</option>
                          <option value="Green">Green</option>
                          <option value="Friendly">Friendly to All</option>
                          <option value="Enemy">Enemy to All</option>
                          <option value="neutral1">neutral1</option>
                          <option value="neutral2">neutral2</option>
                          <option value="neutral3">neutral3</option>
                          <option value="neutral4">neutral4</option>
                          <option value="neutral5">neutral5</option>
                          <option value="neutral6">neutral6</option>
                        </select>
                      </div>
                    </div>
                  ))}
                  {isCustomScenario && (
                    <button
                      type="button"
                      className="create-button"
                      onClick={() => addMarker(kind)}
                      aria-label={`Add ${isObjective ? "objective" : "zone"}`}
                    >
                      <i className="bi bi-plus-square" aria-hidden="true"></i>
                    </button>
                  )}
                </fieldset>
              );
            })}

            {objectives.length > 0 && (
              <fieldset>
                <legend>Interactions</legend>
                {(draft.interactions ?? []).map((interaction, index) => (
                  <div className="list-editor" key={`interaction-${index}`}>
                    <p className="component-title">
                      Interaction {index + 1}
                      {isCustomScenario && (
                        <button
                          type="button"
                          className="secondary-button danger-button"
                          onClick={() => removeInteraction(index)}
                          aria-label={`Remove interaction ${index + 1}`}
                        >
                          <i className="bi bi-dash-square" aria-hidden="true"></i>
                        </button>
                      )}
                    </p>
                    <div className="component-biglittlebig">
                      <select
                        aria-label={`Interaction ${index + 1} action`}
                        value={interaction.action ?? ""}
                        onChange={(event) =>
                          updateInteraction(index, { action: event.target.value })
                        }
                      >
                        <option value="">Select an action</option>
                        <option value="Prayer">Prayer</option>
                        <option value="Influence">Influence</option>
                      </select>
                      <input
                        aria-label={`Interaction ${index + 1} quantity`}
                        type="number"
                        min="1"
                        value={interaction.quantity ?? ""}
                        onChange={(event) =>
                          updateInteraction(index, {
                            quantity: event.target.value
                              ? Number(event.target.value)
                              : undefined,
                          })
                        }
                      />
                      <select
                        aria-label={`Interaction ${index + 1} type`}
                        value={interaction.type ?? ""}
                        onChange={(event) =>
                          updateInteraction(index, { type: event.target.value })
                        }
                      >
                        <option value="">Select a type</option>
                        <option value="Simple">Simple</option>
                        <option value="Complex">Complex</option>
                      </select>
                    </div>
                  </div>
                ))}

                {isCustomScenario && (
                  <button
                    type="button"
                    className="create-button"
                    onClick={addInteraction}
                    aria-label="Add interaction"
                  >
                    <i className="bi bi-plus-square" aria-hidden="true"></i>
                  </button>
                )}
              </fieldset>
            )}

            {rules.length > 0 && (
              <fieldset>
                <legend>Rules</legend>
                {rules.map((originalRule, index) => {
                  const rule =
                    typeof originalRule === "string"
                      ? { rule: originalRule }
                      : originalRule;
                  return (
                    <div className="list-editor" key={`rule-${index}`}>
                      <div className="component-title">
                        Rule {index + 1}
                        {isCustomScenario && (
                          <button
                            type="button"
                            className="secondary-button danger-button"
                            onClick={() => removeRule(index)}
                            aria-label={`Remove rule ${index + 1}`}
                          >
                            <i className="bi bi-dash-square" aria-hidden="true"></i>
                          </button>
                        )}
                      </div>
                      <div
                        className={
                          rule.rule === "decreasing"
                            ? "component-1column"
                            : "component-biglittle"
                        }
                      >
                        <select
                          aria-label={`Rule ${index + 1} type`}
                          value={rule.rule ?? ""}
                          onChange={(event) =>
                            changeRuleType(index, event.target.value)
                          }
                        >
                          <option value="decreasing">Decreasing</option>
                          <option value="Reset Scenario Points">Reset SP</option>
                          <option value="Reset Alignment">Reset A</option>
                          <option value="special">Special</option>
                        </select>
                        {(rule.rule === "Reset Scenario Points" || rule.rule === "Reset Alignment") && (
                          <input
                            aria-label={`Rule ${index + 1} turns`}
                            value={(rule.turns ?? []).join(", ")}
                            onChange={(event) => {
                              const turns = event.target.value
                                .split(",")
                                .map((turn) => turn.trim())
                                .filter(Boolean)
                                .map(Number)
                                .filter(Number.isFinite);
                              updateRule(index, { turns });
                            }}
                          />
                        )}
                        {rule.rule === "special" && (
                          <input
                            aria-label={`Rule ${index + 1} value`}
                            value={rule.value ?? ""}
                            onChange={(event) =>
                              updateRule(index, { value: event.target.value })
                            }
                          />
                        )}
                      </div>
                      {rule.rule === "special" && (
                        <div className="component-1column">
                          <textarea
                            rows="2"
                            aria-label={`Rule ${index + 1} description`}
                            value={rule.description ?? ""}
                            onChange={(event) =>
                              updateRule(index, { description: event.target.value })
                            }
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
                {isCustomScenario && (
                  <button
                    type="button"
                    className="create-button"
                    onClick={addRule}
                    aria-label="Add rule"
                  >
                    <i className="bi bi-plus-square" aria-hidden="true"></i>
                  </button>
                )}
              </fieldset>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
