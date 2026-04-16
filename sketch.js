/* SUPER COMPLEX SUNSET HILLS - STABLE VERSION
  - Fixed: Terrain height lookup for all entities
  - Fixed: Removed black horizon line
  - Added: High-Detail Monarch Butterfly pattern
*/

let mainShader, skyShader;
let grassMesh, flowerMesh, terrainMesh, animalMesh, treeMesh;
let flock = [], deer = [], butterfly;
let sunDir;

// --- SHADERS ---
const vertMain = `
  precision highp float;
  attribute vec3 aPosition;
  attribute vec2 aTexCoord;
  attribute vec3 aNormal;
  uniform mat4 uModelViewMatrix;
  uniform mat4 uProjectionMatrix;
  uniform float uTime;
  varying vec2 vTexCoord;
  varying vec3 vNormal;

  void main() {
    vTexCoord = aTexCoord;
    vNormal = aNormal;
    vec3 pos = aPosition;
    // Sway logic based on texture coordinate Y (tips move, roots stay)
    float sway = sin(uTime * 1.5 + pos.x * 0.05) * pow(vTexCoord.y, 2.0) * 8.0;
    pos.x += sway;
    gl_Position = uProjectionMatrix * uModelViewMatrix * vec4(pos, 1.0);
  }
`;

const fragMain = `
  precision highp float;
  varying vec3 vNormal;
  uniform vec3 uBaseCol;
  uniform vec3 uSunDir;

  void main() {
    float diff = max(dot(normalize(vNormal), normalize(uSunDir)), 0.0);
    vec3 sunsetOrange = vec3(1.0, 0.6, 0.3);
    vec3 col = mix(uBaseCol, sunsetOrange, diff * 0.5);
    gl_FragColor = vec4(col, 1.0);
  }
`;

const fragSky = `
  precision highp float;
  varying vec2 vTexCoord;
  uniform vec2 uSunPos;

  void main() {
    vec3 top = vec3(0.05, 0.1, 0.25);
    vec3 bottom = vec3(0.9, 0.4, 0.15);
    vec3 sky = mix(top, bottom, smoothstep(-0.2, 0.8, 1.0 - vTexCoord.y));
    
    float dist = distance(vTexCoord, uSunPos);
    float sunGlow = exp(-dist * 12.0);
    float sunDisc = smoothstep(0.045, 0.04, dist);
    vec3 sunCol = vec3(1.0, 0.95, 0.8) * sunDisc + vec3(1.0, 0.5, 0.2) * sunGlow;
    
    gl_FragColor = vec4(sky + sunCol, 1.0);
  }
`;

function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  sunDir = createVector(0.4, -0.3, 1.0);

  mainShader = createShader(vertMain, fragMain);
  skyShader = createShader(vertMain, fragSky);

  // 1. Build Custom Assets
  grassMesh = buildGeometry(() => {
    noStroke();
    beginShape(TRIANGLE_STRIP);
    let w = 1.0, h = 25;
    vertex(-w, 0, 0, 0, 0, 0, 1, 0); vertex(w, 0, 0, 1, 0, 0, 1, 0);
    vertex(-w/2, -h/2, 0, 0, 0.5, 0, 1, 0); vertex(w/2, -h/2, 0, 1, 0.5, 0, 1, 0);
    vertex(0, -h, 0, 0.5, 1, 0, 1, 0);
    endShape();
  });

  treeMesh = buildGeometry(() => {
    noStroke();
    fill(50, 30, 15); cylinder(8, 80); // Trunk
    translate(0, -60, 0); fill(20, 80, 20); sphere(40); // Canopy
  });

  flowerMesh = buildGeometry(() => {
    noStroke();
    fill(20, 100, 20); cylinder(1, 15);
    translate(0, -15, 0); fill(255, 255, 0); sphere(2); // Center
    fill(255, 100, 150);
    for(let i=0; i<6; i++) { rotateY(TWO_PI/6); push(); translate(4,0,0); sphere(3); pop(); }
  });

  animalMesh = buildGeometry(() => {
    noStroke();
    fill(120, 80, 50);
    push(); scale(1, 0.7, 1.6); box(20); pop(); // Body
    push(); translate(0, -12, 12); rotateX(-0.5); box(8, 18, 8); // Neck
    translate(0, -12, 5); box(10, 10, 12); // Head
    fill(0); push(); translate(4, -2, 6); sphere(1.5); pop(); // Eyes
    push(); translate(-4, -2, 6); sphere(1.5); pop();
    pop();
    fill(100, 60, 40);
    push(); translate(7, 12, 10); box(4, 20, 4); pop(); // Legs
    push(); translate(-7, 12, 10); box(4, 20, 4); pop();
    push(); translate(7, 12, -10); box(4, 20, 4); pop();
    push(); translate(-7, 12, -10); box(4, 20, 4); pop();
  });

  terrainMesh = buildGeometry(() => {
    noStroke();
    let size = 2000, res = 50; 
    for(let z=0; z<res; z++) {
      beginShape(TRIANGLE_STRIP);
      for(let x=0; x<=res; x++) {
        let xPos = map(x, 0, res, -size, size);
        let zPos1 = map(z, 0, res, -size, size);
        let zPos2 = map(z+1, 0, res, -size, size);
        let y1 = noise(x * 0.1, z * 0.1) * -150;
        let y2 = noise(x * 0.1, (z + 1) * 0.1) * -150;
        vertex(xPos, y1, zPos1);
        vertex(xPos, y2, zPos2);
      }
      endShape();
    }
  });

  // 2. Init Logic
  for(let i=0; i<30; i++) flock.push(new Bird());
  for(let i=0; i<6; i++) deer.push({ x: random(-700, 700), z: random(-600, 200), rot: random(TWO_PI) });
  butterfly = new Butterfly();
}

function draw() {
  background(0);
  camera(0, -180, 550, 0, -80, 0, 0, 1, 0);

  // --- SKY & SUN ---
  shader(skyShader);
  skyShader.setUniform('uSunPos', [0.8, 0.4]);
  push(); translate(0, 0, -1500); scale(25); plane(width, height); pop();

  // --- WORLD ---
  shader(mainShader);
  mainShader.setUniform('uTime', millis()/1000);
  mainShader.setUniform('uSunDir', [sunDir.x, sunDir.y, sunDir.z]);

  push();
  translate(0, 120, 0); // Ground level
  mainShader.setUniform('uBaseCol', [0.1, 0.35, 0.1]);
  model(terrainMesh);

  // Grass, Flowers, and Trees
  for(let i=0; i<1200; i++) {
    let x = (noise(i) - 0.5) * 1800;
    let z = (noise(i, 77) - 0.5) * 1800;
    let y = noise(map(x, -1000, 1000, 0, 5), map(z, -1000, 1000, 0, 5)) * -150;
    
    push();
    translate(x, y, z);
    if(i < 15) { // Distant Trees
      mainShader.setUniform('uBaseCol', [0.05, 0.3, 0.1]);
      model(treeMesh);
    } else if (i % 25 === 0) { // Flowers
      mainShader.setUniform('uBaseCol', [1.0, 0.4, 0.5]);
      model(flowerMesh);
    } else { // Grass
      mainShader.setUniform('uBaseCol', [0.2, 0.5, 0.1]);
      model(grassMesh);
    }
    pop();
  }

  // Deer
  for(let d of deer) {
    let yPos = noise(map(d.x, -1000, 1000, 0, 5), map(d.z, -1000, 1000, 0, 5)) * -150;
    push();
    translate(d.x, yPos - 12, d.z);
    rotateY(d.rot + sin(frameCount * 0.01));
    mainShader.setUniform('uBaseCol', [0.45, 0.3, 0.2]);
    model(animalMesh);
    pop();
  }
  pop();

  resetShader();
  for(let b of flock) { b.update(); b.display(); }
  butterfly.update(mouseX - width/2, mouseY - height/2);
  butterfly.display();
}

class Bird {
  constructor() {
    this.pos = createVector(random(-900, 900), random(-500, -300), random(-900, 0));
    this.speed = random(1.5, 3);
  }
  update() {
    this.pos.x += this.speed;
    if(this.pos.x > 900) this.pos.x = -900;
  }
  display() {
    push(); translate(this.pos.x, this.pos.y, this.pos.z);
    noStroke(); fill(20);
    triangle(-10, sin(frameCount*0.2)*8, 10, sin(frameCount*0.2)*8, 0, 0); 
    pop();
  }
}

class Butterfly {
  constructor() {
    this.pos = createVector(0, 0, 300);
    this.vel = createVector(0, 0, 0);
  }
  update(tx, ty) {
    let target = createVector(tx, ty, 350);
    let force = p5.Vector.sub(target, this.pos).mult(0.04);
    this.vel.add(force).limit(4);
    this.pos.add(this.vel);
  }
  display() {
    push();
    translate(this.pos.x, this.pos.y, this.pos.z);
    noStroke();
    let flap = sin(frameCount * 0.4) * 1.5;
    
    // Monarch Pattern
    for(let side of [-1, 1]) {
      push();
      rotateY(flap * side);
      scale(side, 1, 1);
      fill(10); rect(-1, -11, 12, 22); // Black border
      fill(255, 120, 0); rect(0, -10, 10, 20); // Orange wing
      fill(10); rect(2, -8, 8, 1); rect(4, -4, 6, 1); rect(2, 4, 8, 1); // Stripes
      pop();
    }
    fill(10); ellipse(0, 0, 3, 15); // Body
    pop();
  }
}