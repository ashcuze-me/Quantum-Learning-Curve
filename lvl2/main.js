
import Phaser from "phaser";
import Level2Scene from "./scenes/Level2Scene.js";
import "./styles/style.css";

const config = {
  type: Phaser.AUTO,
  width: 1200,
  height: 760,
  parent: "app",
  backgroundColor: "#080e1b",
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  scene: [Level2Scene]
};

new Phaser.Game(config);
