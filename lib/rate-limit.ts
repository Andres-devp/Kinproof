/** Límite en memoria por IP (ventana deslizante de 60 s). Suficiente para una demo pública. */
const golpes = new Map<string, number[]>();

export function limitar(ip: string, maxPorMinuto = 15): boolean {
  const ahora = Date.now();
  const recientes = (golpes.get(ip) ?? []).filter((t) => ahora - t < 60_000);
  if (recientes.length >= maxPorMinuto) {
    golpes.set(ip, recientes);
    return false;
  }
  recientes.push(ahora);
  golpes.set(ip, recientes);
  if (golpes.size > 5000) golpes.clear();
  return true;
}
