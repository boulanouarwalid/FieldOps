const { getDefaultConfig } = require('expo/metro-config');
const http = require('node:http');
const https = require('node:https');

const config = getDefaultConfig(__dirname);
const backend = new URL(process.env.FIELDOPS_PROXY_TARGET || 'http://127.0.0.1:8080');
const enhance = config.server.enhanceMiddleware;

config.server.enhanceMiddleware = (middleware, server) => {
  const metro = enhance ? enhance(middleware, server) : middleware;
  return (request, response, next) => {
    if (!request.url.startsWith('/api/')) return metro(request, response, next);
    const headers = { ...request.headers, host: backend.host };
    const client = backend.protocol === 'https:' ? https : http;
    const upstream = client.request(new URL(request.url, backend), { method: request.method, headers }, (result) => {
      response.writeHead(result.statusCode, result.headers);
      result.pipe(response);
    });
    upstream.on('error', () => {
      response.writeHead(502, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify({ message: 'FieldOps backend unavailable' }));
    });
    request.pipe(upstream);
  };
};

module.exports = config;
