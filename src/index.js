import React, { useState, useEffect, useRef } from "react"; // import more libraries from react
import ReactDOM from "react-dom";
import styles from './styles.js';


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
    const canvasRef = useRef(null);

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
        syncTurtle();
    }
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
                    onClick= {() => runAction(clearCanvas)}
                    style={styles.button}
                >
                    Reset Canvas
                </button>
                <div style={{...styles.canvasWrapper, width: width + 2, height: height + 2 }}>
                    <div
                        style={{
                            ...styles.turtle,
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
                        style={styles.blueButton}
                    >
                        Hexagon
                    </button>
                    <button
                        onClick={() => runAction(() => turtle.drawStar())}
                        style={styles.blueButton}
                    >
                        Star
                    </button>
                    <button
                        onClick={() => runAction(() => turtle.circle())}
                        style={styles.blueButton}
                    >
                        Circle
                    </button>
                    <button
                        onClick={() => runAction(() => turtle.rectangle())}
                        style={styles.blueButton}
                    >
                        Rectangle
                    </button>
                    <button
                        onClick={() => runAction(() => turtle.spirograph())}
                        style={styles.blueButton}
                    >
                        Spirograph
                    </button>
                    <button
                        onClick={() => runAction(() =>  console.log('yo'))}
                        style={styles.blueButton}
                    >
                        Custom ???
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



//  Oh Wow Look at this space
// =======================================================









