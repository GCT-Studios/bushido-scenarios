import { useEffect, useState } from "react";
import { parse } from "yaml";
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
  updateMarker,
} from "./scenarioFunctions";
import "./App.css";

export default function App() {
  const [scenarios, setScenarios] = useState(null);
  const [customScenarios, setCustomScenarios] = useState({});
  const [selectedId, setSelectedId] = useState("");
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);

  const isCustomScenario = selectedId.startsWith("custom-");

  useEffect(() => {
    if (!loaded || !isCustomScenario || !draft) return;

    setCustomScenarios((current) => ({
      ...current,
      [selectedId]: draft,
    }));
  }, [draft, selectedId, loaded, isCustomScenario]);

  useEffect(() => {
    if (!loaded) return;

    try {
      localStorage.setItem("custom-scenarios", JSON.stringify(customScenarios));
    } catch {
      setError("Could not save custom scenarios in this browser.");
    }
  }, [customScenarios, loaded]);

  function createCustomScenario() {
    const id = `custom-${crypto.randomUUID()}`;
    const scenario = {
      title: "Untitled scenario",
      objectives: { size: 30, positions: [] },
      zones: { size: 4, positions: [] },
      vim: false,
      length: { mode: "fixed", turns: 6 },
      interactions: [],
      vps: [],
      rules: [],
    };

    setCustomScenarios((current) => ({ ...current, [id]: scenario }));
    setSelectedId(id);
    setDraft(structuredClone(scenario));
  }

  function deleteCustomScenario() {
    if (!isCustomScenario) return;

    const confirmed = window.confirm(
      `Delete "${draft.title || "Untitled scenario"}"?`,
    );
    if (!confirmed) return;

    setCustomScenarios((current) => {
      const next = { ...current };
      delete next[selectedId];
      return next;
    });

    const firstDefaultId = Object.keys(scenarios)[0];
    setSelectedId(firstDefaultId);
    setDraft(clone(scenarios[firstDefaultId]));
  }

  useEffect(() => {
    fetch("/scenarios.yaml")
    .then((response) => {
      if (!response.ok) {
        throw new Error(
          `Could not load scenarios.yaml (${response.status})`,
        );
      }
      return response.text();
    })
    .then((text) => {
      const parsed = parse(text);

      if (!parsed || typeof parsed !== "object" || Object.keys(parsed).length === 0) {
        throw new Error("scenarios.yaml contains no scenario data");
      }

      let savedCustomScenarios = {};

      try {
        savedCustomScenarios = JSON.parse(
          localStorage.getItem("custom-scenarios") ?? "{}",
        );
      } catch {
        // Ignore invalid saved data and start with no custom scenarios.
      }

      const firstId = Object.keys(parsed)[0];

      setScenarios(parsed);
      setCustomScenarios(savedCustomScenarios);
      setSelectedId(firstId);
      setDraft(structuredClone(parsed[firstId]));
      setLoaded(true);
    })
    .catch((err) => setError(err.message));
  }, []);

  function selectScenario(id) {
    const scenario = customScenarios[id] ?? scenarios[id];
    if (!scenario) return;

    setSelectedId(id);
    setDraft(clone(scenario));
  }

  function updateDraft(patch) {
    setDraft((current) => ({ ...current, ...patch }));
  }

  function updateLength(field, value) {
    setDraft((current) => ({
      ...current,
      length: {
        ...current.length,
        [field]: field === "turns" ? Number(value) : value,
      },
    }));
  }

  function updateMarkerCoordinate(kind, index, coordinateIndex, value) {
    const marker = draft[kind].positions[index];
    const xy = [...marker.xy];
    xy[coordinateIndex] = Number(value);

    updateMarker(kind, index, { xy });
  }

  function updateMarkerSize(kind, value) {
    setDraft((current) => ({
      ...current,
      [kind]: {
        ...current[kind],
        size: Number(value),
      },
    }));
  }

  function addMarker(kind) {
    setDraft((current) => {
      const section = current[kind] ?? { size: kind === "zones" ? 4 : 30 };

      return {
        ...current,
        [kind]: {
          ...section,
          positions: [
            ...(section.positions ?? []),
             { xy: [12, 12], alignment: "neutral" },
          ],
        },
      };
    });
  }

  function removeMarker(kind, index) {
    setDraft((current) => ({
      ...current,
      [kind]: {
        ...current[kind],
        positions: current[kind].positions.filter(
          (_marker, markerIndex) => markerIndex !== index,
        ),
      },
    }));
  }

  function updateInteraction(index, patch) {
    setDraft((current) => ({
      ...current,
      interactions: current.interactions.map((interaction, interactionIndex) =>
      interactionIndex === index
      ? { ...interaction, ...patch }
      : interaction,
      ),
    }));
  }

  function addInteraction() {
    setDraft((current) => ({
      ...current,
      interactions: [
        ...(current.interactions ?? []),
                           { action: "influence", type: "simple" },
      ],
    }));
  }

  function removeInteraction(index) {
    setDraft((current) => ({
      ...current,
      interactions: current.interactions.filter(
        (_interaction, interactionIndex) => interactionIndex !== index,
      ),
    }));
  }

  function updateVp(index, value) {
    setDraft((current) => ({
      ...current,
      vps: current.vps.map((vp, vpIndex) => (vpIndex === index ? value : vp)),
    }));
  }

  function addVp() {
    setDraft((current) => ({
      ...current,
      vps: [...(current.vps ?? []), ""],
    }));
  }

  function removeVp(index) {
    setDraft((current) => ({
      ...current,
      vps: current.vps.filter((_vp, vpIndex) => vpIndex !== index),
    }));
  }

  function updateRule(index, patch) {
    setDraft((current) => ({
      ...current,
      rules: current.rules.map((rule, ruleIndex) => {
        if (ruleIndex !== index) return rule;
        const normalized = typeof rule === "string" ? { rule } : rule;
        return { ...normalized, ...patch };
      }),
    }));
  }

  function addRule() {
    setDraft((current) => ({
      ...current,
      rules: [...(current.rules ?? []), { rule: "" }],
    }));
  }

  function removeRule(index) {
    setDraft((current) => ({
      ...current,
      rules: current.rules.filter((_rule, ruleIndex) => ruleIndex !== index),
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
    <label>
    Scenario
    <select
    value={selectedId}
    onChange={(event) => selectScenario(event.target.value)}
    >
    <optgroup label="Default scenarios">
    {Object.entries(scenarios).map(([id, scenario]) => (
      <option key={id} value={id}>
      {scenario.title ?? id}
      </option>
    ))}
    </optgroup>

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

    {!isCustomScenario && (
      <button type="button" onClick={resetDraft}>
      Reset to defaults
      </button>
    )}

    <button type="button" onClick={createCustomScenario}>
    Create custom scenario
    </button>

    {isCustomScenario && (
      <button type="button" className="danger-button" onClick={deleteCustomScenario}>
      Delete custom scenario
      </button>
    )}
    </div>

    <div className="workspace">
    <section className="editor" aria-label="Scenario settings">
    <label>
    Display title
    <input
    type="text"
    value={draft.title ?? ""}
    placeholder={selectedId}
    onChange={(event) => updateDraft({ title: event.target.value })}
    />
    </label>

    <label className="checkbox-label">
    <input
    type="checkbox"
    checked={Boolean(draft.vim)}
    onChange={(event) => updateDraft({ vim: event.target.checked })}
    />
    VIM
    </label>

    {draft.length && (
      <fieldset>
      <legend>Game Length</legend>

      <label>
      <select
      value={draft.length.mode}
      onChange={(event) =>
        updateLength("mode", event.target.value)
      }
      >
      <option value="fixed">Fixed</option>
      <option value="variable">Variable</option>
      </select>
      </label>

      <label>
      <input
      type="number"
      min="1"
      value={draft.length.turns}
      onChange={(event) =>
        updateLength("turns", event.target.value)
      }
      />
      </label>
      </fieldset>
    )}

    {["objectives", "zones"].map((kind) => {
      const section = draft[kind];
      if (!section) return null;

      const isObjective = kind === "objectives";

      return (
        <fieldset key={kind}>
        <legend>{isObjective ? "Objectives" : "Zones"}</legend>

        <label>
        Size
        <select
        type="number"
        min="1"
        value={section.size}
        onChange={(event) =>
          updateMarkerSize(kind, event.target.value)
        }
        >
        <option value="30">30mm</option>
        <option value="50">50mm</option>
        </select>
        </label>

        {(section.positions ?? []).map((marker, index) => (
          <div className="marker-editor" key={`${kind}-${index}`}>
          <p className="component-title">
          {isObjective ? "Objective" : "Zone"} {index + 1}
          <button
          type="button"
          className="secondary-button danger-button"
          onClick={() => removeMarker(kind, index)}
          >
          X
          </button>
          </p>
          <div className="coordinate-fields">
          <label>
          X {isObjective ? "centre" : "top-left"} "
          <input
          type="number"
          min="0"
          max={BOARD_SIZE}
          step="0.1"
          value={marker.xy[0]}
          onChange={(event) =>
            updateMarkerCoordinate(
              kind,
              index,
              0,
              event.target.value,
            )
          }
          />
          </label>

          <label>
          Y {isObjective ? "centre" : "top-left"} "
          <input
          type="number"
          min="0"
          max={BOARD_SIZE}
          step="0.1"
          value={marker.xy[1]}
          onChange={(event) =>
            updateMarkerCoordinate(
              kind,
              index,
              1,
              event.target.value,
            )
          }
          />
          </label>
          </div>

          <label>
          <select
          value={marker.alignment}
          onChange={(event) =>
            updateMarker(kind, index, {
              alignment: event.target.value,
            })
          }
          >
          {ALIGNMENTS.map((alignment) => (
            <option key={alignment} value={alignment}>
            {alignment}
            </option>
          ))}
          </select>
          </label>
          </div>
        ))}

        <button type="button" onClick={() => addMarker(kind)}>
        Add {isObjective ? "objective" : "zone"}
        </button>
        </fieldset>
      );
    })}

    <fieldset>
    <legend>Interactions</legend>

    {(draft.interactions ?? []).map((interaction, index) => (
      <div className="list-editor" key={`interaction-${index}`}>
      <label>
      <p className="component-title">
      Action
      <button
      type="button"
      className="secondary-button danger-button"
      onClick={() => removeInteraction(index)}
      >
      X
      </button>
      </p>
      <input
      value={interaction.action ?? ""}
      onChange={(event) =>
        updateInteraction(index, { action: event.target.value })
      }
      />
      </label>

      <label>
      <input
      value={interaction.type ?? ""}
      onChange={(event) =>
        updateInteraction(index, { type: event.target.value })
      }
      />
      </label>

      <label>
      Quantity (optional)
      <input
      type="number"
      value={interaction.quantity ?? ""}
      onChange={(event) =>
        updateInteraction(index, {
          quantity:
          event.target.value === ""
          ? undefined
          : Number(event.target.value),
        })
      }
      />
      </label>
      </div>
    ))}

    <button type="button" onClick={addInteraction}>
    Add interaction
    </button>
    </fieldset>

    <fieldset>
    <legend>Victory Points</legend>

    {(draft.vps ?? []).map((vp, index) => (
      <div className="list-editor" key={`vp-${index}`}>
      <label>
      <p className="component-title">
      VP condition {index + 1}
      <button
      type="button"
      className="secondary-button danger-button"
      onClick={() => removeVp(index)}
      >
      X
      </button>
      </p>
      <textarea
      rows="2"
      value={vp}
      onChange={(event) => updateVp(index, event.target.value)}
      />
      </label>
      </div>
    ))}

    <button type="button" onClick={addVp}>
    Add VP condition
    </button>
    </fieldset>

    <fieldset>
    <legend>Rules</legend>

    {(draft.rules ?? []).map((originalRule, index) => {
      const rule =
      typeof originalRule === "string"
      ? { rule: originalRule }
      : originalRule;

      return (
        <div className="list-editor" key={`rule-${index}`}>
        <label>
        <p className="component-title">
        Rule type
        <button
        type="button"
        className="secondary-button danger-button"
        onClick={() => removeRule(index)}
        >
        X
        </button>
        </p>
        <input
        value={rule.rule ?? ""}
        onChange={(event) =>
          updateRule(index, { rule: event.target.value })
        }
        />
        </label>

        <label>
        Description (optional)
        <textarea
        rows="2"
        value={rule.description ?? ""}
        onChange={(event) =>
          updateRule(index, {
            description: event.target.value,
          })
        }
        />
        </label>

        <label>
        Turns (optional, comma-separated)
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
        </label>
        </div>
      );
    })}

    <button type="button" onClick={addRule}>
    Add rule
    </button>
    </fieldset>
    </section>

    <section className="preview-column" aria-label="Scenario preview">
    <h2>{title}</h2>

    <div
    className="preview"
    role="img"
    aria-label={`${title} scenario preview`}
    >
    {draft.objectives?.positions?.map((position, index) => (
      <img
      key={`objective-${index}`}
      className="marker objective"
      src={`/images/objectives/${draft.objectives.size}-${position.alignment}.svg`}
      alt=""
      style={markerStyle(
        position,
        draft.objectives.size / MM_PER_INCH,
        true,
      )}
      />
    ))}

    {draft.zones?.positions?.map((position, index) => (
      <img
      key={`zone-${index}`}
      className="marker zone"
      src={`/images/zones/${draft.zones.size}-${position.alignment}.svg`}
      alt=""
      style={markerStyle(position, draft.zones.size)}
      />
    ))}
    </div>
    </section>
    </div>
    </main>
  );
}
