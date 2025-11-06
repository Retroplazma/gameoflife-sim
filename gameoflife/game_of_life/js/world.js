import { CELL_SIZE, GRID_COLOR, GRID_BOLD_COLOR, TYPES, COLORS, WORLD } from './constants.js';

export class Camera {
  constructor() { this.x = 0; this.y = 0; this.zoom = 1; }
  move(dx, dy) { this.x += dx; this.y += dy; }
}

// Sparse grid: key = "x,y" => type string
export class TileStore {
  constructor() { this.map = new Map(); }
  key(x,y){ return `${x},${y}`; }
  get(x,y){ return this.map.get(this.key(x,y)); }
  set(x,y,type){
    // Bitki aşamalarını desteklemek için değerleri nesne olarak sakla
    const val = (type===TYPES.PLANT1 || type===TYPES.PLANT2)
      ? { type, stage: 1, stageTick: 0, largeTick: 0 }
      : { type };
    this.map.set(this.key(x,y), val);
  }
  del(x,y){ this.map.delete(this.key(x,y)); }
  has(x,y){ return this.map.has(this.key(x,y)); }
  entries(){ return this.map.entries(); }
}

export class WorldView {
  constructor(canvas, camera, tiles, entities) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.camera = camera;
    this.tiles = tiles; // TileStore
    this.entities = entities; // array
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }
  resize(){
    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.floor(this.canvas.clientWidth * dpr);
    this.canvas.height = Math.floor(this.canvas.clientHeight * dpr);
    this.ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  clear(){
    this.ctx.fillStyle = '#0b0f13';
    this.ctx.fillRect(0,0,this.canvas.width, this.canvas.height);
  }
  drawGrid(){
    const { ctx } = this;
    const cell = CELL_SIZE * this.camera.zoom;
    const w = this.canvas.clientWidth; const h = this.canvas.clientHeight;
    const offX = (this.camera.x % 1) * cell;
    const offY = (this.camera.y % 1) * cell;
    ctx.strokeStyle = GRID_COLOR; ctx.lineWidth = 1;
    ctx.beginPath();
    for(let x = -offX; x <= w; x += cell){ ctx.moveTo(x,0); ctx.lineTo(x,h); }
    for(let y = -offY; y <= h; y += cell){ ctx.moveTo(0,y); ctx.lineTo(w,y); }
    ctx.stroke();
    // bold lines every WORLD.vis.bold_every
    ctx.strokeStyle = GRID_BOLD_COLOR; ctx.lineWidth = 1.5; ctx.beginPath();
    const bold = WORLD.vis.bold_every * cell;
    for(let x = -offX; x <= w; x += bold){ ctx.moveTo(x,0); ctx.lineTo(x,h); }
    for(let y = -offY; y <= h; y += bold){ ctx.moveTo(0,y); ctx.lineTo(w,y); }
    ctx.stroke();
  }
  toScreen(x, y){
    const cell = CELL_SIZE * this.camera.zoom;
    const sx = Math.round((x - this.camera.x) * cell);
    const sy = Math.round((y - this.camera.y) * cell);
    return [sx, sy];
  }
  drawTiles(){
    const cell = CELL_SIZE * this.camera.zoom;
    for(const [key, type] of this.tiles.entries()){
      const [x,y] = key.split(',').map(Number);
      const [sx, sy] = this.toScreen(x, y);
      // culling
      if(sx < -cell || sy < -cell || sx > this.canvas.clientWidth || sy > this.canvas.clientHeight) continue;
      const t = typeof type === 'string' ? type : type.type;
      let col = COLORS[t];
      // Bitki aşamasına göre tonlama
      if(typeof type !== 'string' && (t===TYPES.PLANT1 || t===TYPES.PLANT2)){
        const stage = type.stage || 1;
        col = shadeColor(col, stage===1 ? 20 : (stage===3 ? -20 : 0));
      }
      this.ctx.fillStyle = col;
      this.ctx.fillRect(sx+1, sy+1, cell-2, cell-2);
    }
  }
  drawEntities(){
    const cell = CELL_SIZE * this.camera.zoom;
    for(const e of this.entities.list){
      const [sx, sy] = this.toScreen(e.x, e.y);
      if(sx < -cell || sy < -cell || sx > this.canvas.clientWidth || sy > this.canvas.clientHeight) continue;
      this.ctx.fillStyle = COLORS[e.type];
      this.ctx.fillRect(sx+2, sy+2, cell-4, cell-4);
    }
  }
  render(){
    this.clear();
    this.drawGrid();
    this.drawTiles();
    this.drawEntities();
  }
}

export function randomInRadius(radius){
  const a = Math.random()*Math.PI*2; const r = Math.floor(Math.random()*radius);
  return { dx: Math.round(Math.cos(a)*r), dy: Math.round(Math.sin(a)*r) };
}

// Ekran koordinatlarını dünya grid koordinatlarına çevir
export function fromScreen(camera, sx, sy){
  const cell = CELL_SIZE * camera.zoom;
  const gx = camera.x + Math.floor(sx / cell);
  const gy = camera.y + Math.floor(sy / cell);
  return { x: gx, y: gy };
}

// Basit renk tonlama (hex #rrggbb). amount: -100..100 (negatif koyulaştırır)
function shadeColor(hex, amount){
  try{
    const h = hex.replace('#','');
    const r = Math.max(0, Math.min(255, parseInt(h.substring(0,2),16) + Math.round(255*amount/100)));
    const g = Math.max(0, Math.min(255, parseInt(h.substring(2,4),16) + Math.round(255*amount/100)));
    const b = Math.max(0, Math.min(255, parseInt(h.substring(4,6),16) + Math.round(255*amount/100)));
    const toHex = (n)=> n.toString(16).padStart(2,'0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }catch(e){ return hex; }
}