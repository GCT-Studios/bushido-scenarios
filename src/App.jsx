import { useEffect, useState } from "react";
import {
  ALIGNMENTS,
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
import { copyBoardAsImage } from "./boardImage";
import "./App.css";
import "bootstrap-icons/font/bootstrap-icons.css";

export default function App() {
  const [scenarios, setScenarios] = useState(null);
  const [scenarioGroups, setScenarioGroups] = useState({});
  const [customScenarios, setCustomScenarios] = useState({});
  const [selectedId, setSelectedId] = useState("");
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);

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
        const savedCustomScenarios = parseSavedCustomScenarios();
        const firstId = Object.keys(loadedScenarios)[0];

        setScenarios(loadedScenarios);
        setScenarioGroups(loadedGroups);
        setCustomScenarios(savedCustomScenarios);
        setSelectedId(firstId);
        setDraft(clone(loadedScenarios[firstId]));
        setLoaded(true);
      })
      .catch((err) => setError(err.message));
  }, []);

  function updateDraft(updater) {
    const next =
      typeof updater === "function" ? updater(draft) : { ...draft, ...updater };

    if (isCustomScenario) {
      setDraft(next);
      setCustomScenarios((current) => ({
        ...current,
        [selectedId]: next,
      }));
      return;
    }

    const id = `custom-${crypto.randomUUID()}`;
    setDraft(next);
    setSelectedId(id);
    setCustomScenarios((current) => ({
      ...current,
      [id]: next,
    }));
  }

  function createCustomScenario() {
    const id = `custom-${crypto.randomUUID()}`;
    const scenario = createEmptyScenario();

    setCustomScenarios((current) => ({ ...current, [id]: scenario }));
    setSelectedId(id);
    setDraft(clone(scenario));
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
    setDraft(clone(scenarios[firstDefaultId]));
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
      setDraft(clone(scenarios[firstDefaultId]));
    }
  }

  function selectScenario(id) {
    const scenario = customScenarios[id] ?? scenarios[id];
    if (!scenario) return;

    setSelectedId(id);
    setDraft(clone(scenario));
  }

  function updateLength(field, value) {
    updateDraft((current) => ({
      ...current,
      length: {
        ...current.length,
        [field]: field === "turns" ? Number(value) : value,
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
        { action: "influence", type: "simple" },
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

        if (type === "resetSP" || type === "resetA") {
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

  function resetDraft() {
    setDraft(clone(scenarios[selectedId]));
  }

  if (error) {
    return <p role="alert">{error}</p>;
  }

  if (!scenarios || !draft) {
    return <p>Loading scenarios…</p>;
  }

  const title = draft.title ?? selectedId;

  return (
    <main className="app">
      <h1>Scenario Composer</h1>

      <div className="toolbar">
        <fieldset>
          <legend>Scenario Library</legend>
          <label>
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
          </label>

          <span className="scenario-buttons">
            <button type="button" className="create-button" onClick={createCustomScenario}>
              <i class="bi bi-plus-square-fill" aria-hidden="true"></i>
            </button>

            {isCustomScenario && (
              <button
                type="button"
                className="danger-button"
                onClick={deleteCustomScenario}
              >
              <i className="bi bi-trash-fill" aria-hidden="true"></i>
              </button>
            )}

            {Object.keys(customScenarios).length > 0 && (
              <button
                type="button"
                className="danger-button"
                onClick={deleteAllCustomScenarios}
              >
                <i class="bi bi-exclamation-octagon-fill"></i>
              </button>
            )}
          </span>
        </fieldset>
      </div>

      <div className="workspace">
        <section className="left-column" aria-label="Scenario settings">
          <fieldset>
            <legend>VIM</legend>
            <div className="component-littlebig">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={Boolean(draft.vim)}
                onChange={(event) => updateDraft({ vim: event.target.checked })}
              />
              VIM
            </label>
            {draft.vim && (
                <select
                  value={draft.vimType ?? ""}
                  onChange={(event) => updateDraft({ vimType: event.target.value })}
                  required
                >
                  <option value="" disabled>Select a VIM type</option>
                  <option value="hidden">Hidden</option>
                  <option value="open">Open</option>
                  <option value="nominated">Nominated</option>
                </select>
            )}
            </div>
          </fieldset>

          {["objectives", "zones"].map((kind) => {
            const markers = draft[kind] ?? [];
            const isObjective = kind === "objectives";

            return (
              <fieldset key={kind}>
                <legend>{isObjective ? "Objectives" : "Zones"}</legend>

                {markers.map((marker, index) => (
                  <div className="marker-editor" key={`${kind}-${index}`}>
                    <p className="component-title">
                      {isObjective ? "Objective" : "Zone"} {index + 1}
                      <button
                        type="button"
                        className="danger-button"
                        onClick={() => removeMarker(kind, index)}
                      >
                        <i class="bi bi-dash-square-fill" aria-hidden="true"></i>
                      </button>
                    </p>

                    <div className="component-2columns">
                      <label>
                        <i class="bi bi-dash-square-fill" aria-hidden="true"></i> {isObjective ? "centre" : "top-left"} (inches)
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
                      </label>

                      <label>
                        Y {isObjective ? "centre" : "top-left"} (inches)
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
                      </label>
                    </div>

                    <div className="component-2columns">
                      <select
                        value={marker.size}
                        onChange={(event) =>
                          updateMarker(kind, index, { size: Number(event.target.value) })
                        }
                      >
                        {isObjective ? (
                          <>
                            <option value="30">30 mm</option>
                            <option value="50">50 mm</option>
                          </>
                        ) : (
                          <>
                            <option value="4">4 inches</option>
                            <option value="8">8 inches</option>
                          </>
                        )}
                      </select>

                      <select
                        value={marker.alignment}
                        onChange={(event) =>
                          updateMarker(kind, index, { alignment: event.target.value })
                        }
                      >
                        {ALIGNMENTS.map((alignment) => (
                          <option key={alignment} value={alignment}>
                            {alignment}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}

                <button type="button" className="create-button" onClick={() => addMarker(kind)}>
                  <i class="bi bi-plus-square-fill" aria-hidden="true"></i>
                </button>
              </fieldset>
            );
          })}

          <fieldset>
            <legend>Interactions</legend>

            {(draft.interactions ?? []).map((interaction, index) => (
              <div className="list-editor" key={`interaction-${index}`}>
                <p className="component-title">
                  Interaction {index + 1}
                  <button
                    type="button"
                    className="secondary-button danger-button"
                    onClick={() => removeInteraction(index)}
                  >
                    <i class="bi bi-dash-square-fill" aria-hidden="true"></i>
                  </button>
                </p>

                <div className="component-biglittlebig">
                  <select
                    value={interaction.action ?? ""}
                    onChange={(event) => updateInteraction(index, { action: event.target.value })}
                  >
                    <option value="">Select an action</option>
                    <option value="prayer">Prayer</option>
                    <option value="influence">Influence</option>
                    </select>

                    <select
                    value={interaction.quantity ?? ""}
                    onChange={(event) =>
                      updateInteraction(index, {
                        quantity: event.target.value ? Number(event.target.value) : undefined,
                      })
                    }
                    >
                    <option value="">None</option>
                    <option value="5">5</option>
                    <option value="6">6</option>
                    </select>

                  <select
                    value={interaction.type ?? ""}
                    onChange={(event) => updateInteraction(index, { type: event.target.value })}
                  >
                    <option value="">Select a type</option>
                    <option value="simple">Simple</option>
                    <option value="complex">Complex</option>
                  </select>
                </div>
              </div>
            ))}

            <button type="button" className="create-button" onClick={addInteraction}>
              <i class="bi bi-plus-square-fill" aria-hidden="true"></i>
            </button>
          </fieldset>

          <fieldset>
            <legend>Rules</legend>

            {(draft.rules ?? []).map((originalRule, index) => {
              const rule =
                typeof originalRule === "string" ? { rule: originalRule } : originalRule;

              return (
                <div className="list-editor" key={`rule-${index}`}>
                  <div className="component-title">
                    Rule {index + 1}
                    <button
                      type="button"
                      className="secondary-button danger-button"
                      onClick={() => removeRule(index)}
                    >
                      <i class="bi bi-dash-square-fill" aria-hidden="true"></i>
                    </button>
                  </div>
                  <div className={rule.rule === "decreasing" ? ("component-1column") : ("component-biglittle")}>
                      <select
                        value={rule.rule ?? ""}
                        onChange={(event) => changeRuleType(index, event.target.value)}
                      >
                        <option value="decreasing">Decreasing</option>
                        <option value="resetSP">Reset SP</option>
                        <option value="resetA">Reset A</option>
                        <option value="special">Special</option>
                      </select>

                    {(rule.rule === "resetSP" || rule.rule === "resetA") && (
                        <input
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
                      value={rule.value ?? ""}
                      onChange={(event) => updateRule(index, { value: event.target.value })}
                      />
                    )}
                  </div>

                  <div className="component-1column">
                    {rule.rule === "special" && (
                      <textarea
                        rows="2"
                        value={rule.description ?? "Description"}
                        onChange={(event) => updateRule(index, { description: event.target.value })}
                      />
                    )}
                  </div>
                  </div>
              );
            })}

            <button type="button" className="create-button" onClick={addRule}>
              <i class="bi bi-plus-square-fill" aria-hidden="true"></i>
            </button>
          </fieldset>
        </section>

        <section className="right-column" aria-label="Scenario preview">
          <fieldset>
            <legend>Preview</legend>
            <input
              type="text"
              value={draft.title ?? ""}
              placeholder={selectedId}
              onChange={(event) => updateDraft({ title: event.target.value })}
            />

            <div className="preview" role="img" aria-label={`${title} scenario preview`}>
              {(draft.objectives ?? []).map((marker, index) => (
                <img
                  key={`objective-${index}`}
                  className="marker objective"
                  src={`/images/objectives/${marker.size}-${marker.alignment}.svg`}
                  alt=""
                  style={markerStyle(marker, 50 / MM_PER_INCH, true)}
                />
              ))}

              {(draft.zones ?? []).map((marker, index) => (
                <img
                  key={`zone-${index}`}
                  className="marker zone"
                  src={`/images/zones/${marker.size}-${marker.alignment}.svg`}
                  alt=""
                  style={markerStyle(marker, marker.size)}
                />
              ))}
              </div>
              <button onClick={() => copyBoardAsImage(draft, false)}>
              <i class="bi bi-copy" aria-hidden="true"></i>
              </button>
          </fieldset>

          {draft.length && (
            <fieldset>
              <legend>Game Length</legend>

              <div className="component-biglittle">
                <select
                  value={draft.length.mode}
                  onChange={(event) => updateLength("mode", event.target.value)}
                >
                  <option value="fixed">Fixed</option>
                  <option value="variable">Variable</option>
                </select>

                <input
                  type="number"
                  min="1"
                  value={draft.length.turns}
                  onChange={(event) => updateLength("turns", event.target.value)}
                />
              </div>
            </fieldset>
          )}

          <fieldset>
            <legend>Victory Points</legend>

            {(draft.vps ?? []).map((vp, index) => (
              <div className="list-editor" key={`vp-${index}`}>
                <p className="component-title">
                  VP {index + 1}
                  <button
                    type="button"
                    className="secondary-button danger-button"
                    onClick={() => removeVp(index)}
                  >
                    <i class="bi bi-dash-square-fill" aria-hidden="true"></i>
                  </button>
                </p>

                <textarea rows="2" value={vp} onChange={(event) => updateVp(index, event.target.value)} />
              </div>
            ))}

            <button type="button" className="create-button" onClick={addVp}>
              <i class="bi bi-plus-square-fill" aria-hidden="true"></i>
            </button>
          </fieldset>
        </section>
      </div>
    </main>
  );
}
