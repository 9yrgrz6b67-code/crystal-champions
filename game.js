
(() => {
  const menu = document.getElementById("menu");
  const game = document.getElementById("game");
  const selection = document.getElementById("heroSelection");

  if (!window.THREE) {
    alert("Three.js konnte nicht geladen werden. Bitte Internetverbindung prüfen.");
    return;
  }

  let scene, camera, renderer;
  let player, playerCore;
  let enemies = [];
  let projectiles = [];
  let selectedMode = 1;
  let cameraMode = "third";
  let yaw = 0;
  let coins = 0;
  let health = 100;
  let running = false;
  let moveX = 0;
  let moveZ = 0;
  let lastTime = 0;

  const clock = new THREE.Clock();

  // Champion-Auswahl
  HEROES.forEach((hero, index) => {
    const button = document.createElement("button");
    button.className = "hero-option";
    button.textContent = hero.name;
    button.style.borderColor = "#" + hero.color.toString(16).padStart(6, "0");

    if (index === 0) button.classList.add("active");

    button.addEventListener("click", () => {
      selectHero(hero.id);

      selection.querySelectorAll("button").forEach(b =>
        b.classList.remove("active")
      );

      button.classList.add("active");
    });

    selection.appendChild(button);
  });

  // Spielmodus
  document.querySelectorAll("[data-mode]").forEach(button => {
    button.addEventListener("click", () => {
      selectedMode = Number(button.dataset.mode);

      document.querySelectorAll("[data-mode]").forEach(b =>
        b.classList.remove("active")
      );

      button.classList.add("active");
    });
  });

  // Kamera
  document.querySelectorAll("[data-camera]").forEach(button => {
    button.addEventListener("click", () => {
      cameraMode = button.dataset.camera;

      document.querySelectorAll("[data-camera]").forEach(b =>
        b.classList.remove("active")
      );

      button.classList.add("active");
    });
  });

  // Szene erstellen
  function createWorld() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07152b);
    scene.fog = new THREE.Fog(0x07152b, 35, 100);

    camera = new THREE.PerspectiveCamera(
      70,
      innerWidth / innerHeight,
      0.1,
      200
    );

    renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance"
    });

    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
    renderer.setSize(innerWidth, innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;

    renderer.domElement.id = "gameCanvas";
    renderer.domElement.style.position = "fixed";
    renderer.domElement.style.inset = "0";
    renderer.domElement.style.zIndex = "0";

    document.body.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0x9bcaff, 0x18223b, 1.5));

    const sun = new THREE.DirectionalLight(0xffffff, 2);
    sun.position.set(12, 25, 10);
    sun.castShadow = true;
    scene.add(sun);

    createArena();
    createPlayer();
    createEnemies();

    window.addEventListener("resize", resize);
  }

  function createArena() {
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(30, 30, 1, 64),
      new THREE.MeshStandardMaterial({
        color: 0x182b48,
        metalness: 0.65,
        roughness: 0.35
      })
    );

    floor.position.y = -0.5;
    floor.receiveShadow = true;
    scene.add(floor);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(24, 0.22, 8, 100),
      new THREE.MeshStandardMaterial({
        color: 0x29baff,
        emissive: 0x087bff,
        emissiveIntensity: 2
      })
    );

    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.1;
    scene.add(ring);

    // Kristallsäulen
    for (let i = 0; i < 12; i++) {
      const angle = i / 12 * Math.PI * 2;
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.7, 0),
        new THREE.MeshStandardMaterial({
          color: 0x27aaff,
          emissive: 0x087bff,
          emissiveIntensity: 1.5,
          metalness: 0.5,
          roughness: 0.2
        })
      );

      crystal.position.set(
        Math.cos(angle) * 21,
        2.2,
        Math.sin(angle) * 21
      );

      crystal.scale.y = 2.2;
      crystal.rotation.y = angle;
      scene.add(crystal);
    }

    // Zentrale Kristallstruktur
    const center = new THREE.Mesh(
      new THREE.OctahedronGeometry(3, 1),
      new THREE.MeshStandardMaterial({
        color: 0x54dfff,
        emissive: 0x008cff,
        emissiveIntensity: 2.5,
        metalness: 0.6,
        roughness: 0.15
      })
    );

    center.position.set(0, 3, 0);
    center.scale.y = 1.5;
    scene.add(center);

    // Dekorative Lichtpunkte
    for (let i = 0; i < 35; i++) {
      const star = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x9ceaff })
      );

      star.position.set(
        (Math.random() - 0.5) * 50,
        Math.random() * 12 + 1,
        (Math.random() - 0.5) * 50
      );

      scene.add(star);
    }
  }

  // Provisorisches 3D-Modell aus Geometrien
  function makeChampion(hero) {
    const group = new THREE.Group();

    const mainMaterial = new THREE.MeshStandardMaterial({
      color: hero.color,
      metalness: 0.7,
      roughness: 0.25
    });

    const glowMaterial = new THREE.MeshStandardMaterial({
      color: hero.secondary,
      emissive: hero.secondary,
      emissiveIntensity: 1.3,
      metalness: 0.5,
      roughness: 0.2
    });

    function part(geometry, material, x, y, z) {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      group.add(mesh);
      return mesh;
    }

    // Körper und Rüstung
    part(new THREE.CapsuleGeometry(0.48, 0.9, 5, 10),
      mainMaterial, 0, 1.25, 0);

    // Brustkristall
    part(new THREE.OctahedronGeometry(0.32),
      glowMaterial, 0, 1.55, -0.43);

    // Kopf und Helm
    part(new THREE.SphereGeometry(0.4, 16, 16),
      mainMaterial, 0, 2.15, 0);

    part(new THREE.OctahedronGeometry(0.25),
      glowMaterial, 0, 2.55, 0);

    // Schultern
    part(new THREE.SphereGeometry(0.38, 12, 12),
      mainMaterial, -0.62, 1.75, 0);

    part(new THREE.SphereGeometry(0.38, 12, 12),
      mainMaterial, 0.62, 1.75, 0);

    // Arme
    part(new THREE.CylinderGeometry(0.16, 0.21, 0.9, 10),
      mainMaterial, -0.67, 1.15, 0);

    part(new THREE.CylinderGeometry(0.16, 0.21, 0.9, 10),
      mainMaterial, 0.67, 1.15, 0);

    // Beine
    part(new THREE.CylinderGeometry(0.2, 0.24, 0.85, 10),
      mainMaterial, -0.25, 0.35, 0);

    part(new THREE.CylinderGeometry(0.2, 0.24, 0.85, 10),
      mainMaterial, 0.25, 0.35, 0);

    // Rücken-Kristall
    const back = part(
      new THREE.OctahedronGeometry(0.42),
      glowMaterial,
      0,
      1.65,
      0.5
    );

    back.rotation.z = Math.PI / 4;

    return group;
  }

  function createPlayer() {
    const hero = getSelectedHero();

    player = new THREE.Group();
    playerCore = makeChampion(hero);
    player.add(playerCore);

    player.position.set(0, 0, 8);
    scene.add(player);

    updateHeroDisplay(hero);
  }

  function updateHeroDisplay(hero) {
    const name = document.getElementById("heroName");
    if (name) name.textContent = hero.name;

    if (player && playerCore) {
      player.remove(playerCore);
      playerCore = makeChampion(hero);
      player.add(playerCore);
    }
  }

  window.updatePlayerHero = updateHeroDisplay;

  function createEnemies() {
    enemies.forEach(enemy => scene.remove(enemy.mesh));
    enemies = [];

    for (let i = 0; i < selectedMode; i++) {
      const hero = HEROES[(i + 1) % HEROES.length];
      const mesh = makeChampion({
        ...hero,
        color: 0xd84b70,
        secondary: 0xff8ca9
      });

      const angle = i / selectedMode * Math.PI * 2;

      mesh.position.set(
        Math.cos(angle) * 12,
        0,
        Math.sin(angle) * 12
      );

      scene.add(mesh);
      enemies.push({
        mesh,
        health: 100,
        direction: angle
      });
    }
  }

  function resize() {
    if (!camera || !renderer) return;

    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  }

  function updateCamera() {
    if (cameraMode === "first") {
      camera.position.set(
        player.position.x,
        player.position.y + 2.2,
        player.position.z
      );

      camera.rotation.order = "YXZ";
      camera.rotation.set(0, yaw, 0);
    } else {
      const distance = 7;

      camera.position.set(
        player.position.x - Math.sin(yaw) * distance,
        player.position.y + 5,
        player.position.z + Math.cos(yaw) * distance
      );

      camera.lookAt(
        player.position.x,
        player.position.y + 1.2,
        player.position.z
      );
    }
  }

  function animate(time) {
    requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.05);

    if (running) {
      updatePlayer(delta);
      updateEnemies(delta);
      updateProjectiles(delta);
      updateCamera();

      playerCore.rotation.y = Math.sin(time * 0.002) * 0.04;
    }

    renderer.render(scene, camera);
  }

  function updatePlayer(delta) {
    const hero = getSelectedHero();

    const forward = new THREE.Vector3(
      -Math.sin(yaw),
      0,
      -Math.cos(yaw)
    );

    const right = new THREE.Vector3(
      Math.cos(yaw),
      0,
      -Math.sin(yaw)
    );

    player.position.addScaledVector(forward, -moveZ * hero.speed * delta);
    player.position.addScaledVector(right, moveX * hero.speed * delta);

    player.position.x = THREE.MathUtils.clamp(player.position.x, -24, 24);
    player.position.z = THREE.MathUtils.clamp(player.position.z, -24, 24);
  }

  function updateEnemies(delta) {
    enemies.forEach(enemy => {
      enemy.mesh.rotation.y += delta * 0.5;

      const dx = player.position.x - enemy.mesh.position.x;
      const dz = player.position.z - enemy.mesh.position.z;
      const distance = Math.sqrt(dx * dx + dz * dz);

      if (distance > 4) {
        enemy.mesh.position.x += dx / distance * delta * 1.2;
        enemy.mesh.position.z += dz / distance * delta * 1.2;
      }
    });
  }

  function updateProjectiles(delta) {
    projectiles.forEach((shot, index) => {
      shot.mesh.position.addScaledVector(shot.velocity, delta);
      shot.life -= delta;

      if (shot.life <= 0) {
        scene.remove(shot.mesh);
        projectiles.splice(index, 1);
      }
    });
  }

  function shoot() {
    if (!running) return;

    const direction = new THREE.Vector3(
      -Math.sin(yaw),
      0,
      -Math.cos(yaw)
    );

    const shot = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 12),
      new THREE.MeshStandardMaterial({
        color: getSelectedHero().secondary,
        emissive: getSelectedHero().secondary,
        emissiveIntensity: 2
      })
    );

    shot.position.copy(player.position);
    shot.position.y += 1.5;
    shot.position.addScaledVector(direction, 1);

    scene.add(shot);

    projectiles.push({
      mesh: shot,
      velocity: direction.multiplyScalar(24),
      life: 2
    });
  }

  function useAbility() {
    if (!running) return;

    const hero = getSelectedHero();

    if (hero.id === "hunter") {
      moveZ = -1;
      setTimeout(() => moveZ = 0, 450);
    } else if (hero.id === "knight") {
      health = Math.min(150, health + 20);
      updateHealth();
    } else {
      shoot();
      shoot();
    }
  }

  function updateHealth() {
    document.getElementById("healthFill").style.width =
      (health / 150 * 100) + "%";

    document.getElementById("healthText").textContent =
      health + " / 150";
  }

  // Joystick
  const joystick = document.getElementById("joystick");
  const stick = document.getElementById("stick");

  if (joystick && stick) {
    joystick.addEventListener("pointerdown", event => {
      joystick.setPointerCapture(event.pointerId);
      moveJoystick(event);
    });

    joystick.addEventListener("pointermove", event => {
      if (event.buttons) moveJoystick(event);
    });

    joystick.addEventListener("pointerup", resetJoystick);
    joystick.addEventListener("pointercancel", resetJoystick);
  }

  function moveJoystick(event) {
    const rect = joystick.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    let x = event.clientX - centerX;
    let y = event.clientY - centerY;

    const max = rect.width * 0.32;
    const length = Math.sqrt(x * x + y * y);

    if (length > max) {
      x = x / length * max;
      y = y / length * max;
    }

    moveX = x / max;
    moveZ = y / max;

    stick.style.transform =
      `translate(${x}px, ${y}px)`;
  }

  function resetJoystick() {
    moveX = 0;
    moveZ = 0;
    stick.style.transform = "translate(0, 0)";
  }

  // Zielen durch Ziehen auf der rechten Bildschirmhälfte
  const aim = document.getElementById("aimArea");

  let aimPointer = null;
  let lastAimX = 0;

  if (aim) {
    aim.addEventListener("pointerdown", event => {
      aimPointer = event.pointerId;
      lastAimX = event.clientX;
      aim.setPointerCapture(event.pointerId);
    });

    aim.addEventListener("pointermove", event => {
      if (aimPointer !== event.pointerId) return;

      const change = event.clientX - lastAimX;
      yaw -= change * 0.006;
      lastAimX = event.clientX;
    });

    aim.addEventListener("pointerup", () => aimPointer = null);
    aim.addEventListener("pointercancel", () => aimPointer = null);
  }

  document.getElementById("fire").addEventListener("click", shoot);
  document.getElementById("skill").addEventListener("click", useAbility);

  document.getElementById("switchCamera").addEventListener("click", () => {
    cameraMode = cameraMode === "third" ? "first" : "third";
  });

  document.getElementById("back").addEventListener("click", () => {
    running = false;
    game.style.display = "none";
    menu.style.display = "flex";
  });

  document.getElementById("start").addEventListener("click", () => {
    menu.style.display = "none";
    game.style.display = "block";

    if (!renderer) {
      createWorld();
      requestAnimationFrame(animate);
    }

    running = true;
    health = 100;
    updateHealth();

    createEnemies();

    document.getElementById("coins").textContent = coins;
    document.getElementById("score").textContent = "0 : 0";
  });

})();
