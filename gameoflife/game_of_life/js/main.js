import { Camera, TileStore, WorldView } from './world.js';
import { TYPES, CELL_SIZE } from './constants.js';
import { EntityStore } from './entities.js';
import { Simulation } from './simulation.js';
import { UI } from './ui.js';

const canvas = document.getElementById('world');
const camera = new Camera();
const tiles = new TileStore();
const entities = new EntityStore();
const sim = new Simulation(tiles, entities);

const view = new WorldView(canvas, camera, tiles, entities);
const ui = new UI(sim, view);
ui.runLoop();

// Controls: mouse drag pan (sol veya orta tuş), arrows
let dragging = false; let last = {x:0,y:0}; let dragButton = 0;
canvas.addEventListener('mousedown', e=>{
  if(e.button===0 || e.button===1){ // sol veya orta tuş
    dragging = true; dragButton = e.button; last = {x:e.clientX, y:e.clientY};
    if(e.button===1){ e.preventDefault(); } // orta tuşta varsayılan kaydırmayı engelle
  }
});
window.addEventListener('mouseup', ()=>{ dragging=false; dragButton = 0; });
window.addEventListener('mousemove', e=>{
  if(!dragging) return; const dx = e.clientX - last.x; const dy = e.clientY - last.y; last = {x:e.clientX, y:e.clientY};
  camera.move(-Math.round(dx/(CELL_SIZE*camera.zoom)), -Math.round(dy/(CELL_SIZE*camera.zoom)));
  view.render(); updateCamInfo();
});
// İsteğe bağlı: Ctrl + teker ile zoom
canvas.addEventListener('wheel', e=>{
  if(e.ctrlKey){ e.preventDefault(); const factor = (e.deltaY<0) ? 1.15 : 1/1.15; camera.zoom = Math.max(0.5, Math.min(3, camera.zoom * factor)); view.render(); updateCamInfo(); }
});
window.addEventListener('keydown', e=>{
  if(e.key==='ArrowLeft') camera.move(-1,0);
  if(e.key==='ArrowRight') camera.move(1,0);
  if(e.key==='ArrowUp') camera.move(0,-1);
  if(e.key==='ArrowDown') camera.move(0,1);
  view.render(); updateCamInfo();
});

function updateCamInfo(){
  const el = document.getElementById('cameraInfo');
  el.textContent = `Kamera (${camera.x}, ${camera.y})`; }

// Initial render
view.render(); ui.updateCounts(); updateCamInfo();

// CSS helpers
const style = document.createElement('style'); style.textContent = `.chip{display:inline-block;width:12px;height:12px;border-radius:2px;margin-right:6px;vertical-align:middle}`; document.head.appendChild(style);