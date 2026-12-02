export const BOARD_SIZE = 24;
export const MM_PER_INCH = 25.4;
export const ALIGNMENTS = ["friendly", "neutral", "enemy"];

export function clone(value) {
    return structuredClone(value);
}

export function percent(value) {
    return `${(value / BOARD_SIZE) * 100}%`;
}

export function markerStyle(position, sizeInches, centered = false) {
    const [x, y] = position.xy;

    return {
        left: percent(x),
        top: percent(y),
        width: percent(sizeInches),
        height: percent(sizeInches),
        ...(centered ? { transform: "translate(-50%, -50%)" } : {}),
    };
}

export function createEmptyScenario() {
    return {
        title: "Untitled scenario",
        objectives: { size: 30, positions: [] },
        zones: { size: 4, positions: [] },
        vim: false,
        length: { mode: "fixed", turns: 6 },
        interactions: [],
        vps: [],
        rules: [],
    };
}

export function updateMarker(section, index, patch) {
    if (!section) return section;

    return {
        ...section,
        positions: (section.positions ?? []).map((marker, markerIndex) =>
        markerIndex === index ? { ...marker, ...patch } : marker,
        ),
    };
}

export function updateListItem(items = [], index, patch) {
    return items.map((item, itemIndex) =>
    itemIndex === index ? { ...item, ...patch } : item,
    );
}

export function parseSavedCustomScenarios() {
    try {
        const value = JSON.parse(
            localStorage.getItem("custom-scenarios") ?? "{}",
        );
        return value && typeof value === "object" ? value : {};
    } catch {
        return {};
    }
}

export function saveCustomScenarios(customScenarios) {
    localStorage.setItem(
        "custom-scenarios",
        JSON.stringify(customScenarios),
    );
}
