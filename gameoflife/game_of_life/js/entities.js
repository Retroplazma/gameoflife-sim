import { TYPES, SIM, CONFIG } from './constants.js';

export class Entity {
  constructor(type, x, y){
    this.type = type; this.x = x; this.y = y;
    // 0..100 ölçek başlangıç değerleri
    if(type===TYPES.PREDATOR){
      this.hunger = CONFIG.init.predator.hunger;
      this.thirst = CONFIG.init.predator.thirst;
    } else {
      this.hunger = CONFIG.init.herb.hunger;
      this.thirst = CONFIG.init.herb.thirst;
    }
    this.age = 0; // ömür sayacı
    this.alive = true;
  }
}

export class Herbivore extends Entity {
  constructor(kind, x, y){ super(kind, x, y); this.safety = CONFIG.init.herb.safety; this.wellBeingTicks = 0; }
  update(world){
    this.age++;
    // Her adımda azalışlar
    this.hunger = Math.max(0, this.hunger - CONFIG.steps.herb.hunger);
    this.thirst = Math.max(0, this.thirst - CONFIG.steps.herb.thirst);
    // Avcı yakınlığına göre güvenlik
    const nearPred = world.entities.findNearestOfType(this.x, this.y, TYPES.PREDATOR, CONFIG.steps.herb.safety_radius);
    if(nearPred){ this.safety = Math.max(0, this.safety - CONFIG.steps.herb.safety_step); }

    // Öncelik: en düşük değişken (eşitlikte Susuzluk > Güvenlik > Açlık)
    const min = Math.min(this.hunger, this.thirst, this.safety);
    const target = (this.thirst===min) ? 'thirst' : (this.safety===min ? 'safety' : 'hunger');
    const speed = CONFIG.speed.herb;
    if(target==='thirst'){
      const water = world.findNearestTile(this.x, this.y, TYPES.WATER, SIM.search_radius);
      if(water){
        const dx = Math.sign(water.x - this.x)*speed; const dy = Math.sign(water.y - this.y)*speed;
        safeMove(this, world, dx, dy);
      } else { randomWalkSafe(this, speed, world); }
    } else if(target==='hunger'){
      const foodType = this.type === TYPES.HERB1 ? TYPES.PLANT1 : TYPES.PLANT2;
      const food = world.findNearestTile(this.x, this.y, foodType, SIM.search_radius);
      if(food){
        const dx = Math.sign(food.x - this.x)*speed; const dy = Math.sign(food.y - this.y)*speed;
        safeMove(this, world, dx, dy);
      } else { randomWalkSafe(this, speed, world); }
    } else { // safety
      if(nearPred){
        const dx = Math.sign(this.x - nearPred.x); const dy = Math.sign(this.y - nearPred.y);
        safeMove(this, world, dx*speed, dy*speed);
      } else { randomWalkSafe(this, speed, world); }
    }

    // Susuzluk toparlanma: su komşuluğunda
    if(hasAdjacentWater(world, this.x, this.y)){
      this.thirst = Math.min(100, this.thirst + CONFIG.steps.herb.drink_adjacent);
    }
    // Tüketim: bitki
    const under = world.tiles.get(this.x, this.y);
    const ut = under && (typeof under === 'string' ? under : under.type);
    const foodType = this.type === TYPES.HERB1 ? TYPES.PLANT1 : TYPES.PLANT2;
    if(ut === foodType){
      // Bitki aşamasına göre açlık artışı
      let gain = 10;
      if(typeof under !== 'string'){
        const st = under.stage || 1;
        gain = st===1 ? CONFIG.plants.eat_gain_small : (st===2 ? CONFIG.plants.eat_gain_medium : CONFIG.plants.eat_gain_large);
      } else {
        gain = CONFIG.plants.eat_gain_small;
      }
      this.hunger = Math.min(100, this.hunger + gain);
      // Bitki tüketimi: büyük/orta -> küçük; küçük -> sil
      if(typeof under !== 'string' && under.stage>1){ under.stage = 1; under.stageTick = 0; under.largeTick = 0; }
      else { world.tiles.del(this.x, this.y); }
    }

    // Ölüm (0 seviyesine düşerse)
    if(this.hunger<=0 || this.thirst<=0){ this.alive = false; }
    // Ömür
    if(this.age >= CONFIG.life.herb_lifespan){ this.alive = false; }
    // Üreme: 5 tick boyunca 70 üzeri ise
    if(this.hunger>=70 && this.thirst>=70 && this.safety>=70){ this.wellBeingTicks++; } else { this.wellBeingTicks = 0; }
    if(this.wellBeingTicks >= 5){
      world.entities.spawn(this.type, this.x + rnd1(), this.y + rnd1());
      this.wellBeingTicks = 0;
    }
  }
}

export class Predator extends Entity {
  constructor(x, y){ super(TYPES.PREDATOR, x, y); }
  update(world){
    // Her adımda azalışlar
    this.hunger = Math.max(0, this.hunger - CONFIG.steps.predator.hunger);
    this.thirst = Math.max(0, this.thirst - CONFIG.steps.predator.thirst);
    // Öncelik: Susuzluk ve Açlık arasında (eşitlikte Susuzluk öncelikli)
    const prey = world.entities.findNearestHerb(this.x, this.y, SIM.search_radius);
    const min = Math.min(this.hunger, this.thirst);
    const speed = CONFIG.speed.predator;
    if(this.thirst === min){
      const water = world.findNearestTile(this.x, this.y, TYPES.WATER, SIM.search_radius);
      if(water){
        const dx = Math.sign(water.x - this.x)*speed; const dy = Math.sign(water.y - this.y)*speed;
        safeMove(this, world, dx, dy);
      } else if(prey){
        const dx = Math.sign(prey.x - this.x)*speed; const dy = Math.sign(prey.y - this.y)*speed;
        safeMove(this, world, dx, dy);
      } else { randomWalkSafe(this, speed, world); }
    } else {
      if(prey){
        const dx = Math.sign(prey.x - this.x)*speed; const dy = Math.sign(prey.y - this.y)*speed;
        safeMove(this, world, dx, dy);
      } else { randomWalkSafe(this, speed, world); }
    }
    // Susuzluk toparlanma: su komşuluğunda
    if(hasAdjacentWater(world, this.x, this.y)){
      this.thirst = Math.min(100, this.thirst + CONFIG.steps.predator.drink_adjacent);
    }
    // Avlanma: aynı karede otçul varsa tüket
    const victim = world.entities.getAt(this.x, this.y, [TYPES.HERB1, TYPES.HERB2]);
    if(victim){ victim.alive = false; this.hunger = Math.min(100, this.hunger + CONFIG.steps.predator.eat_gain); }
    // Ölüm
    if(this.hunger<=0 || this.thirst<=0){ this.alive = false; }
    // Üreme (yüksek durumdaysa)
    if(this.hunger>70 && this.thirst>50){
      if(Math.random() < SIM.reproduce_prob*0.6){ world.entities.spawn(TYPES.PREDATOR, this.x + rnd1(), this.y + rnd1()); }
    }
  }
}

function randomWalk(e, speed=1){ e.x += rnd1()*speed; e.y += rnd1()*speed; }
function randomWalkSafe(e, speed, world){
  const dx = rnd1()*speed; const dy = rnd1()*speed; safeMove(e, world, dx, dy);
}
function rnd1(){ return Math.round(Math.random()*2-1); }

function isWaterAt(world, x, y){
  const t = world.tiles.get(x, y);
  const tt = t && (typeof t === 'string' ? t : t.type);
  return tt === TYPES.WATER;
}
function safeMove(e, world, dx, dy){
  const nx = e.x + dx; const ny = e.y + dy;
  if(isWaterAt(world, nx, ny)) return; // su karesine girme
  e.x = nx; e.y = ny;
}
function hasAdjacentWater(world, x, y){
  return isWaterAt(world, x+1, y) || isWaterAt(world, x-1, y) || isWaterAt(world, x, y+1) || isWaterAt(world, x, y-1);
}

export class EntityStore {
  constructor(){ this.list = []; }
  spawn(type, x, y){
    if(type === TYPES.PREDATOR) this.list.push(new Predator(x,y));
    else if(type === TYPES.HERB1 || type === TYPES.HERB2) this.list.push(new Herbivore(type,x,y));
  }
  getAt(x,y, types){
    return this.list.find(e => e.alive && e.x === x && e.y === y && (!types || types.includes(e.type)));
  }
  findNearestOfType(x,y, type, radius){
    let best = null, bestD = Infinity;
    for(const e of this.list){
      if(!e.alive || e.type !== type) continue;
      const d = Math.abs(e.x - x) + Math.abs(e.y - y);
      if(d < bestD && d <= radius){ best = e; bestD = d; }
    }
    return best;
  }
  findNearestHerb(x,y, radius){
    let best = null, bestD = Infinity;
    for(const e of this.list){
      if(!e.alive || (e.type !== TYPES.HERB1 && e.type !== TYPES.HERB2)) continue;
      const d = Math.abs(e.x - x) + Math.abs(e.y - y);
      if(d < bestD && d <= radius){ best = e; bestD = d; }
    }
    return best;
  }
  step(world){
    for(const e of this.list){ if(e.alive) e.update(world); }
    // cleanup dead
    this.list = this.list.filter(e => e.alive);
  }
  count(){
    return {
      herb1: this.list.filter(e=>e.type===TYPES.HERB1).length,
      herb2: this.list.filter(e=>e.type===TYPES.HERB2).length,
      predator: this.list.filter(e=>e.type===TYPES.PREDATOR).length,
    };
  }
}