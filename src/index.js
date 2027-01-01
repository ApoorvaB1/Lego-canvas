import React, { useState, useEffect, useRef } from "react"; // import more libraries from react
import ReactDOM from "react-dom";
import styles from './styles.js';
import { sampleCanvasToGrid, mapGridToLegoColors, packBricks, renderLegoBoard } from "./legoEngine.js";



const sizeEnum = {
    'teeny-tiny': [240, 116],
    small: [800, 480],
    medium: [1024, 576],
    large: [1280, 720],
    'absolute unit': [1920, 1080],
    'gargantuan beast': [4024, 2124]
};

const turtle = {
    x: 360, // dimensions, potentially add a new dimension z? turtle can fly out, color whole screen?
    y: 200,
    angle: 0,
    penDown: true,
    penColor: '#000000',
    lineWidth: 2
};
const legoColors = [
    { name: 'Bright Red', hex: '#C91A09' },
    { name: 'Bright Blue', hex: '#0055BF' },
    { name: 'Bright Yellow', hex: '#F2CD37' },
    { name: 'Bright Green', hex: '#237841' },
    { name: 'Orange', hex: '#FE8A18' },
    { name: 'Dark Bluish Gray', hex: '#6C6E68' },
    { name: 'Black', hex: '#05131D' },
];
const lineWidthOptions = [
    { name: 'Thin', value: 2 },
    { name: 'Medium', value: 5 },
    { name: 'Thick', value: 10 },
];
turtle.penColor = legoColors[6].hex;
const moveArray = ['shiftLeft', 'shiftRight', 'shiftUp', 'shiftDown'];

function ReactRoot(){
    const [size, setSize] = useState('small');

    // turtle position
    const [x, setX] = useState(turtle.x);
    const [y, setY] = useState(turtle.y);
    const [angle, setAngle] = useState(turtle.angle);
    const [penColor, setPenColor] = useState(turtle.penColor);
    const [lineWidth, setLineWidth] = useState(turtle.lineWidth);
    const [turtleStyle, setTurtleStyle] = useState('classic');
    // While the LEGO board is showing, only Reset Canvas and the mode toggle stay usable.
    const legoLocked = turtleStyle === 'lego';
    const canvasRef = useRef(null);
    const savedDrawingRef = useRef(null); // pixels saved before entering LEGO mode

    useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas && canvas.getContext) {
        turtle.ct = canvas.getContext("2d");
    }
}, []);
        // with setInterval in the loop, it will keep making brand new background timer
    const syncTurtle = () => { // use hekper function instead
        setX(turtle.x);
        setY(turtle.y);
        setAngle(turtle.angle);
        setPenColor(turtle.penColor);
        setLineWidth(turtle.lineWidth);
    };
    useEffect(() => {
    const [w, h] = sizeEnum[size];
    turtle.x = Math.floor(w / 2);
    turtle.y = Math.floor(h / 2);
    turtle.angle = 0;
    syncTurtle();
}, [size]); // re-runs the block everytime user changes canvas size

    const runAction = (action) => {
        action();
        syncTurtle();

    };


    const clearCanvas =  () => { 
        const canvas = canvasRef.current;
    if (canvas && canvas.getContext) {
        const context = canvas.getContext("2d");
        context.clearRect(0, 0, canvas.width, canvas.height);
        turtle.x = Math.floor(canvas.width / 2);
        turtle.y = Math.floor(canvas.height / 2);
        turtle.angle = 0;
        syncTurtle();
    }
};
    const handleToggleLegoMode = () => {
    if (turtleStyle === 'classic') {
        // Switching INTO LEGO Visualizer mode
        setTurtleStyle('lego');

        const canvas = canvasRef.current;
        if (canvas) {
            // Save the current drawing so it can be restored when leaving LEGO mode.
            const ctx = canvas.getContext('2d');
            savedDrawingRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);

            const grid = sampleCanvasToGrid(canvas);
            const filledSquares = grid.flat().filter(Boolean).length;
            console.log(`Grid: ${grid.length} rows x ${grid[0].length} cols | Colored squares: ${filledSquares}`);
            console.log(grid);

            // Map each filled square to its nearest LEGO colour, then count matches per colour name.
            const legoGrid = mapGridToLegoColors(grid);
            const breakdown = {};
            legoGrid.flat().forEach((cell) => {
                if (cell) breakdown[cell.name] = (breakdown[cell.name] || 0) + 1;
            });
            console.log('LEGO colour breakdown:', breakdown);

            // Greedy packing: each brick covers w * h studs.
            const bricks = packBricks(legoGrid);
            const totalStuds = legoGrid.flat().filter(Boolean).length;
            const totalBricks = bricks.length;
            const piecesSaved = totalStuds > 0 ? ((totalStuds - totalBricks) / totalStuds) * 100 : 0;
            console.log(
                `Bricks packed: ${totalBricks} vs colored studs: ${totalStuds} | pieces saved: ${piecesSaved.toFixed(1)}%`
            );

            // Every coloured stud must be covered by exactly one brick.
            const coveredStuds = bricks.reduce((sum, b) => sum + b.w * b.h, 0);
            console.assert(
                coveredStuds === totalStuds,
                `Brick coverage mismatch: bricks cover ${coveredStuds} studs, expected ${totalStuds}`
            );

            // Draw the LEGO board over the canvas (this clears the original drawing).
            renderLegoBoard(canvas, bricks);
        }
    } else {
        // Switching BACK to regular Triangle Turtle mode
        setTurtleStyle('classic');

        // Put the saved drawing back, if we have one.
        const canvas = canvasRef.current;
        if (canvas && savedDrawingRef.current) {
            const ctx = canvas.getContext('2d');
            ctx.putImageData(savedDrawingRef.current, 0, 0);
        }
    }
};
    const handleLegoVisualize = () => {
        const canvas = canvasRef.current;
        if(!canvas) return;

        const grid = sampleCanvasToGrid(canvas);
        const filledSquares = grid.flat().filter(Boolean).length;
        console.log(`Grid size: ${grid.length} rows x ${grid[0].length} cols`);
        console.log(`Colored squares: ${filledSquares}`);
        console.log(grid);
    };


    console.log('turtle X:', turtle.x, ' Y:', turtle.y, ' angle:', turtle.angle );
    const width = sizeEnum[size][0];
    const height = sizeEnum[size][1];
    return (
        <div style={styles.root}>
            <div style={styles.header}>
                <h1 style={styles.ellipseText}>
                    Internship Whitespace
                </h1>
                <div style={styles.stack}>
                    <h4>
                        Canvas Size:
                    </h4>
                    <div style={styles.row}>
                        {Object.keys(sizeEnum).map((key) =>
                            <button
                                key={key}
                                onClick={() => {setSize(key)}}
                                disabled={legoLocked}
                                style={{
                                    ...styles.button,
                                    backgroundColor: key === size && '#C9C7C5',
                                    cursor: key !== size && 'pointer',
                                }}
                            >
                                {key}
                            </button>
                        )}
                    </div>
                </div>
            </div>
            <div style={styles.column}>
                <button
                    onClick={clearCanvas}
                    style={styles.button}
                >
                    Reset Canvas
                </button>
                <div style={{...(turtleStyle === 'lego' ? styles.LegocanvasWrapper : styles.canvasWrapper), width: width + 2, height: height + 2 }}>
                    <div
                        style={{
                            ...(turtleStyle === 'lego' ? styles.Legoturtle : styles.turtle),
                            left: x,
                            top: y,
                            transform: `rotate(${angle}DEG)`,
                        }}
                    />
                    <canvas
                        ref={canvasRef}
                        id="myDrawing"
                        width={width}
                        height={height}
                    />
                </div>
                <div style={{ ...styles.row, ...styles.spacer }}>
                    {legoColors.map((c) =>
                        <button
                            key={c.hex}
                            title={c.name}
                            aria-label={c.name}
                            onClick={() => runAction(() => { turtle.penColor = c.hex; })}
                            style={{
                                ...styles.swatch,
                                backgroundColor: c.hex,
                                borderColor: c.hex === penColor ? '#000000' : 'transparent',
                                boxShadow: c.hex === penColor ? '0 0 0 2px #FFFFFF inset' : 'none',
                            }}
                        />
                    )}
                    {lineWidthOptions.map((w) =>
                        <button
                            key={w.name}
                            onClick={() => runAction(() => { turtle.lineWidth = w.value; })}
                            style={{
                                ...styles.button,
                                backgroundColor: w.value === lineWidth && '#C9C7C5',
                            }}
                        >
                            {w.name} {w.value}px
                        </button>
                    )}
                </div>
                <h4 style={{ margin: 0 }}>
                    TURTLE FUNCTIONS
                </h4>

                <div style={{ ...styles.row, ...styles.spacer}}>
                    {moveArray.map((key) =>
                        <button
                            key={key}
                            onClick={() => runAction(() => turtle[key]())} // add runAction
                            style={styles.button}
                        >
                            {key}
                        </button>
                    )}
                </div>

                <div style={{ ...styles.row, maxWidth: width - 48 }}>
                    <button
                        onClick={() => runAction(() => turtle.hexagon())}
                        disabled={legoLocked}
                        style={{ ...styles.blueButton, ...(legoLocked && styles.disabledButton) }}
                    >
                        Hexagon
                    </button>
                    <button
                        onClick={() => runAction(() => turtle.drawStar())}
                        disabled={legoLocked}
                        style={{ ...styles.blueButton, ...(legoLocked && styles.disabledButton) }}
                    >
                        Star
                    </button>
                    <button
                        onClick={() => runAction(() => turtle.circle())}
                        disabled={legoLocked}
                        style={{ ...styles.blueButton, ...(legoLocked && styles.disabledButton) }}
                    >
                        Circle
                    </button>
                    <button
                        onClick={() => runAction(() => turtle.rectangle())}
                        disabled={legoLocked}
                        style={{ ...styles.blueButton, ...(legoLocked && styles.disabledButton) }}
                    >
                        Rectangle
                    </button>
                    <button
                        onClick={() => runAction(() => turtle.spirograph())}
                        disabled={legoLocked}
                        style={{ ...styles.blueButton, ...(legoLocked && styles.disabledButton) }}
                    >
                        Spirograph
                    </button>
                    <button
                        onClick={() => runAction(() => turtle.drawMFDOOM())}
                        disabled={legoLocked}
                        style={{ ...styles.blueButton, ...(legoLocked && styles.disabledButton) }}
                    >
                        MF DOOM
                    </button>
                    <button
                        onClick={handleToggleLegoMode}
                        style={styles.blueButton}
                    >
                        {turtleStyle === 'lego' ? 'Triangle Turtle' : 'Lego Visualizer!'}
                    </button>
                </div>
            </div>
        </div>
    );
}
// react insertion
const wrapper = document.getElementById("react-entry");
wrapper ? ReactDOM.render(<ReactRoot />, wrapper) : false;




// =====================================================================================
//                                  GRAPHICS
// =====================================================================================


/*canvas preparation - deleted and moved to in ReactRoot() to access canvasRef and syncTurtle
const canvas = document.getElementById('myDrawing');

if (canvas && canvas.getContext) { // does the browser support 'canvas'?
    turtle.ct = canvas.getContext("2d"); // get drawing context
} else {
    alert('You need a browser which supports the HTML5 canvas!');
}

function clearCanvas () { // doesn't reset the angle!, turtle will stay tilted in whatever direction it is left in
    if (canvas && canvas.getContext) {
        const context = canvas.getContext("2d");
        context.clearRect(0, 0, canvas.width, canvas.height);
        turtle.x = 360;
        turtle.y = 200;
    }
}
    */

//      Turtle functions
// =======================================================
turtle.logPenStatus = function () {
    console.log('x=' + this.x + "; y=" + this.y + '; angle = ' + this.angle + '; penDown = ' + this.penDown);
};

turtle.clamp = function (padding = 12) { // buffer so turtle doesn't hang halfway over border
    if (!this.ct) return;
    const { width, height } = this.ct.canvas;
    this.x = Math.max(padding, Math.min(this.x, width - padding)); // bounds it to right edge
    this.y = Math.max(padding, Math.min(this.y, height - padding)); // bounds to left
};

// reposition turtle
turtle.shiftLeft = function (length=50) {
    turtle.x -= length;
    turtle.clamp();
};
turtle.shiftRight = function (length=50) {
    turtle.x += length;
    turtle.clamp();
};
turtle.shiftUp = function (length=50) {
    turtle.y -= length;
    turtle.clamp();
};
turtle.shiftDown = function (length=50) {
    turtle.y += length;
    turtle.clamp();
};


// draw in a direction
turtle.forward = function (length) {
    // this.logPenStatus();
    var x0 = this.x,
        y0 = this.y;
    const angleInRadians = (this.angle * Math.PI) / 180;
    this.x += length * Math.sin(angleInRadians);
    this.y += length * Math.cos(angleInRadians);
    if (this.ct) { /* moved the else block to attach to the inner if conditional, 
                    bc if this.ct is null or undefines, itll skip first if and run  null.move to and crash. */
        if (this.penDown) {
            //this.logPenStatus();
            this.ct.beginPath();
            this.ct.lineWidth = this.lineWidth;
            this.ct.strokeStyle = this.penColor;
            this.ct.moveTo(x0, y0);
            this.ct.lineTo(this.x, this.y);
            this.ct.stroke();
        } else {
        this.ct.moveTo(this.x, this.y);
        }
    }
    return this;
};
turtle.backward = function (length) {
    this.forward(-length);
    return this;
};

// turning
turtle.left = function (angle) {
    this.angle += angle;
    return this;
};
turtle.right = function (angle) {
    this.left(-angle);
    return this;
};


// ===============================================================
//                      Pattern Functions
// ===============================================================

turtle.hexagon = function (length=50) {
    console.log('length', length);
    var i;
    for (i = 1; i <= 6; i++) {
        turtle.forward(length);
        turtle.left(60);

    }
};

turtle.drawStar = function () {
    var i;
    for (i = 0; i < 18; i++) {
        turtle.left(100);
        turtle.forward(80);
    }
};

// Circle: tangent to the current heading, turtle ends where it started.
turtle.circle = function (radius = 50) {
    const steps = 72;
    const stepLength = (2 * Math.PI * radius) / steps;
    for (let i = 0; i < steps; i++) {
        this.forward(stepLength);
        this.left(360 / steps);
    }
    this.angle = ((this.angle % 360) + 360) % 360; // normalize after full turn
    return this;
};

turtle.rectangle = function (width = 140, height = 80) {
    for (let i = 0; i < 2; i++) {
        this.forward(width);
        this.right(90);
        this.forward(height);
        this.right(90);
    }
    this.angle = ((this.angle % 360) + 360) % 360;
    return this;
};

// Rings of circles rotated around the turtle, one LEGO color per rotation.
turtle.spirograph = function (radius = 60, rotations = 36) {
    const savedColor = this.penColor;
    const savedAngle = this.angle;
    const startX = this.x;
    const startY = this.y;
    for (let i = 0; i < rotations; i++) {
        this.penColor = legoColors[i % legoColors.length].hex;
        this.circle(radius);
        this.left(360 / rotations);
    }
    this.penColor = savedColor;
    this.angle = savedAngle;
    this.x = startX;
    this.y = startY;
    return this;
};



// MF DOOM mask. Drawn in unit coordinates (face is roughly x: -0.8..0.8, y: -1..1.1)
// and scaled from the canvas size, so it fits any baseplate. Uses save/restore so the
// user's penColor / lineWidth are never touched. Centered on the turtle, kept inside the canvas.
function drawMFDOOM(ctx, x, y, scale) {
    const ink = '#15181c';

    // symmetric face outline: flat forehead, angular brow, cheek guards, pointed chin
    const fullFace = (c) => {
        c.beginPath();
        c.moveTo(0, -1.0);
        c.lineTo(0.5, -1.0);
        c.quadraticCurveTo(0.78, -0.75, 0.8, -0.3);
        c.lineTo(0.78, 0.2);
        c.quadraticCurveTo(0.72, 0.6, 0.3, 0.85);
        c.quadraticCurveTo(0.12, 0.98, 0, 1.12);
        c.quadraticCurveTo(-0.12, 0.98, -0.3, 0.85);
        c.quadraticCurveTo(-0.72, 0.6, -0.78, 0.2);
        c.lineTo(-0.8, -0.3);
        c.quadraticCurveTo(-0.78, -0.75, -0.5, -1.0);
        c.closePath();
    };

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.lineJoin = 'miter';
    ctx.lineCap = 'butt';
    const px = 1 / scale; // one screen pixel in unit coordinates

    // base plate: brushed metal gradient
    const metal = ctx.createLinearGradient(-0.8, -1, 0.8, 1.1);
    metal.addColorStop(0, '#f4f6f8');
    metal.addColorStop(0.35, '#b9bec4');
    metal.addColorStop(0.6, '#e2e5e8');
    metal.addColorStop(1, '#7d838a');
    fullFace(ctx);
    ctx.fillStyle = metal;
    ctx.fill();

    // brushed streaks, clipped to the face
    ctx.save();
    fullFace(ctx);
    ctx.clip();
    ctx.lineWidth = px;
    for (let i = 0; i < 70; i++) {
        const yy = -1 + (i / 70) * 2.12;
        ctx.strokeStyle = i % 2 ? 'rgba(255,255,255,0.18)' : 'rgba(40,45,50,0.10)';
        ctx.beginPath();
        ctx.moveTo(-0.85, yy);
        ctx.lineTo(0.85, yy + 0.02 * Math.sin(i));
        ctx.stroke();
    }

    // shading: darker cheek guards and under-brow shadow
    ctx.fillStyle = 'rgba(30,35,40,0.22)';
    [-1, 1].forEach((s) => {
        ctx.beginPath();
        ctx.moveTo(s * 0.8, -0.1);
        ctx.quadraticCurveTo(s * 0.7, 0.55, s * 0.28, 0.85);
        ctx.lineTo(s * 0.33, 0.3);
        ctx.quadraticCurveTo(s * 0.5, 0.2, s * 0.8, -0.1);
        ctx.fill();
    });
    ctx.fillStyle = 'rgba(30,35,40,0.18)';
    ctx.fillRect(-0.85, -0.5, 1.7, 0.1);
    ctx.restore();

    // panel seams: brow ridge and cheek guards
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.025;
    [-1, 1].forEach((s) => {
        ctx.beginPath(); // angular brow
        ctx.moveTo(s * 0.08, -0.5);
        ctx.quadraticCurveTo(s * 0.5, -0.62, s * 0.78, -0.42);
        ctx.stroke();
        ctx.beginPath(); // cheek guard
        ctx.moveTo(s * 0.7, -0.05);
        ctx.quadraticCurveTo(s * 0.55, 0.35, s * 0.22, 0.45);
        ctx.quadraticCurveTo(s * 0.12, 0.65, s * 0.1, 0.9);
        ctx.stroke();
    });

    // sharp angular eye cutouts
    ctx.fillStyle = '#05070a';
    [-1, 1].forEach((s) => {
        ctx.beginPath();
        ctx.moveTo(s * 0.12, -0.3);
        ctx.lineTo(s * 0.68, -0.4);
        ctx.lineTo(s * 0.6, -0.12);
        ctx.lineTo(s * 0.22, -0.03);
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = 0.02;
        ctx.stroke();
    });

    // long vertical nose bridge
    ctx.beginPath();
    ctx.moveTo(0, -0.38);
    ctx.lineTo(0.07, 0.3);
    ctx.lineTo(0.03, 0.5);
    ctx.lineTo(-0.03, 0.5);
    ctx.lineTo(-0.07, 0.3);
    ctx.closePath();
    ctx.fillStyle = 'rgba(25,28,32,0.55)';
    ctx.fill();
    ctx.lineWidth = 0.02;
    ctx.stroke();

    // red ruby on the forehead
    const ruby = ctx.createRadialGradient(-0.03, -0.8, 0.01, 0, -0.76, 0.16);
    ruby.addColorStop(0, '#ff8a8a');
    ruby.addColorStop(0.45, '#e0112b');
    ruby.addColorStop(1, '#6e0010');
    ctx.beginPath();
    ctx.moveTo(0, -0.93);
    ctx.lineTo(0.12, -0.78);
    ctx.lineTo(0, -0.62);
    ctx.lineTo(-0.12, -0.78);
    ctx.closePath();
    ctx.fillStyle = ruby;
    ctx.fill();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 0.02;
    ctx.stroke();

    // heavy dark outline
    fullFace(ctx);
    ctx.lineWidth = 0.045;
    ctx.strokeStyle = ink;
    ctx.stroke();

    ctx.restore();
}

turtle.drawMFDOOM = function () {
    if (!this.ct) return this;
    const { width, height } = this.ct.canvas;
    const scale = Math.min(width, height) * 0.4; // mask spans ~2.1 units tall -> ~84% of height
    // keep the whole mask on the canvas: half-width 0.8, top 1.0, bottom 1.12 (plus outline)
    const cx = Math.max(scale * 0.85, Math.min(this.x, width - scale * 0.85));
    const cy = Math.max(scale * 1.03, Math.min(this.y, height - scale * 1.15));
    drawMFDOOM(this.ct, cx, cy, scale);
    return this;
};

//  Oh Wow Look at this space
// =======================================================









