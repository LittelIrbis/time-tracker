// HEX (#7c4dff) -> RGBA с заданной прозрачностью (например, 0.5)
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