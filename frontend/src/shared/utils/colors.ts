// HEX -> RGBA с заданной прозрачностью
export function hexToRgba(hex: string, alpha: number = 1): string {
    
  if (!hex) return `rgba(136, 136, 136, ${alpha})`;
  
  let c = hex.substring(1).split('');
  if (c.length === 3) {
    c = [c[0], c[0], c[1], c[1], c[2], c[2]];
  }
  const r = parseInt(c[0] + c[1], 16);
  const g = parseInt(c[2] + c[3], 16);
  const b = parseInt(c[4] + c[5], 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// hexToRgba у тебя уже есть. Добавим функцию для осветления/затемнения
export function adjustColor(hex: string, percent: number): string {
  // percent > 0 — осветляет, < 0 — затемняет
  let c = hex.substring(1).split('');
  if (c.length === 3) c = [c[0], c[0], c[1], c[1], c[2], c[2]];
  
  let r = parseInt(c[0] + c[1], 16);
  let g = parseInt(c[2] + c[3], 16);
  let b = parseInt(c[4] + c[5], 16);

  r = Math.min(255, Math.max(0, r + Math.round(255 * (percent / 100))));
  g = Math.min(255, Math.max(0, g + Math.round(255 * (percent / 100))));
  b = Math.min(255, Math.max(0, b + Math.round(255 * (percent / 100))));

  return '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('');
}
