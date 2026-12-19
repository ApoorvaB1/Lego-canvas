// Turns a canvas drawing into a coarse grid of LEGO-style "studs".
// Each cell is either null (empty) or the average [r, g, b] colour of its ink.
// Nothing is drawn back onto the canvas.
//
// canvas         - an HTMLCanvasElement to read from
// studSize       - side length, in pixels, of each square cell
// fillThreshold - minimum fraction (0..1) of a cell's pixels that must contain ink
//                  before the cell counts as filled (spelling matches the spec)
export function sampleCanvasToGrid(canvas, studSize = 12, fillThreshold = 0.15) {
    const ctx = canvas.getContext('2d');
    const { width, height } = canvas;

    // One getImageData call for the whole canvas. Reading pixels is the slow
    // part, so we do it once and index into the buffer afterwards.
    // The buffer is a flat array: 4 values (r, g, b, a) per pixel, row by row.
    const { data } = ctx.getImageData(0, 0, width, height);

    // Only full squares are used. Math.floor drops any partial strip on the right or bottom edge.
    const cols = Math.floor(width / studSize);
    const rows = Math.floor(height / studSize);

    // Number of pixels in one square. Used as the denominator for the fill ratio.
    const cellArea = studSize * studSize;

    const grid = [];
    for (let row = 0; row < rows; row++) {
        const gridRow = [];
        for (let col = 0; col < cols; col++) {
            // Top-left pixel of this square in canvas coordinates.
            const startX = col * studSize;
            const startY = row * studSize;

            let inkCount = 0; // pixels that count as ink
            let sumR = 0;     // running totals for the colour average
            let sumG = 0;
            let sumB = 0;

            for (let dy = 0; dy < studSize; dy++) {
                for (let dx = 0; dx < studSize; dx++) {
                    // Convert (x, y) to a flat index. Each pixel takes 4 slots,
                    // so multiply the pixel number by 4 to get the red channel.
                    const i = ((startY + dy) * width + (startX + dx)) * 4;

                    // Alpha at or below 20 is treated as empty, so faint anti-aliasing is ignored.
                    if (data[i + 3] <= 20) continue;

                    inkCount++;
                    sumR += data[i];
                    sumG += data[i + 1];
                    sumB += data[i + 2];
                }
            }

            // Fill ratio = ink pixels / all pixels in the square.
            // Below the threshold (or no ink at all) the cell is empty.
            const fillRatio = inkCount / cellArea;
            if (inkCount === 0 || fillRatio < fillThreshold) {
                gridRow.push(null);
            } else {
                // Average colour = total of each channel / number of ink pixels.
                // Math.round keeps every channel an integer from 0 to 255.
                gridRow.push([
                    Math.round(sumR / inkCount),
                    Math.round(sumG / inkCount),
                    Math.round(sumB / inkCount),
                ]);
            }
        }
        grid.push(gridRow);
    }

    return grid; // grid[row][col] -> null | [r, g, b]
}
