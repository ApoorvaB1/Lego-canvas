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

// ---------------------------------------------------------------------------
// LEGO palette and colour matching
// ---------------------------------------------------------------------------

// The 7 pen colours plus White and Light Bluish Gray (for shading on the MF DOOM mask).
// r, g, b are the hex values split into 0-255 channels.
export const LEGO_PALETTE = [
    { name: 'Bright Red',        hex: '#C91A09', r: 201, g: 26,  b: 9   },
    { name: 'Bright Blue',       hex: '#0055BF', r: 0,   g: 85,  b: 191 },
    { name: 'Bright Yellow',     hex: '#F2CD37', r: 242, g: 205, b: 55  },
    { name: 'Bright Green',      hex: '#237841', r: 35,  g: 120, b: 65  },
    { name: 'Orange',            hex: '#FE8A18', r: 254, g: 138, b: 24  },
    { name: 'Dark Bluish Gray',  hex: '#6C6E68', r: 108, g: 110, b: 104 },
    { name: 'Black',             hex: '#05131D', r: 5,   g: 19,  b: 29  },
    { name: 'White',             hex: '#FFFFFF', r: 255, g: 255, b: 255 },
    { name: 'Light Bluish Gray', hex: '#A0A5A9', r: 160, g: 165, b: 169 },
];

// Finds the palette colour nearest to an RGB value.
// Accepts [r, g, b] (what sampleCanvasToGrid returns) or { r, g, b }.
// Distance is the squared 3D RGB distance dr*dr + dg*dg + db*db. The square root is
// skipped because it doesn't change which colour is closest.
export function findClosestLegoColor(rgb) {
    const [r, g, b] = Array.isArray(rgb) ? rgb : [rgb.r, rgb.g, rgb.b];

    let closest = LEGO_PALETTE[0];
    let bestDistance = Infinity;
    for (const color of LEGO_PALETTE) {
        const dr = r - color.r;
        const dg = g - color.g;
        const db = b - color.b;
        const distance = dr * dr + dg * dg + db * db;
        if (distance < bestDistance) {
            bestDistance = distance;
            closest = color;
        }
    }
    return closest;
}

// Maps every filled cell in a grid from sampleCanvasToGrid to its nearest LEGO colour object.
// Empty (null) cells stay null, and the grid shape is unchanged.
export function mapGridToLegoColors(grid) {
    return grid.map((row) =>
        row.map((cell) => (cell === null ? null : findClosestLegoColor(cell)))
    );
}

// ---------------------------------------------------------------------------
// Greedy brick packing (Step 3). Computes placements only; nothing is drawn.
// ---------------------------------------------------------------------------

// Brick shapes, largest area first. w is the width in columns, h is the height in rows.
// Both orientations of each shape are listed, so 2x4 and 4x2 are tried separately.
export const BRICK_SIZES = [
    { w: 2, h: 4 }, // area 8
    { w: 4, h: 2 }, // area 8
    { w: 2, h: 2 }, // area 4
    { w: 1, h: 4 }, // area 4
    { w: 4, h: 1 }, // area 4
    { w: 1, h: 2 }, // area 2
    { w: 2, h: 1 }, // area 2
    { w: 1, h: 1 }, // area 1
];

// Greedy packing. Takes the grid from mapGridToLegoColors (palette object or null per cell).
// Scans top-to-bottom, left-to-right. At each unused, coloured cell it tries the sizes in
// BRICK_SIZES order and places the first brick that fits. A brick fits when:
//   1. it stays inside the grid (row + h <= rows and col + w <= cols), and
//   2. every cell it covers is unused and has the same colour (same hex) as the start cell.
// Because 1x1 always fits, every coloured cell ends up covered by some brick.
// Returns an array of { row, col, w, h, color } in placement order.
export function packBricks(legoGrid) {
    const rows = legoGrid.length;
    const cols = rows > 0 ? legoGrid[0].length : 0;

    // used[row][col] is true once a brick covers that cell. Same shape as the grid.
    const used = legoGrid.map((row) => row.map(() => false));
    const bricks = [];

    for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
            const color = legoGrid[row][col];
            if (color === null || used[row][col]) continue;

            for (const { w, h } of BRICK_SIZES) {
                // Check bounds first so we never read outside the grid.
                if (row + h > rows || col + w > cols) continue;

                // Every covered cell must be unused and match the start cell's colour.
                let fits = true;
                for (let dr = 0; dr < h && fits; dr++) {
                    for (let dc = 0; dc < w && fits; dc++) {
                        const cell = legoGrid[row + dr][col + dc];
                        if (used[row + dr][col + dc] || cell === null || cell.hex !== color.hex) {
                            fits = false;
                        }
                    }
                }
                if (!fits) continue;

                // Mark the covered cells as used, then record the brick.
                for (let dr = 0; dr < h; dr++) {
                    for (let dc = 0; dc < w; dc++) {
                        used[row + dr][col + dc] = true;
                    }
                }
                bricks.push({ row, col, w, h, color });
                break; // first fitting size wins
            }
        }
    }

    return bricks;
}

// ---------------------------------------------------------------------------
// Rendering. Draws the packed bricks onto the canvas.
// ---------------------------------------------------------------------------

// Clears the canvas and draws each brick with a bevel and a stud on every grid cell it covers.
// Each brick occupies w * h cells; each cell is studSize pixels square.
// ctx.save() and ctx.restore() keep the styles set here from leaking into later drawing.
export function renderLegoBoard(canvas, bricks, studSize = 12) {
    const ctx = canvas.getContext('2d');

    // Clear the whole canvas before drawing the board.
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    for (const { row, col, w, h, color } of bricks) {
        // Pixel position and size of this brick. A brick's size is its cell count times studSize.
        const x = col * studSize;
        const y = row * studSize;
        const bw = w * studSize;
        const bh = h * studSize;

        // 1. Base rectangle in the brick's colour.
        ctx.fillStyle = color.hex;
        ctx.fillRect(x, y, bw, bh);

        // 2. Bevel. Lines sit at 0.5px inside the edge so a 1px stroke fills exactly one pixel row or column.
        ctx.lineWidth = 1;

        // Highlight on the top and left edges.
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.moveTo(x + 0.5, y + bh);
        ctx.lineTo(x + 0.5, y + 0.5);
        ctx.lineTo(x + bw, y + 0.5);
        ctx.stroke();

        // Shadow on the bottom and right edges.
        ctx.strokeStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.moveTo(x + bw - 0.5, y);
        ctx.lineTo(x + bw - 0.5, y + bh - 0.5);
        ctx.lineTo(x, y + bh - 0.5);
        ctx.stroke();

        // Thin dark border around the whole brick, so neighbouring bricks of one colour stay separate.
        ctx.strokeStyle = 'rgba(0,0,0,0.25)';
        ctx.strokeRect(x + 0.5, y + 0.5, bw - 1, bh - 1);

        // 3. Studs: one per covered cell, centred in that cell.
        const studRadius = studSize * 0.28;
        const highlightRadius = studRadius * 0.7;
        for (let sr = 0; sr < h; sr++) {
            for (let sc = 0; sc < w; sc++) {
                const cx = x + sc * studSize + studSize / 2;
                const cy = y + sr * studSize + studSize / 2;

                // Shadow: the same circle, offset 1px down and right.
                ctx.beginPath();
                ctx.arc(cx + 1, cy + 1, studRadius, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(0,0,0,0.3)';
                ctx.fill();

                // Stud body in the brick's colour.
                ctx.beginPath();
                ctx.arc(cx, cy, studRadius, 0, Math.PI * 2);
                ctx.fillStyle = color.hex;
                ctx.fill();

                // Highlight: a small arc inside the top-left of the stud.
                ctx.beginPath();
                ctx.arc(cx, cy, highlightRadius, Math.PI, Math.PI * 1.5);
                ctx.strokeStyle = 'rgba(255,255,255,0.35)';
                ctx.lineWidth = Math.max(1, studSize * 0.08);
                ctx.lineCap = 'round';
                ctx.stroke();
            }
        }
    }
    ctx.restore();
}
