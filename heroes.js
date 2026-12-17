
const HEROES = [
  {
    id: "knight",
    name: "Kristall-Ritter",
    role: "Verteidigung",
    color: 0x168cff,
    secondary: 0x9bdcff,
    health: 150,
    speed: 4,
    ability: "Kristallschild"
  },
  {
    id: "mage",
    name: "Kristall-Magierin",
    role: "Magie",
    color: 0x982cff,
    secondary: 0xe2aaff,
    health: 90,
    speed: 5,
    ability: "Kristallblitz"
  },
  {
    id: "hunter",
    name: "Kristall-Jäger",
    role: "Schnelligkeit",
    color: 0x19b85b,
    secondary: 0x9affae,
    health: 110,
    speed: 8,
    ability: "Smaragd-Sprint"
  },
  {
    id: "shadow",
    name: "Schatten-Krieger",
    role: "Angriff",
    color: 0xe52b43,
    secondary: 0xff9a9a,
    health: 120,
    speed: 6,
    ability: "Schattenstoß"
  }
];

let selectedHero = HEROES[0];

function selectHero(id) {
  const hero = HEROES.find(item => item.id === id);

  if (!hero) return;

  selectedHero = hero;

  document.querySelectorAll(".hero-option").forEach(button => {
    button.classList.toggle(
      "selected",
      button.dataset.hero === id
    );
  });

  const name = document.getElementById("hero-name");
  const role = document.getElementById("hero-role");
  const ability = document.getElementById("hero-ability");

  if (name) name.textContent = hero.name;
  if (role) role.textContent = hero.role;
  if (ability) ability.textContent = hero.ability;

  if (typeof updatePlayerHero === "function") {
    updatePlayerHero(hero);
  }
}

function createHeroButtons() {
  const container = document.getElementById("hero-list");
  if (!container) return;

  container.innerHTML = "";

  HEROES.forEach(hero => {
    const button = document.createElement("button");

    button.className = "hero-option";
    button.dataset.hero = hero.id;
    button.textContent = hero.name;

    button.style.borderColor =
      "#" + hero.color.toString(16).padStart(6, "0");

    button.addEventListener("click", () => {
      selectHero(hero.id);
    });

    container.appendChild(button);
  });

  selectHero("knight");
}

window.HEROES = HEROES;
window.selectHero = selectHero;
window.createHeroButtons = createHeroButtons;
window.getSelectedHero = () => selectedHero;
