async function copyBoardAsImage(scenario, printFriendly) {
    const size = 1200;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");

    async function loadImage(src) {
        const image = new Image();
        image.src = src;
        await image.decode();
        return image;
    }

    if (!printFriendly) {
        const background = await loadImage("/images/board.png");
        context.drawImage(background, 0, 0, size, size);
    } else {
        context.fillStyle = "#f2f2f2";
        context.fillRect(0, 0, size, size);
    }

    for (const marker of scenario.zones ?? []) {
        const image = await loadImage(
            `/images/zones${printFriendly ? "/print-friendly" : ""}/${marker.size}-${marker.alignment}.svg`,
        );
        const x = (marker.xy[0] / 24) * size;
        const y = (marker.xy[1] / 24) * size;
        const markerSize = (marker.size / 24) * size;
        context.drawImage(image, x, y, markerSize, markerSize);
    }

    for (const marker of scenario.objectives ?? []) {
        const image = await loadImage(
            `/images/objectives${printFriendly ? "/print-friendly" : ""}/${marker.size}-${marker.alignment}.svg`,
        );
        const markerSize = ((50 / 25.4) / 24) * size;
        const x = (marker.xy[0] / 24) * size - markerSize / 2;
        const y = (marker.xy[1] / 24) * size - markerSize / 2;
        context.drawImage(image, x, y, markerSize, markerSize);
    }

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));

    if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        return;
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "scenario-board.png";
    link.click();
    URL.revokeObjectURL(url);
}

export { copyBoardAsImage };
