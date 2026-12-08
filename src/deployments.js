const deploymentOptions = [
    { value: "Baseline", players: [2, 3, 4] },
{ value: "Baseline Teams", players: [4] },
{ value: "Corner Square", players: [2, 4] },
{ value: "Corner Square Teams", players: [4] },
{ value: "Corner Edge", players: [2, 4] },
{ value: "Asymmetrical Last Stand", setup: "Asymmetrical" },
{ value: "Asymmetrical Ambush", setup: "Asymmetrical" },
{ value: "Asymmetrical Raid", setup: "Asymmetrical" },
];

export function getDeploymentOptions(format = {}) {
    return deploymentOptions.filter((option) =>
    option.setup
    ? format.setup === option.setup
    : option.players.includes(Number(format.players)),
    );
}

export function getDeploymentImage(deployment, format = {}) {
    if (deployment == null || deployment === "") return null;

    const key = String(deployment)
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");

    const players = Number(format.players);
    let filename;

    if (format.setup === "Asymmetrical") {
        const asymmetricalFiles = {
            "asymmetrical last stand": "asymmetrical-last_stand.svg",
            "last stand": "asymmetrical-last_stand.svg",
            "asymmetrical ambush": "asymmetrical-ambush.svg",
            ambush: "asymmetrical-ambush.svg",
            "asymmetrical raid": "asymmetrical-raid.svg",
            raid: "asymmetrical-raid.svg",
        };

        filename = asymmetricalFiles[key];
    } else {
        const files = {
            baseline: {
                2: "baseline-2.svg",
                3: "baseline-3.svg",
                4: "baseline-4.svg",
            },
            "baseline teams": { 4: "baseline-teams.svg" },
            "corner square": {
                2: "corner_square-2.svg",
                4: "corner_square-4.svg",
            },
            "corner square teams": { 4: "corner_square-teams.svg" },
            "corner edge": {
                2: "corner_edge-2.svg",
                4: "corner_edge-4.svg",
            },
        };

        filename = files[key]?.[players];
    }

    return filename ? `/images/deployments/${filename}` : null;
}
