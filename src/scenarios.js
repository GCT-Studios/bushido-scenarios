import { parse } from "yaml";

export async function loadScenarioFiles() {
  const manifestResponse = await fetch("/scenarios/manifest.yaml");
  if (!manifestResponse.ok) {
    throw new Error(`Could not load scenarios/manifest.yaml (${manifestResponse.status})`);
  }

  const manifest = parse(await manifestResponse.text());
  if (!Array.isArray(manifest) || manifest.length === 0) {
    throw new Error("scenarios/manifest.yaml contains no scenario files");
  }

  const sources = manifest.map((entry) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      throw new Error("Each manifest item must map a display name to a filename");
    }

    const [[label, filename]] = Object.entries(entry);
    if (
      typeof label !== "string" ||
      typeof filename !== "string" ||
      !/^[^/]+\.ya?ml$/i.test(filename)
    ) {
      throw new Error(`Invalid scenario source in manifest: ${label}`);
    }

    return { label, filename };
  });

  const scenarioGroups = {};
  const scenarios = {};

  await Promise.all(sources.map(async ({ label, filename }) => {
    const response = await fetch(`/scenarios/${encodeURIComponent(filename)}`);
    if (!response.ok) {
      throw new Error(`Could not load ${filename} (${response.status})`);
    }

    const parsed = parse(await response.text());
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error(`${filename} contains no scenario data`);
    }

    const entries = Object.entries(parsed).map(([id, scenario]) => [
      `${filename}:${id}`,
      scenario,
    ]);
    if (entries.length === 0) {
      throw new Error(`${filename} contains no scenario data`);
    }

    scenarioGroups[label] = entries;
    for (const [id, scenario] of entries) scenarios[id] = scenario;
  }));

  return { scenarios, scenarioGroups };
}
