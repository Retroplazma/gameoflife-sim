import { TYPES, COLORS, SIM, CONFIG } from './constants.js';
import { fromScreen } from './world.js';

export class UI {
  constructor(sim, view){
    this.sim = sim; this.view = view;
    this.running = false; this.stepDelay = 20;
    this.series = []; // time series for counts
    this.mode = 'setup';
    this.selected = null; // seçili varlık/kare bilgisini sakla
    this.bind(); this.renderLegend();
  }
  bind(){
    this.el = {
      toggleRun: document.getElementById('toggleRun'),
      stepOnce: document.getElementById('stepOnce'),
      reset: document.getElementById('reset'),
      speed: document.getElementById('speed'),
      status: document.getElementById('status'),
      countsBody: document.getElementById('countsBody'),
      spark: document.getElementById('sparkline'),
      topInfoBar: document.getElementById('topInfoBar'),
      cameraInfo: document.getElementById('cameraInfo'),
      modeManual: document.getElementById('modeManual'),
      finishManual: document.getElementById('finishManual'),
      modeRandom: document.getElementById('modeRandom'),
      clearMap: document.getElementById('clearMap'),
      manualPanel: document.getElementById('manualPanel'),
      randomPanel: document.getElementById('randomPanel'),
      placeType: document.getElementById('placeType'),
      startSim: document.getElementById('startSim'),
      // zoom buttons
      zoomIn: document.getElementById('zoomIn'),
      zoomOut: document.getElementById('zoomOut'),
      // collapsible params
      paramToggle: document.getElementById('paramToggle'),
      paramPanel: document.getElementById('paramPanel'),
      // random counts
      countWater: document.getElementById('countWater'),
      countPlant1: document.getElementById('countPlant1'),
      countPlant2: document.getElementById('countPlant2'),
      countHerb1: document.getElementById('countHerb1'),
      countHerb2: document.getElementById('countHerb2'),
      countPredator: document.getElementById('countPredator'),
      // config inputs
      initHerbHunger: document.getElementById('initHerbHunger'),
      initHerbThirst: document.getElementById('initHerbThirst'),
      initHerbSafety: document.getElementById('initHerbSafety'),
      initPredHunger: document.getElementById('initPredHunger'),
      initPredThirst: document.getElementById('initPredThirst'),
      herbHungerStep: document.getElementById('herbHungerStep'),
      herbThirstStep: document.getElementById('herbThirstStep'),
      herbSafetyRadius: document.getElementById('herbSafetyRadius'),
      herbSafetyStep: document.getElementById('herbSafetyStep'),
      predHungerStep: document.getElementById('predHungerStep'),
      predThirstStep: document.getElementById('predThirstStep'),
      predEatGain: document.getElementById('predEatGain'),
      herbSpeed: document.getElementById('herbSpeed'),
      predSpeed: document.getElementById('predSpeed'),
      plantStageTime: document.getElementById('plantStageTime'),
      plantLargeSpreadWait: document.getElementById('plantLargeSpreadWait'),
      plantEatSmall: document.getElementById('plantEatSmall'),
      plantEatMedium: document.getElementById('plantEatMedium'),
      plantEatLarge: document.getElementById('plantEatLarge'),
      herbDrinkAdj: document.getElementById('herbDrinkAdj'),
      predDrinkAdj: document.getElementById('predDrinkAdj'),
      herbLife: document.getElementById('herbLife'),
    };
    this.el.toggleRun.addEventListener('click', ()=>{ this.running = !this.running; this.el.toggleRun.textContent = this.running? 'Durdur' : 'Başlat'; });
    this.el.stepOnce.addEventListener('click', ()=>{ if(!this.running) this.tick(); });
    this.el.reset.addEventListener('click', ()=>{ location.reload(); });
    this.el.speed.addEventListener('input', ()=>{
      const v = Number(this.el.speed.value); const ms = SIM.max_step_ms - (SIM.max_step_ms - SIM.min_step_ms) * (v/100);
      this.stepDelay = ms; });

    // Setup modları
    this.el.modeManual.addEventListener('click', ()=>{
      this.mode = 'manual'; this.el.manualPanel.style.display = '';
      this.el.randomPanel.style.display = 'none';
    });
    this.el.finishManual.addEventListener('click', ()=>{
      // Manuel yerleşim modunu sonlandır: tıklamalar sadece bilgi gösterecek
      this.mode = 'view';
      // Paneli gizle (isteğe bağlı)
      this.el.manualPanel.style.display = 'none';
    });

    // Zoom in/out buttons
    const clampZoom = (z)=> Math.max(0.5, Math.min(3, z));
    const updateCamInfo = ()=>{ if(this.el.cameraInfo) this.el.cameraInfo.textContent = `Kamera (${this.view.camera.x}, ${this.view.camera.y})`; };
    this.el.zoomIn.addEventListener('click', ()=>{ this.view.camera.zoom = clampZoom(this.view.camera.zoom * 1.2); this.view.render(); updateCamInfo(); });
    this.el.zoomOut.addEventListener('click', ()=>{ this.view.camera.zoom = clampZoom(this.view.camera.zoom / 1.2); this.view.render(); updateCamInfo(); });

    // Parametre paneli gizle/göster
    this.el.paramToggle.addEventListener('click', ()=>{
      const cur = this.el.paramPanel.style.display;
      this.el.paramPanel.style.display = (cur === 'none') ? '' : 'none';
    });
    this.el.modeRandom.addEventListener('click', ()=>{
      this.mode = 'random'; this.el.manualPanel.style.display = 'none';
      this.el.randomPanel.style.display = '';
      // rastgele yerleştir
      this.sim.seedRandom({
        water: Number(this.el.countWater.value),
        plant1: Number(this.el.countPlant1.value),
        plant2: Number(this.el.countPlant2.value),
        herb1: Number(this.el.countHerb1.value),
        herb2: Number(this.el.countHerb2.value),
        predator: Number(this.el.countPredator.value),
      });
      this.view.render(); this.updateCounts();
    });
    this.el.clearMap.addEventListener('click', ()=>{
      // tüm tile ve entity temizle
      this.sim.tiles.map = new Map(); this.sim.entities.list = [];
      this.view.render(); this.updateCounts();
    });
    this.el.startSim.addEventListener('click', ()=>{
      // CONFIG’i inputlardan güncelle
      CONFIG.init.herb.hunger = Number(this.el.initHerbHunger.value);
      CONFIG.init.herb.thirst = Number(this.el.initHerbThirst.value);
      CONFIG.init.herb.safety = Number(this.el.initHerbSafety.value);
      CONFIG.init.predator.hunger = Number(this.el.initPredHunger.value);
      CONFIG.init.predator.thirst = Number(this.el.initPredThirst.value);
      CONFIG.steps.herb.hunger = Number(this.el.herbHungerStep.value);
      CONFIG.steps.herb.thirst = Number(this.el.herbThirstStep.value);
      CONFIG.steps.herb.safety_radius = Number(this.el.herbSafetyRadius.value);
      CONFIG.steps.herb.safety_step = Number(this.el.herbSafetyStep.value);
      CONFIG.steps.predator.hunger = Number(this.el.predHungerStep.value);
      CONFIG.steps.predator.thirst = Number(this.el.predThirstStep.value);
      CONFIG.steps.predator.eat_gain = Number(this.el.predEatGain.value);
      CONFIG.speed.herb = Number(this.el.herbSpeed.value);
      CONFIG.speed.predator = Number(this.el.predSpeed.value);
      CONFIG.plants.stage_time = Number(this.el.plantStageTime.value);
      CONFIG.plants.large_spread_wait = Number(this.el.plantLargeSpreadWait.value);
      CONFIG.plants.eat_gain_small = Number(this.el.plantEatSmall.value);
      CONFIG.plants.eat_gain_medium = Number(this.el.plantEatMedium.value);
      CONFIG.plants.eat_gain_large = Number(this.el.plantEatLarge.value);
      CONFIG.steps.herb.drink_adjacent = Number(this.el.herbDrinkAdj.value);
      CONFIG.steps.predator.drink_adjacent = Number(this.el.predDrinkAdj.value);
      CONFIG.life.herb_lifespan = Number(this.el.herbLife.value);
      // simülasyonu başlat
      this.mode = 'run'; this.running = true; this.el.toggleRun.textContent = 'Durdur';
      this.el.status.textContent = 'Çalışıyor';
    });

    // Manuel yerleşim: canvas tıklaması
    // Canvas tıklama: bilgi gösterimi ve (manuel modda) yerleştirme
    this.view.canvas.addEventListener('click', (e)=>{
      const rect = this.view.canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left; const sy = e.clientY - rect.top;
      // Kesin dönüşüm için world.fromScreen kullan
      const { x: gx, y: gy } = fromScreen(this.view.camera, sx, sy);
      // Manuel modda yerleştir
      if(this.mode==='manual'){
        const t = this.el.placeType.value;
        if(t===TYPES.WATER || t===TYPES.PLANT1 || t===TYPES.PLANT2){ this.sim.tiles.set(gx,gy,t); }
        else { this.sim.entities.spawn(t, gx, gy); }
        this.view.render(); this.updateCounts();
      }
      // Seçim durumunu güncelle: öncelik varlık, yoksa tile/boş
      const ent = this.sim.entities.getAt(gx, gy);
      if(ent){ this.selected = { type:'entity', ref: ent }; }
      else {
        const tile = this.sim.tiles.get(gx, gy);
        this.selected = tile ? { type:'tile', x:gx, y:gy } : { type:'empty', x:gx, y:gy };
      }
      this.updateSelectionBar();
    });

    // Başlangıçta üst bar boş
    this.showCellInfo(null, null);
  }
  renderLegend(){
    const ul = document.getElementById('legendList'); ul.innerHTML = '';
    const order = [TYPES.WATER, TYPES.PLANT1, TYPES.PLANT2, TYPES.HERB1, TYPES.HERB2, TYPES.PREDATOR];
    const names = { water:'Su', plant1:'Bitki-1', plant2:'Bitki-2', herb1:'Otçul-1', herb2:'Otçul-2', predator:'Avcı' };
    for(const t of order){
      const li = document.createElement('li');
      li.innerHTML = `<span class="chip" style="background:${COLORS[t]}"></span> ${names[t]}`;
      ul.appendChild(li);
    }
  }
  updateCounts(){
    const c = this.sim.counts();
    const order = ['water','plant1','plant2','herb1','herb2','predator'];
    const names = { water:'Su', plant1:'Bitki-1', plant2:'Bitki-2', herb1:'Otçul-1', herb2:'Otçul-2', predator:'Avcı' };
    this.el.countsBody.innerHTML = '';
    for(const k of order){
      const tr = document.createElement('tr'); tr.innerHTML = `<td>${names[k]}</td><td>${c[k]}</td>`; this.el.countsBody.appendChild(tr);
    }
    // series keep last 200 points
    this.series.push(c); if(this.series.length>200) this.series.shift();
    this.drawSpark();
  }
  drawSpark(){
    const ctx = this.el.spark.getContext('2d'); const w = this.el.spark.width; const h = this.el.spark.height;
    ctx.clearRect(0,0,w,h); const order = ['herb1','herb2','predator']; const cols = ['#f4c542','#ff9f1a','#ff5555'];
    const max = Math.max(10, ...this.series.map(s=>Math.max(s.herb1,s.herb2,s.predator)));
    order.forEach((k, i)=>{
      ctx.strokeStyle = cols[i]; ctx.lineWidth = 1; ctx.beginPath();
      this.series.forEach((s, idx)=>{
        const x = Math.round(idx/Math.max(1,this.series.length-1)*(w-4))+2;
        const y = h-2 - Math.round((s[k]/max)*(h-4));
        if(idx===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
      });
      ctx.stroke();
    });
  }
  tick(){ this.sim.step(); this.view.render(); this.updateCounts(); this.updateSelectionBar(); this.el.status.textContent = `Tick ${this.sim.tick}`; }
  runLoop(){
    const loop = ()=>{ if(this.running) this.tick(); setTimeout(loop, this.stepDelay); };
    loop();
  }

  updateSelectionBar(){
    if(!this.selected){ this.showCellInfo(null, null); return; }
    if(this.selected.type==='entity'){
      const ref = this.selected.ref;
      if(ref && ref.alive){ this.showCellInfo(ref.x, ref.y); }
      else {
        if(this.el.topInfoBar) this.el.topInfoBar.innerHTML = '<span class="label">Seçilen varlık öldü</span>';
      }
      return;
    }
    if(this.selected.type==='tile' || this.selected.type==='empty'){
      this.showCellInfo(this.selected.x, this.selected.y);
    }
  }

  showCellInfo(x, y){
    if(!this.el.topInfoBar) return;
    if(x===null || y===null){ this.el.topInfoBar.innerHTML = ''; return; }
    // Tile ve entity bul
    const tile = this.sim.tiles.get(x,y);
    const entity = this.sim.entities.getAt(x,y);
    const wrap = [];
    wrap.push(`<span class="label">Seçim: (${x}, ${y})</span>`);
    if(entity){
      const chip = `<span class="chip" style="background:${COLORS[entity.type]}"></span>`;
      wrap.push(`${chip}<strong>${entity.type}</strong>`);
      // Barlar
      const m = (cls, pct)=>`<div class="meter ${cls}"><span style="width:${Math.max(0,Math.min(100,pct))}%"></span></div>`;
      wrap.push(`<span class="label">Açlık</span>${m('orange', entity.hunger)}`);
      wrap.push(`<span class="label">Susuzluk</span>${m('blue', entity.thirst)}`);
      if(entity.type===TYPES.HERB1 || entity.type===TYPES.HERB2){ wrap.push(`<span class="label">Güvenlik</span>${m('green', entity.safety)}`); }
      // Öncelik göstergesi
      let oncelik = '';
      if(entity.type===TYPES.HERB1 || entity.type===TYPES.HERB2){
        const min = Math.min(entity.hunger, entity.thirst, entity.safety);
        oncelik = (entity.thirst===min) ? 'Susuzluk' : (entity.safety===min ? 'Güvenlik' : 'Açlık');
      } else if(entity.type===TYPES.PREDATOR){
        const min = Math.min(entity.hunger, entity.thirst);
        oncelik = (entity.thirst===min) ? 'Susuzluk' : 'Açlık';
      }
      if(oncelik) wrap.push(`<span class="label">Öncelik: ${oncelik}</span>`);
    }
    if(tile){
      const tt = (typeof tile==='string') ? tile : tile.type;
      const chip = `<span class="chip" style="background:${COLORS[tt]}"></span>`;
      wrap.push(`${chip}<strong>${tt}</strong>`);
      if(tt===TYPES.PLANT1 || tt===TYPES.PLANT2){
        const stage = (typeof tile==='string') ? 1 : (tile.stage||1);
        const pct = stage===1?33:(stage===2?66:100);
        const label = stage===1? 'Küçük' : (stage===2? 'Orta' : 'Büyük');
        wrap.push(`<span class="label">Seviye: ${label}</span><div class="meter green"><span style="width:${pct}%"></span></div>`);
      }
    }
    if(!entity && !tile){ wrap.push('<span class="label">Boş kare</span>'); }
    this.el.topInfoBar.innerHTML = wrap.join(' ');
  }
}