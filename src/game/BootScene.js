import Phaser from 'phaser';
import { WORLD_ASSETS, buildKeyedPropCanvas, buildTintedBackdropCanvas } from './assets.js';
import { ACT_META } from './constants.js';
import { generateProceduralTextures } from './textures.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload() {
    this.load.image('world_bg', WORLD_ASSETS.backdrop);
    this.load.image('prop_crystal_raw', WORLD_ASSETS.crystalRaw);
    this.load.image('prop_flora_raw', WORLD_ASSETS.floraRaw);
  }

  create() {
    generateProceduralTextures(this);

    // Alpha-key isolated painted props cleanly while preserving internal shadows
    if (this.textures.exists('prop_crystal_raw') && !this.textures.exists('prop_crystal')) {
      const img = this.textures.get('prop_crystal_raw').getSourceImage();
      this.textures.addCanvas('prop_crystal', buildKeyedPropCanvas(img, 20, 30));
    }
    if (this.textures.exists('prop_flora_raw') && !this.textures.exists('prop_flora')) {
      const img = this.textures.get('prop_flora_raw').getSourceImage();
      this.textures.addCanvas('prop_flora', buildKeyedPropCanvas(img, 20, 30));
    }

    // Bake distinct atmospheric color-graded parallax backdrops for each of the 4 acts
    if (this.textures.exists('world_bg')) {
      const bgImg = this.textures.get('world_bg').getSourceImage();
      for (const act of ACT_META) {
        const key = `bg_act_${act.id}`;
        if (!this.textures.exists(key)) {
          this.textures.addCanvas(key, buildTintedBackdropCanvas(bgImg, act));
        }
      }
    }

    this.scene.start('AdventureScene');
  }
}
