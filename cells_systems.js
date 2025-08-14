// BLOOD - liquid base
elements.blood = {
  color: "#aa0000",
  behavior: [
    "XX|XX|XX",
    "M2|XX|M2",
    "XX|XX|XX"
  ],
  category: "liquid",
  state: "liquid",
  viscosity: 0.9
};

// VEIN - solid structure spreading from blob
elements.vein = {
  color: "#550000",
  behavior: [
    "XX|XX|XX",
    "XX|XX|XX",
    "XX|XX|XX"
  ],
  category: "solid",
  state: "solid"
};

// IMMUNE CELL - liquid, fights cancer, evolves faster inside veins/blob
elements.immune_cell = {
  color: "#00c8ff",
  category: "life",
  state: "liquid",
  health: 10,
  evolutionPoints: 0,
  tick: function(pixel) {
    pixel.vx = (pixel.vx || 0) + (Math.random() - 0.5) * 0.3;
    pixel.vy = (pixel.vy || 0) + (Math.random() - 0.5) * 0.3;
    pixel.x += pixel.vx;
    pixel.y += pixel.vy;

    let neighbors = sandboxels.getNearbyPixels(pixel.x, pixel.y, 1);
    let insideBlob = neighbors.some(n => n.element === "vein" || n.element === "cancer_cell");

    if (insideBlob) {
      pixel.evolutionPoints = (pixel.evolutionPoints || 0) + 1;
    } else {
      pixel.evolutionPoints = Math.max(0, (pixel.evolutionPoints || 0) - 0.5);
    }

    if (pixel.evolutionPoints > 50) {
      pixel.color = "#0077aa";
      pixel.health = Math.min(20, (pixel.health || 10) + 0.05);
    } else {
      pixel.color = "#00c8ff";
    }

    neighbors.forEach(n => {
      if (n.element === "cancer_cell") {
        n.health = (n.health || 20) - 1;
        if (n.health <= 0) {
          sandboxels.setPixel(n.x, n.y, "immune_cell");
        }
      }
    });
  }
};

// CANCER CELL - evolves, fights immune cells, spawns antibodies
elements.cancer_cell = {
  color: "#ff5555",
  category: "life",
  state: "liquid",
  health: 20,
  evolutionPoints: 0,
  tick: function(pixel) {
    pixel.vx = (pixel.vx || 0) + (Math.random() - 0.5) * 0.15;
    pixel.vy = (pixel.vy || 0) + (Math.random() - 0.5) * 0.15;
    pixel.x += pixel.vx;
    pixel.y += pixel.vy;

    let neighbors = sandboxels.getNearbyPixels(pixel.x, pixel.y, 1);
    let insideVeinOrBlood = neighbors.some(n => n.element === "vein" || n.element === "blood");

    if (insideVeinOrBlood) {
      pixel.evolutionPoints = (pixel.evolutionPoints || 0) + 1;
    } else {
      pixel.evolutionPoints = Math.max(0, (pixel.evolutionPoints || 0) - 0.3);
    }

    if (pixel.evolutionPoints > 70) {
      pixel.color = "#cc2222";
      pixel.health = Math.min(40, (pixel.health || 20) + 0.1);
      pixel.evolutionPoints = 0;
    }

    if (Math.random() < 0.01) {
      sandboxels.spawn(pixel.x + 1, pixel.y, "antibody");
    }
  }
};

// ANTIBODY - fights immune cells
elements.antibody = {
  color: "#ffaa00",
  category: "life",
  state: "liquid",
  tick: function(pixel) {
    pixel.vx = (pixel.vx || 0) + (Math.random() - 0.5) * 0.4;
    pixel.vy = (pixel.vy || 0) + (Math.random() - 0.5) * 0.4;
    pixel.x += pixel.vx;
    pixel.y += pixel.vy;

    let neighbors = sandboxels.getNearbyPixels(pixel.x, pixel.y, 1);
    neighbors.forEach(n => {
      if (n.element === "immune_cell") {
        n.health = (n.health || 10) - 1;
        if (n.health <= 0) {
          sandboxels.setPixel(n.x, n.y, "antibody");
        }
      }
    });
  }
};

// THE BLOB - starts small, grows veins, spawns immune & cancer cells
elements.blob = {
  color: "#880000",
  category: "life",
  state: "solid",
  size: 1,
  tick: function(pixel) {
    if (!pixel.veinGrowthCooldown) pixel.veinGrowthCooldown = 0;
    pixel.veinGrowthCooldown--;

    if (pixel.veinGrowthCooldown <= 0) {
      if (pixel.size >= 3) {
        let spots = sandboxels.findEmptyNeighbors(pixel.x, pixel.y);
        if (spots.length > 0) {
          let [nx, ny] = spots[Math.floor(Math.random() * spots.length)];
          sandboxels.setPixel(nx, ny, "vein");
          pixel.veinGrowthCooldown = 30;
        }
      }
    }

    pixel.size = (pixel.size || 1) + 0.005;

    if (pixel.size > 2 && Math.random() < 0.02) {
      let spots = sandboxels.findEmptyNeighbors(pixel.x, pixel.y);
      if (spots.length > 0) {
        let [nx, ny] = spots[Math.floor(Math.random() * spots.length)];
        sandboxels.setPixel(nx, ny, "immune_cell");
      }
    }

    if (pixel.size > 3 && Math.random() < 0.01) {
      let spots = sandboxels.findEmptyNeighbors(pixel.x, pixel.y);
      if (spots.length > 0) {
        let [nx, ny] = spots[Math.floor(Math.random() * spots.length)];
        sandboxels.setPixel(nx, ny, "cancer_cell");
      }
    }

    let neighbors = sandboxels.getNearbyPixels(pixel.x, pixel.y, 1);
    neighbors.forEach(n => {
      if (n.element === "immune_cell" && pixel.size < 3) {
        sandboxels.setPixel(pixel.x, pixel.y, "blood");
      }
    });

    if (pixel.size < 3) {
      pixel.color = "#880000";
    } else if (pixel.size < 5) {
      pixel.color = "#660000";
    } else {
      pixel.color = "#440000";
    }
  }
};

// BLOB SPAWNER - places a blob instantly and disappears
elements.blob_spawner = {
  color: "#aa0000",
  category: "life",
  state: "solid",
  behavior: [
    "XX|XX|XX",
    "XX|XX|XX",
    "XX|XX|XX"
  ],
  tick: function(pixel) {
    if (!pixel.spawned) {
      sandboxels.setPixel(pixel.x, pixel.y, "blob");
      pixel.spawned = true;

      let neighbors = sandboxels.findEmptyNeighbors(pixel.x, pixel.y);
      for (let i = 0; i < neighbors.length && i < 3; i++) {
        let [nx, ny] = neighbors[i];
        sandboxels.setPixel(nx, ny, "blood");
      }
    }
  }
};
