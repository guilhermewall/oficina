export function normalizePlaca(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function formatPlacaExibicao(placaNormalizada: string): string {
  const placa = normalizePlaca(placaNormalizada);
  if (placa.length !== 7) return placa;
  return `${placa.slice(0, 3)}-${placa.slice(3)}`;
}
