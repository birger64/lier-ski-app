// Keep historical screen names where possible. Never send incoming URLs or route parameters.
export function analyticsScreen(path: string) {
  if (path === '/kamera') return 'Webkamera';
  if (/^\/kamera\/\d+$/.test(path)) return 'ImageView';
  if (path === '/vaer') return 'TemperatureView';
  if (/^\/vaer\/\d+$/.test(path)) return 'TemperatureGraph';
  if (/^\/vaer\/\d+\/varsel$/.test(path)) return 'WeatherForecast';
  if (path === '/loyper') return 'TrailAreas';
  if (/^\/area\/\d+$/.test(path)) return 'PrepStatus';
  if (/^\/area\/\d+\/\d+$/.test(path)) return 'PrepStatusDetail';
  if (path === '/om') return 'About';
}
