
import Phaser from "phaser";
import Level1Scene from "./scenes/Level1Scene";
import "./styles/level1.css";

const config = {
  type: Phaser.AUTO,
  width: 900,
  height: 620,
  parent: "app",
  backgroundColor: "#0b1424",

  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },

  scene: [Level1Scene]
};

new Phaser.Game(config);
