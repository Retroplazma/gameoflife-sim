import { TYPES, WORLD, CONFIG } from './constants.js';

export class Simulation {
  constructor(tiles, entities){ this.tiles = tiles; this.entities = entities; this.tick = 0; }
  seedInitial(center={x:0,y:0}){
    const { radius } = WORLD.initial;
    const place = (n, type) => {
      for(let i=0;i<n;i++){
        const a = Math.random()*Math.PI*2; const r = Math.floor(Math.random()*radius);
        const x = center.x + Math.round(Math.cos(a)*r);
        const y = center.y + Math.round(Math.sin(a)*r);
        if(type === TYPES.WATER || type === TYPES.PLANT1 || type === TYPES.PLANT2) this.tiles.set(x,y,type);
        else this.entities.spawn(type,x,y);
      }
    };
    place(WORLD.initial.water_pools, TYPES.WATER);
    place(WORLD.initial.plants1, TYPES.PLANT1);
    place(WORLD.initial.plants2, TYPES.PLANT2);
    place(WORLD.initial.herb1, TYPES.HERB1);
    place(WORLD.initial.herb2, TYPES.HERB2);
    place(WORLD.initial.predators, TYPES.PREDATOR);
  }
  seedRandom(counts){
    const { water, plant1, plant2, herb1, herb2, predator } = counts;
    const bounds = 100; // +/- rastgele dağıtım aralığı
    const place = (n, type) => {
      for(let i=0;i<n;i++){
        const x = Math.round(Math.random()*bounds - bounds/2);
        const y = Math.round(Math.random()*bounds - bounds/2);
        if(type === TYPES.WATER || type === TYPES.PLANT1 || type === TYPES.PLANT2) this.tiles.set(x,y,type);
        else this.entities.spawn(type,x,y);
      }
    };
    place(water||0, TYPES.WATER);
    place(plant1||0, TYPES.PLANT1);
    place(plant2||0, TYPES.PLANT2);
    place(herb1||0, TYPES.HERB1);
    place(herb2||0, TYPES.HERB2);
    place(predator||0, TYPES.PREDATOR);
  }
  regrowPlants(){
    const { plant1_rate, plant2_rate, near_water_bonus } = WORLD.regrow;
    // random cells near existing water get plants
    for(const [key, type] of this.tiles.entries()){
      if(type !== TYPES.WATER) continue;
      const [x,y] = key.split(',').map(Number);
      for(let i=0;i<3;i++){
        const nx = x + Math.round(Math.random()*4-2);
        const ny = y + Math.round(Math.random()*4-2);
        if(!this.tiles.has(nx,ny)){
          if(Math.random() < plant1_rate + near_water_bonus) this.tiles.set(nx,ny,TYPES.PLANT1);
          if(Math.random() < plant2_rate + near_water_bonus) this.tiles.set(nx,ny,TYPES.PLANT2);
        }
      }
    }
    // random regrow elsewhere
    for(let i=0;i<40;i++){
      const nx = Math.round(Math.random()*200-100);
      const ny = Math.round(Math.random()*200-100);
      if(!this.tiles.has(nx,ny)){
        if(Math.random() < plant1_rate) this.tiles.set(nx,ny,TYPES.PLANT1);
        if(Math.random() < plant2_rate) this.tiles.set(nx,ny,TYPES.PLANT2);
      }
    }
  }
  step(){
    this.tick++;
    // entities act
    this.entities.step(this);
    // plants regrow sometimes
    if(this.tick % 10 === 0) this.regrowPlants();
    // bitki aşamaları
    this.updatePlantStages();
  }
  updatePlantStages(){
    for(const [key, val] of this.tiles.entries()){
      const xyt = key; const cell = val;
      if(!cell || typeof cell === 'string') continue;
      if(cell.type !== TYPES.PLANT1 && cell.type !== TYPES.PLANT2) continue;
      cell.stageTick++;
      if(cell.stage < 3 && cell.stageTick >= CONFIG.plants.stage_time){
        cell.stage++; cell.stageTick = 0;
        if(cell.stage === 3) cell.largeTick = 0;
      } else if(cell.stage === 3){
        cell.largeTick++;
        if(cell.largeTick >= CONFIG.plants.large_spread_wait){
          // komşu boş kare var mı kontrol et; yoksa yayılma yapma
          const [x,y] = xyt.split(',').map(Number);
          const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
          const empties = [];
          for(const [dx,dy] of dirs){ const nx = x+dx, ny = y+dy; if(!this.tiles.has(nx,ny)) empties.push([nx,ny]); }
          if(empties.length>0){
            const [nx,ny] = empties[Math.floor(Math.random()*empties.length)];
            this.tiles.set(nx,ny,cell.type);
            // yayılma olduysa mevcut bitkiyi küçük seviyeye indir
            cell.stage = 1; cell.stageTick = 0; cell.largeTick = 0;
          }
          // boş yoksa büyük kalmaya devam etsin ve sayaç sıfırlansın
          cell.largeTick = 0;
        }
      }
    }
  }
  findNearestTile(x,y, type, radius){
    let best=null,bestD=Infinity; // brute-force over tiles store
    for(const [key,t] of this.tiles.entries()){
      const tt = (typeof t === 'string') ? t : t.type;
      if(tt!==type) continue; const [tx,ty] = key.split(',').map(Number);
      const d = Math.abs(tx-x)+Math.abs(ty-y);
      if(d < bestD && d <= radius){ best = {x:tx,y:ty}; bestD = d; }
    }
    return best;
  }
  counts(){
    let water=0, p1=0, p2=0; for(const [,t] of this.tiles.entries()){ const tt = (typeof t === 'string') ? t : t.type; if(tt===TYPES.WATER) water++; else if(tt===TYPES.PLANT1) p1++; else if(tt===TYPES.PLANT2) p2++; }
    const ec = this.entities.count();
    return { water, plant1: p1, plant2: p2, herb1: ec.herb1, herb2: ec.herb2, predator: ec.predator };
  }
}