
import Phaser from "phaser";
import IntroScene from "./scenes/IntroScene";
import Level1Scene from "./scenes/Level1Scene";
import Level2Scene from "./scenes/Level2Scene";
import Level3Scene from "./scenes/Level3Scene";
import "./styles/level1.css";

const config = {
  type: Phaser.AUTO,
  width: 900,
  height: 620,
  parent: "app",
  backgroundColor: "#090d16",

  render: { roundPixels: true },
  scale: { mode: Phaser.Scale.RESIZE },
  dom: { createContainer: true },

  scene: [IntroScene, Level1Scene, Level2Scene, Level3Scene]
};

new Phaser.Game(config);
