import * as THREE from './vendor/three.module.js';

// World (x, y) maps to Three (x, height, y). The slight step keeps the
// entire floor reachable from the fixed near-side camera.
const FLOOR = -6;
const surface = y => y > 48 ? FLOOR : 0;
const V = THREE.Vector3;
const paint = (color, options) => new THREE.MeshStandardMaterial({ color, ...options });
const ink = color => new THREE.MeshBasicMaterial({ color });
function add(parent, object, x = 0, h = 0, z = 0) {
  parent.add(object);
  object.position.set(x, h, z);
  return object;
}
function group(parent, ...pos) {
  return add(parent, new THREE.Group(), ...pos);
}
function mesh(parent, geometry, mat, ...pos) {
  const m = add(parent, new THREE.Mesh(geometry, mat), ...pos);
  m.castShadow = m.receiveShadow = !mat.isMeshBasicMaterial;
  return m;
}
function disc(parent, mat, radius, height, ...pos) {
  return mesh(parent, new THREE.CylinderGeometry(radius, radius, height, 40), mat, ...pos);
}
function block(parent, mat, w, h, d, ...pos) {
  return mesh(parent, new THREE.BoxGeometry(w, h, d), mat, ...pos);
}
function outline(w, d, r) {
  const path = new THREE.Shape(), x = w / 2, z = d / 2;
  path.moveTo(-x + r, -z);
  path.lineTo(x - r, -z);
  path.quadraticCurveTo(x, -z, x, -z + r);
  path.lineTo(x, z - r);
  path.quadraticCurveTo(x, z, x - r, z);
  path.lineTo(-x + r, z);
  path.quadraticCurveTo(-x, z, -x, z - r);
  path.lineTo(-x, -z + r);
  path.quadraticCurveTo(-x, -z, -x + r, -z);
  return path;
}
function slab(parent, mat, w, h, d, r, ...pos) {
  const b = Math.min(.22, h * .28, r * .5);
  const geo = new THREE.ExtrudeGeometry(outline(w - 2*b, d - 2*b, r - b), {
    depth: h - 2*b, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 5
  });
  geo.translate(0, 0, b - h/2).rotateX(-Math.PI/2);
  return mesh(parent, geo, mat, ...pos);
}
function ring(parent, mat, r, width, ...pos) {
  return mesh(parent, new THREE.RingGeometry(r - width, r, 80).rotateX(-Math.PI/2), mat, ...pos);
}
function texture(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  draw(canvas.getContext('2d'));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function furniture(scene, scheme, tray, hand) {
  const grain = texture(1024, 512, ctx => {
    ctx.fillStyle = '#efd0aa';
    ctx.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 1700; i++) {
      const y = Math.random()*512, x = Math.random()*1300 - 650;
      ctx.strokeStyle = i % 2 ? '#9348130c' : '#fffbe527';
      ctx.lineWidth = Math.random()*2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x+350, y+7, x+450, y-5, x+850, y);
      ctx.stroke();
    }
  });
  const wood = paint(0xffffff, { map: grain });
  const top = slab(scene, wood, 100, 2.4, 48, 2, 50, -1.2, 24);
  // Planar UVs for the top and continuous grain along the front edge.
  const geo = top.geometry;
  const { position, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, .5 + position.getX(i)/100, .5 - position.getZ(i)/48 + (position.getY(i)-1.2)/100);
  }
  slab(scene, paint(0x996443), 99, 1, 47, 2, 50, -2.75, 24);
  slab(scene, paint(0x394951), 96, 3, 44, 1, 50, -4.6, 24);
  const floor = paint(0xffffff, {map: texture(256,256,ctx => {
    ctx.fillStyle = '#f6f6f6';
    ctx.fillRect(0,0,256,256);
    ctx.fillStyle = '#15273a11';
    for (let i=0; i<256; i+=4) {
      ctx.fillRect(0,i,256,1);
      ctx.fillRect(i,0,1,256);
    }
  })});
  floor.map.wrapS = floor.map.wrapT = THREE.RepeatWrapping;
  floor.map.repeat.set(.045,.045);
  slab(scene, floor, 100, .8, 60, 1.6, 50, FLOOR-.4, 30);
  const trim = paint(0xfbf7ea);
  const center = group(scene, tray.x+tray.w/2, 0, tray.y+tray.h/2);
  slab(center, trim, tray.w, .8, tray.h, 2, 0, .4, 0);
  const trayEdge = ink(0x678584);
  slab(center, trayEdge, tray.w-.7, .2, tray.h-.7, 1.8, 0, .83, 0);
  slab(center, paint(0xb9d4ce), tray.w-1.7, .15, tray.h-1.7, 1.4, 0, .93, 0);
  const handEdge = ink(0x678584);
  ring(scene, handEdge, hand.r, .55, hand.x, .08, hand.y);
  const fill = ink(0x248eff);
  fill.transparent = true; fill.opacity = .15;
  ring(scene, fill, hand.r-.55, hand.r-.55, hand.x, .06, hand.y);
  return (task) => {
    wood.color.set(scheme.matches ? 0xbda998 : 0xffffff);
    floor.color.set(scheme.matches ? 0x45545e : 0xa0b5bb);
    trayEdge.color.set(task === 'phone' ? 0x0066cf : 0x617b78);
    handEdge.color.set(task === 'handover' ? 0x0066cf : 0x796653);
    fill.visible = task === 'handover';
  };
}

function openHand(scene, hand) {
  const palm = group(scene, hand.x, 1, hand.y);
  const skin = paint(0xd88d68), cloth = paint(0x327678);
  function oval(mat, x, h, z, length, thickness, width) {
    const part = mesh(palm, new THREE.SphereGeometry(1, 24, 16), mat, x, h, z);
    part.scale.set(length, thickness, width);
    return part;
  }
  oval(skin, 5, 0, 0, 5.6, 1.05, 2.85);
  oval(skin, .9, .04, 0, 4.4, 1.15, 3.65);
  oval(skin, 1.6, .52, -1.8, 2.5, 1, 1.65).rotation.y = -.42;
  // Taper and gently curl the digits up from the palm.
  function finger(x, z, length, angle, radius) {
    const axis = group(palm, x, .04, z);
    axis.rotation.y = angle;
    const profile = [[0,0],[.86,.06],[1,.25],[.91,.55],[.83,.82],[.67,.94],[.4,.985],[0,1]];
    const geo = new THREE.LatheGeometry(profile.map(([r,t]) => new THREE.Vector2(r*radius,t*length)), 16);
    const p = geo.attributes.position;
    for (let i=0; i<p.count; i++) p.setX(i, p.getX(i) + .9*(p.getY(i)/length)**3);
    geo.computeVertexNormals();
    mesh(axis, geo, skin).rotation.z = Math.PI/2;
  }
  finger(-1, -2.27, 6.7, -.13, .88);
  finger(-1, -.75, 7.5, -.03, .91);
  finger(-1, .82, 6.94, .09, .86);
  finger(-.8, 2.22, 5.44, .22, .76);
  finger(2.85, -1.65, 5.6, -.94, 1.12);
  slab(palm, cloth, 8, 3.3, 8.2, 2, 10.8, .65, 0);
  slab(palm, paint(0x509293), 2.6, 3, 7.4, 1, 6.95, .52, 0);
}

function objects(scene, button) {
  const cup = group(scene), phone = group(scene);
  const ceramic = paint(0xfffaf0, { roughness: .28 });
  const profile = [[0,0],[2.9,0],[3.45,.3],[3.8,1],[4,6.7],[3.95,6.95],[3.55,6.95],[3.48,6.7],[3.3,1],[0,1]];
  mesh(cup, new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), 56), ceramic);
  disc(cup, paint(0x59321f), 3.53, .15, 0, 6, 0);
  const handle = mesh(cup, new THREE.TorusGeometry(1.95,.57,12,36), ceramic, 3.4, 3.65, 2.65);
  handle.scale.y = 1.14;
  handle.rotation.y = -.66;
  const black = paint(0x192633);
  slab(phone, black, 5.6, .95, 9.8, .95, 0, .48, 0);
  const wallpaper = texture(128,256, ctx => {
    const gradient = ctx.createLinearGradient(0,0,128,256);
    gradient.addColorStop(0,'#212970'); gradient.addColorStop(.62,'#428ee8'); gradient.addColorStop(1,'#89f8dd');
    ctx.fillStyle = gradient; ctx.fillRect(0,0,128,256);
    ctx.fillStyle = '#ceffff60'; ctx.beginPath(); ctx.arc(115,200,106,0,7); ctx.fill();
    ctx.fillStyle = '#111827'; ctx.fillRect(45,6,38,9);
    ctx.fillStyle = '#fff'; ctx.fillRect(38,244,52,4);
  });
  const screen = new THREE.ShapeGeometry(outline(4.8,8.95,.63));
  const {position, uv} = screen.attributes;
  for (let i=0; i<position.count; i++) uv.setXY(i,.5+position.getX(i)/4.8,.5+position.getY(i)/8.95);
  mesh(phone, screen.rotateX(-Math.PI/2), new THREE.MeshBasicMaterial({map: wallpaper}), 0,.97,0);

  const bell = group(scene,button.x,0,button.y);
  disc(bell, black, button.r, 1.05, 0,.53,0);
  disc(bell, ceramic, 4.85, .8, 0,1.25,0);
  const red = paint(0xd43332, {roughness:.3});
  const cap = group(bell);
  disc(cap, red, 3.65, 1.25);
  mesh(cap, new THREE.SphereGeometry(3.65,36,16),red,0,.55,0).scale.y=.17;
  const highlights = [cup, phone, bell].map((parent,i) =>
    ring(parent,ink(0x0066cf),[4.75,5.8,5.65][i],.6,0,.12,0));
  return (s, task, height, travelHeight) => {
    for (const [id, model] of [['cup',cup],['phone',phone]]) {
      const held = s.arm.holding === id, p = held ? s.arm : s[id];
      model.position.set(p.x, held ? travelHeight + 1.2 : height(p), p.y);
    }
    highlights.forEach((m,i) => m.visible = task === ['handover','phone','button'][i]);
    cap.position.y = s.pressed ? 1.6 : 2.2;
    red.emissive.set(s.pressed ? 0xffbe00 : 0x000000);
    red.color.set(s.pressed ? 0xffdb27 : 0xd43332);
  };
}

function robot(scene, base) {
  const enamel = paint(0xf7f5eb, {roughness:.35});
  const graphite = paint(0x263441, {metalness:.27, roughness:.42});
  const alloy = paint(0x9bacb6, {metalness:.4});
  const accent = paint(0x057d83);
  const mount = group(scene, base.x, 0, base.y);
  slab(mount,graphite,14,2,15,2,0,-.7,2);
  disc(mount,enamel,5.8,2,0,1.3,0);
  disc(mount,graphite,4.9,1.5,0,2.8,0);
  disc(mount,accent,4.95,.6,0,3.55,0);
  disc(mount,enamel,4.1,5,0,6.35,0);

  // Telescoping links with overlapping outer housings and inner rails.
  function link() {
    const frame = group(scene);
    slab(frame,enamel,4.7,19,4.5,1,0,10,0);
    block(frame,accent,1.35,16,.22,0,10,2.25);
    block(frame,graphite,4.9,1.45,4.65,0,19,0);
    const slider = group(frame);
    block(slider,alloy,3.4,23,3.1,0,-11.5,0);
    block(slider,graphite,1.6,23,3.2,0,-11.5,0);
    const axis = new V(0,1,0);
    return (from,to) => {
      const delta = to.clone().sub(from);
      frame.position.copy(from);
      // The last stage retracts into the housing near the base.
      frame.scale.y = Math.min(1, delta.length()/23);
      slider.position.y = delta.length()/frame.scale.y;
      frame.quaternion.setFromUnitVectors(axis,delta.normalize());
    };
  }
  function joint(size) {
    const pivot = group(scene);
    pivot.scale.setScalar(size);
    for (const [mat,r,h] of [[graphite,3.7,5.4],[enamel,3,5.85],[accent,2.28,6.1],[alloy,.88,6.4]]) {
      disc(pivot,mat,r,h).rotation.z = Math.PI/2;
    }
    return pivot;
  }
  const upper = link(), lower = link();
  const shoulder = joint(1), elbow = joint(1), wrist = joint(.77);
  shoulder.position.set(base.x,10,base.y);
  const claw = group(scene);
  slab(claw,graphite,13.6,2.35,3.4,.8,0,-2,0);
  const led = ink(0x56dbff);
  block(claw,led,4,.75,.12,0,-2,1.73);
  const fingers = [-1,1].map(side => {
    const f = group(claw);
    slab(f,enamel,1.5,7.2,2.5,.38,0,-5.4,0);
    block(f,graphite,1.85,2.7,2.65,-side*.18,-7.75,0);
    return f;
  });
  return (a, height, stopped) => {
    enamel.color.set(stopped ? 0xec3e38 : 0xf7f5eb);
    accent.color.set(stopped ? 0x911427 : 0x057d83);
    led.color.set(stopped ? 0xff2415 : a.closed ? 0x51ff93 : 0x56dbff);
    const gap = a.closed ? (a.holding === 'phone' ? 3.86 : 4.92) : 6.5;
    fingers[0].position.x = -gap;
    fingers[1].position.x = gap;
    const tip = height + (a.holding === 'cup' ? 3 : a.closed ? 1.35 : 3.6);
    wrist.position.set(a.x,tip+9.1,a.y);
    claw.position.copy(wrist.position);
    // Solve the equal-link triangle in the vertical plane of reach, with
    // a sideways bend near centre so the shoulder stays visible. Forward
    // distance is always positive, so this branch never crosses a pole.
    const delta = wrist.position.clone().sub(shoulder.position);
    const yaw = Math.atan2(delta.x,delta.z);
    const side = new V(-Math.cos(yaw),0,Math.sin(yaw));
    const up = side.clone().cross(delta).normalize();
    const bend = .83*Math.cos(yaw);
    const lift = 11 + 11*THREE.MathUtils.smoothstep(a.y,3,23);
    const offset = up.multiplyScalar(lift*Math.cos(bend)).addScaledVector(side,lift*Math.sin(bend));
    elbow.position.copy(shoulder.position).addScaledVector(delta,.5).add(offset);
    const axle = offset.cross(delta).normalize();
    shoulder.quaternion.setFromUnitVectors(new V(1,0,0),axle);
    elbow.quaternion.copy(shoulder.quaternion);
    wrist.quaternion.copy(shoulder.quaternion);
    upper(shoulder.position,elbow.position);
    lower(elbow.position,wrist.position);
  };
}

export function createView(svg, { BASE, HAND, TRAY, BUTTON, t, goto }) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', {alpha:true, antialias:true});
  if (!context) return null;
  const renderer = new THREE.WebGLRenderer({canvas, context, alpha:true});
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-55,55,41,-41,1,260);
  camera.position.set(50,130*Math.sin(Math.PI/3),84);
  camera.lookAt(50,0,19);
  camera.updateMatrixWorld();
  scene.add(new THREE.HemisphereLight(0xfff9f3,0xf1d6cc,1.8));
  const sun = add(scene,new THREE.DirectionalLight(0xffeed7,2.15),12,95,48);
  add(scene,sun.target,50,0,22);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-64,right:64,top:64,bottom:-64,near:1,far:180});
  sun.shadow.normalBias = .12;
  sun.shadow.radius = 4;
  sun.shadow.intensity = .78;
  const scheme = matchMedia('(prefers-color-scheme: dark)');
  const room = furniture(scene,scheme,TRAY,HAND);
  openHand(scene,HAND);
  const props = objects(scene,BUTTON);
  const pose = robot(scene,BASE);
  const assist = ring(scene,ink(0x00813d),6.8,.82);
  const mark = group(scene);
  const blue = ink(0x0051ad);
  blue.depthTest = false;
  for (const angle of [0,Math.PI/2]) {
    const bar = block(mark,blue,4.5,.1,.7);
    bar.rotation.y = angle;
    bar.renderOrder = 10;
  }
  function height(p) {
    if (Math.hypot(p.x-HAND.x,p.y-HAND.y) <= HAND.r) return 2.25;
    if (p.x>=TRAY.x && p.x<=TRAY.x+TRAY.w && p.y>=TRAY.y && p.y<=TRAY.y+TRAY.h) return 1.04;
    return surface(p.y);
  }
  // Only the vertical clearance changes on approach. Never interpolate
  // the commanded axes or let the arm drift after a stop.
  function clearance(p) {
    const smooth = THREE.MathUtils.smoothstep;
    const trayDistance = Math.max(TRAY.x-p.x, p.x-TRAY.x-TRAY.w, TRAY.y-p.y, p.y-TRAY.y-TRAY.h);
    const handDistance = Math.hypot(p.x-HAND.x,p.y-HAND.y) - HAND.r;
    return FLOOR*smooth(p.y,48,53) + 1.04*(1-smooth(trayDistance,0,4))
      + 2.25*(1-smooth(handDistance,0,4));
  }

  const panel = document.createElement('div');
  panel.className = 'scene3d';
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-labelledby',svg.getAttribute('aria-labelledby'));
  panel.append(canvas);
  function label(key,x,h,z) {
    const pt = new V(x,h,z).project(camera);
    const span = document.createElement('span');
    span.dataset.i18n = 'z.'+key;
    span.textContent = t(span.dataset.i18n);
    span.setAttribute('aria-hidden','true');
    span.style.left = (pt.x+1)*50+'%';
    span.style.top = (1-pt.y)*50+'%';
    panel.append(span);
  }
  label('table',8,0,4);
  label('floor',8,FLOOR,55);
  label('tray',TRAY.x+TRAY.w/2,1,TRAY.y+3.5);
  label('hand',HAND.x-1,0,HAND.y+HAND.r+4);
  label('button',BUTTON.x,0,BUTTON.y+BUTTON.r+3.5);

  canvas.addEventListener('click', event => {
    const rect = canvas.getBoundingClientRect();
    const pointer = new THREE.Vector2(2*(event.clientX-rect.left)/rect.width-1,1-2*(event.clientY-rect.top)/rect.height);
    const caster = new THREE.Raycaster();
    caster.setFromCamera(pointer,camera);
    const at = h => caster.ray.intersectPlane(new THREE.Plane(new V(0,1,0),-h),new V());
    const p = at(0);
    if (p.x<0 || p.x>100 || p.z<0) return;
    if (p.z>48) p.z = Math.max(48,at(FLOOR).z);
    if (p.z<=60) goto(p.x,p.z);
  });

  let last = '', lost = false, width = 0;
  const invalidate = () => { last = ''; };
  const observer = new ResizeObserver(invalidate);
  observer.observe(svg.parentElement);
  const fallback = () => {
    panel.remove();
    svg.style.display = '';
  };
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    lost = true;
    fallback();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    width = 0;
    invalidate();
  });
  return {
    draw(s, target, remoteLost) {
      if (lost) return false;
      const a = s.arm, stopped = s.stopped || s.linkLost || remoteLost;
      const task = s.done[s.task] ? '' : s.task;
      const dpr = Math.min(devicePixelRatio,2);
      const signature = [a.x,a.y,a.tx,a.ty,a.closed,a.holding,s.cup.x,s.cup.y,
        s.phone.x,s.phone.y,s.pressed,task,stopped,s.assist,scheme.matches,dpr].join('|');
      if (signature === last) return true;
      if (!last || dpr !== renderer.getPixelRatio()) {
        const size = (panel.isConnected ? panel : svg).getBoundingClientRect().width;
        if (!size) return false;
        if (width !== size || dpr !== renderer.getPixelRatio()) {
          width = size;
          renderer.setPixelRatio(dpr);
          renderer.setSize(width,width*82/110,false);
        }
      }
      room(task);
      const travelHeight = clearance(a);
      props(s,task,height,travelHeight);
      pose(a,travelHeight,stopped);
      assist.visible = !!target;
      if (target) assist.position.set(target.x,height(target)+.2,target.y);
      mark.visible = a.tx != null;
      if (mark.visible) mark.position.set(a.tx,surface(a.ty)+.3,a.ty);
      renderer.render(scene,camera);
      if (context.isContextLost()) return false;
      if (!panel.isConnected) {
        svg.after(panel);
        svg.style.display = 'none';
      }
      last = signature;
      return true;
    },
    dispose() {
      fallback();
      observer.disconnect();
      renderer.dispose();
    }
  };
}
