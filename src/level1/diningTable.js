
export function drawDiningTable(scene) {
  const centerX = 450;
  const centerY = 300;

  // Outer dining table
  scene.add.ellipse(
    centerX, centerY, 570, 390, 0x172b3f
  ).setStrokeStyle(5, 0xc6a45b);

  // Inner table surface
  scene.add.ellipse(
    centerX, centerY, 510, 330, 0x20394d
  ).setStrokeStyle(2, 0x526b7e);

  // Table centerpiece
  scene.add.circle(centerX, centerY, 35, 0xc6a45b, 0.2);
  scene.add.circle(centerX, centerY, 15, 0xc6a45b, 0.5);

  return { centerX, centerY };
}

export function drawPeople(scene, people) {
  const positions = [
    { x: 250, y: 115 },
    { x: 450, y: 85 },
    { x: 650, y: 115 },
    { x: 250, y: 485 },
    { x: 450, y: 515 },
    { x: 650, y: 485 }
  ];

  return people.map((person, i) => {
    const pos = positions[i];

    const color = person.color === "red"
      ? 0xe34b58
      : 0x27b879;

    // Character circle
    const circle = scene.add.circle(
      pos.x, pos.y, 29, color
    ).setStrokeStyle(3, 0xffffff);

    // Character initials
    const initial = scene.add.text(
      pos.x, pos.y,
      person.name[0],
      {
        fontSize: "22px",
        fontStyle: "bold",
        color: "#ffffff"
      }
    ).setOrigin(0.5);

    // Name
    const name = scene.add.text(
      pos.x, pos.y + 42,
      person.name,
      {
        fontSize: "17px",
        color: "#ffffff",
        fontStyle: "bold"
      }
    ).setOrigin(0.5);

    return {
      ...person,
      x: pos.x,
      y: pos.y,
      circle,
      initial,
      name
    };
  });
}
