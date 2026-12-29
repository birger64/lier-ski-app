const { getDefaultConfig } = require('expo/metro-config');
const https = require('node:https');
const config = getDefaultConfig(__dirname);
if (!require('./package.json').lierProduction) {
  config.resolver.blockList.push(/[/\\]\.production[/\\]/);
}
const upstreamPaths = /^(?:\/api\/channels\/lier-ski\/sites|\/api\/SnowDepths|\/api\/WeatherData\/[1-9]\d*\?hours=48|\/api\/(?:WebCamPictures|WeatherForecast)\/[1-9]\d*|\/api\/PrepStages(?:\/[1-9]\d*)?|\/api\/(?:PrepLog|PrepNews)\/[1-9]\d*|\/map\/[\w.%~-]+\.gpx)$/iu;
const bannerPath = /^\/api\/channels\/lier-ski\/ads\?placement=(?:home|weather|trail)-banner$/u;
// Development-only proxy for Preppa's API, which currently has no browser CORS header.
config.server = {
  ...config.server,
  enhanceMiddleware: (middleware) => (req, res, next) => {
    if (!req.url?.startsWith('/preppa/')) return middleware(req, res, next);
    const path = req.url.slice('/preppa'.length);
    if (req.method !== 'GET' || !(upstreamPaths.test(path) || bannerPath.test(path))) { res.writeHead(404); res.end(); return; }
    const upstream = https.get(`https://www.preppa.net${path}`, { timeout: 15000 }, (response) => {
      res.writeHead(response.statusCode || 502, { 'Content-Type': response.headers['content-type'] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      response.pipe(res);
    });
    upstream.on('timeout', () => upstream.destroy(new Error('Preppa timeout')));
    upstream.on('error', () => { if (!res.headersSent) res.writeHead(502); res.end(); });
    res.on('close', () => upstream.destroy());
  },
};
module.exports = config;
