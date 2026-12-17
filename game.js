
let selectedHero = 0;
let selectedMode = 1;
let cameraMode = "third";

let scene, camera, renderer, player;
let enemies = [];
let shots = [];
let running = false;
let yaw = 0;
let moveX = 0;
let moveY = 0;
let coins = 0;
let health = 100;

const heroSelection = document.getElementById("heroSelection");

HEROES.forEach((hero, index) => {
  const card = document.createElement("button");
  card.className = "heroCard" + (index === 0 ? " selected" : "");
  card.innerHTML = `
    <span class="symbol">${hero.symbol}</span>
    <strong>${hero.name}</strong>
    <small>${hero.role}</small>
  `;

  card.onclick = () => {
    selectedHero = index;
    document.querySelectorAll(".heroCard").forEach(x =>
      x.classList.remove("selected")
    );
    card.classList.add("selected");
  };

  heroSelection.appendChild(card);
});

document.querySelectorAll("[data-mode]").forEach(button => {
  button.onclick = () => {
    document.querySelectorAll("[data-mode]").forEach(x =>
      x.classList.remove("active")
    );
    button.classList.add("active");
    selectedMode = Number(button.dataset.mode);
  };
});

document.querySelectorAll("[data-camera]").forEach(button => {
  button.onclick = () => {
    document.querySelectorAll("[data-camera]").forEach(x =>
      x.classList.remove("active")
    );
    button.classList.add("active");
    cameraMode = button.dataset.camera;
  };
});

function createMaterial(color, metalness = 0.4) {
  return new THREE.MeshStandardMaterial({
    color,
    metalness,
    roughness: 0.3
  });
}

function createCrystal(x, y, z, color, size) {
  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(size),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.8,
      metalness: 0.6,
      roughness: 0.2
    })
  );

  crystal.position.set(x, y, z);
  scene.add(crystal);
  return crystal;
}

function createArena() {
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(24, 80),
    createMaterial(0x263e65, 0.7)
  );

  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.1;
  scene.add(floor);

  const platformMaterial = createMaterial(0x344c70, 0.7);

  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    const platform = new THREE.Mesh(
      new THREE.CylinderGeometry(2.4, 2.4, 0.5, 8),
      platformMaterial
    );

    platform.position.set(
      Math.sin(angle) * 13,
      0.1,
      Math.cos(angle) * 13
    );

    scene.add(platform);
  }

  for (let i = 0; i < 32; i++) {
    const angle = i * Math.PI / 16;
    const radius = 17;

    createCrystal(
      Math.sin(angle) * radius,
      1.5,
      Math.cos(angle) * radius,
      [0x258cff, 0xa54dff, 0x31d879, 0xe83950][i % 4],
      1.2 + Math.random()
    );
  }

  const centralCrystal = createCrystal(
    0, 3, 0, 0x42caff, 3
  );

  centralCrystal.scale.y = 1.8;
}

function createBasicChampion(color) {
  const group = new THREE.Group();
  const armor = createMaterial(color, 0.8);
  const skin = createMaterial(0xe5c8ae);

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.42, 0.7, 6, 12),
    armor
  );
  body.position.y = 1.25;
  group.add(body);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 20, 20),
    skin
  );
  head.position.y = 2;
  group.add(head);

  const legs = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.23, 0.8, 12),
    armor
  );
  legs.position.y = 0.4;
  group.add(legs);

  const shoulders = new THREE.Mesh(
    new THREE.SphereGeometry(0.4, 16, 16),
    armor
  );
  shoulders.position.set(0.48, 1.55, 0);
  group.add(shoulders);

  const chestGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.25),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.4
    })
  );
  chestGem.position.set(0, 1.35, 0.4);
  group.add(chestGem);

  return group;
}

function createPlayer() {
  const hero = HEROES[selectedHero];

  player = createBasicChampion(hero.color);
  scene.add(player);
  player.userData.health = hero.health;
  player.userData.speed = hero.speed;
  player.userData.damage = hero.damage;

  document.getElementById("heroName").textContent = hero.name;
  health = hero.health;
  updateHealth();
}

function createEnemy(index) {
  const enemy = createBasicChampion(0xd94e79);
  const angle = index * Math.PI * 2 / selectedMode;

  enemy.position.set(
    Math.sin(angle) * 10,
    0,
    -Math.cos(angle) * 10
  );

  enemy.userData.health = 100;
  enemy.userData.lastAttack = 0;

  scene.add(enemy);
  enemies.push(enemy);
}

function createShot() {
  if (!running) return;

  const shot = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 16, 16),
    new THREE.MeshBasicMaterial({
      color: HEROES[selectedHero].color
    })
  );

  shot.position.copy(player.position);
  shot.position.y += 1.4;

  shot.userData.velocity = new THREE.Vector3(
    -Math.sin(yaw), 0, -Math.cos(yaw)
  ).multiplyScalar(0.65);

  scene.add(shot);
  shots.push(shot);
}

function useAbility() {
  if (!running) return;

  const hero = HEROES[selectedHero];

  if (hero.id === "knight") {
    health = Math.min(hero.health, health + 30);
    updateHealth();
  }

  if (hero.id === "mage") {
    enemies.forEach(enemy => {
      if (enemy.position.distanceTo(player.position) < 8) {
        enemy.userData.health -= 30;
      }
    });
  }

  if (hero.id === "hunter") {
    player.position.x -= Math.sin(yaw) * 4;
    player.position.z -= Math.cos(yaw) * 4;
  }

  if (hero.id === "shadow") {
    enemies.forEach(enemy => {
      if (enemy.position.distanceTo(player.position) < 6) {
        enemy.userData.health -= 45;
      }
    });
  }
}

function updateHealth() {
  const maxHealth = HEROES[selectedHero].health;
  const percentage = Math.max(0, health / maxHealth * 100);

  document.getElementById("healthFill").style.width =
    percentage + "%";

  document.getElementById("healthText").textContent =
    Math.max(0, health) + " / " + maxHealth;
}

function updateEnemies() {
  for (let i = enemies.length - 1; i >= 0; i--) {
    const enemy = enemies[i];

    const direction = new THREE.Vector3()
      .subVectors(player.position, enemy.position);

    direction.y = 0;

    const distance = direction.length();

    if (enemy.userData.health <= 0) {
      scene.remove(enemy);
      enemies.splice(i, 1);
      coins += 10;
      document.getElementById("coins").textContent = coins;
      continue;
    }

    if (distance > 2.5) {
      direction.normalize();
      enemy.position.addScaledVector(direction, 0.025);
    }

    enemy.lookAt(player.position.x, 0, player.position.z);
  }
}

function updateShots() {
  for (let i = shots.length - 1; i >= 0; i--) {
    const shot = shots[i];
    shot.position.add(shot.userData.velocity);

    let hit = false;

    for (const enemy of enemies) {
      if (shot.position.distanceTo(enemy.position.clone().add(
        new THREE.Vector3(0, 1.3, 0)
      )) < 1.1) {
        enemy.userData.health -= HEROES[selectedHero].damage;
        hit = true;
        break;
      }
    }

    if (hit || shot.position.length() > 45) {
      scene.remove(shot);
      shots.splice(i, 1);
    }
  }
}

function updateCamera() {
  if (cameraMode === "third") {
    camera.position.set(
      player.position.x - Math.sin(yaw) * 6,
      player.position.y + 4,
      player.position.z + Math.cos(yaw) * 6
    );

    camera.lookAt(
      player.position.x,
      player.position.y + 1.3,
      player.position.z
    );
  } else {
    camera.position.set(
      player.position.x,
      player.position.y + 1.65,
      player.position.z
    );

    camera.rotation.set(0, yaw, 0);
  }
}

function animate() {
  if (!running) return;

  requestAnimationFrame(animate);

  const speed = player.userData.speed;

  const direction = new THREE.Vector3(
    -Math.sin(yaw) * moveY + Math.cos(yaw) * moveX,
    0,
    -Math.cos(yaw) * moveY - Math.sin(yaw) * moveX
  );

  player.position.addScaledVector(direction, speed);
  player.position.x = THREE.MathUtils.clamp(player.position.x, -20, 20);
  player.position.z = THREE.MathUtils.clamp(player.position.z, -20, 20);

  if (direction.length() > 0) {
    player.rotation.y = Math.atan2(direction.x, direction.z);
  }

  updateEnemies();
  updateShots();
  updateCamera();

  renderer.render(scene, camera);
}

function startGame() {
  if (!window.THREE) {
    alert("Three.js konnte nicht geladen werden. Prüfe deine Internetverbindung.");
    return;
  }

  document.getElementById("menu").style.display = "none";
  document.getElementById("game").style.display = "block";

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x101d3c);
  scene.fog = new THREE.Fog(0x101d3c, 25, 65);

  camera = new THREE.PerspectiveCamera(
    70, innerWidth / innerHeight, 0.1, 100
  );

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.outputEncoding = THREE.sRGBEncoding;

  document.body.appendChild(renderer.domElement);
  renderer.domElement.style.position = "fixed";
  renderer.domElement.style.inset = "0";
  renderer.domElement.style.zIndex = "-1";

  scene.add(new THREE.HemisphereLight(0xc5eaff, 0x25314b, 2));

  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.position.set(6, 12, 8);
  scene.add(sun);

  createArena();
  createPlayer();

  for (let i = 0; i < selectedMode; i++) {
    createEnemy(i);
  }

  running = true;
  animate();
}

document.getElementById("start").onclick = startGame;
document.getElementById("fire").onclick = createShot;
document.getElementById("skill").onclick = useAbility;

document.getElementById("switchCamera").onclick = () => {
  cameraMode = cameraMode === "third" ? "first" : "third";
};

document.getElementById("back").onclick = () => {
  running = false;
  location.reload();
};

const joystick = document.getElementById("joystick");
const stick = document.getElementById("stick");

joystick.addEventListener("pointerdown", event => {
  joystick.setPointerCapture(event.pointerId);
  updateStick(event);
});

joystick.addEventListener("pointermove", event => {
  if (event.buttons) updateStick(event);
});

joystick.addEventListener("pointerup", resetStick);
joystick.addEventListener("pointercancel", resetStick);

function updateStick(event) {
  const rect = joystick.getBoundingClientRect();

  let x = event.clientX - rect.left - 57.5;
  let y = event.clientY - rect.top - 57.5;

  const length = Math.hypot(x, y);
  const scale = Math.min(1, 45 / Math.max(1, length));

  x *= scale;
  y *= scale;

  moveX = x / 45;
  moveY = y / 45;

  stick.style.transform = `translate(${x}px, ${y}px)`;
}

function resetStick() {
  moveX = 0;
  moveY = 0;
  stick.style.transform = "translate(0,0)";
}

const aimArea = document.getElementById("aimArea");
let lastAimX = 0;

aimArea.addEventListener("pointerdown", event => {
  aimArea.setPointerCapture(event.pointerId);
  lastAimX = event.clientX;
});

aimArea.addEventListener("pointermove", event => {
  if (event.buttons) {
    yaw -= (event.clientX - lastAimX) * 0.006;
    lastAimX = event.clientX;
  }
});

window.addEventListener("resize", () => {
  if (!camera || !renderer) return;

  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
