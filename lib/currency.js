const euroFormatter = new Intl.NumberFormat('it-IT', {
  style: 'currency',
  currency: 'EUR',
});

export function formatEuro(value) {
  const numeric = Number.isFinite(value) ? value : 0;
  return euroFormatter.format(numeric);
}
