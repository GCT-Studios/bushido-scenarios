import { parse } from "yaml";

export async function loadScenarioFiles() {
  const manifestResponse = await fetch("/scenarios/manifest.json");
  if (!manifestResponse.ok) {
    throw new Error(`Could not load scenarios/manifest.json (${manifestResponse.status})`);
  }

  const filenames = await manifestResponse.json();
  if (!Array.isArray(filenames) || filenames.length === 0) {
    throw new Error("scenarios/manifest.json contains no scenario files");
  }

  const scenarioGroups = {};
  const scenarios = {};

  await Promise.all(filenames.map(async (filename) => {
    if (typeof filename !== "string" || !/^[^/]+\.ya?ml$/i.test(filename)) {
      throw new Error(`Invalid scenario filename in manifest: ${filename}`);
    }

    const response = await fetch(`/scenarios/${encodeURIComponent(filename)}`);
    if (!response.ok) {
      throw new Error(`Could not load ${filename} (${response.status})`);
    }

    const parsed = parse(await response.text());
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error(`${filename} contains no scenario data`);
    }

    const entries = Object.entries(parsed).map(([id, scenario]) => {
      const uniqueId = `${filename}:${id}`;
      return [uniqueId, scenario];
    });
    if (entries.length === 0) {
      throw new Error(`${filename} contains no scenario data`);
    }

    scenarioGroups[filename] = entries;
    for (const [id, scenario] of entries) scenarios[id] = scenario;
  }));

  return { scenarios, scenarioGroups };
}
