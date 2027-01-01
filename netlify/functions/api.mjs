import { EventEmitter } from 'node:events';
import { connectDB } from '../../server/src/config/db.js';
import { createApp } from '../../server/src/app.js';

const app = createApp();

export const handler = async (event) => {
  await connectDB();

  return new Promise((resolve) => {
    const rawPath = event.path || '/';
    const cleanPath = rawPath.replace(/^\/\.netlify\/functions\/api/, '/api');
    const qs = event.rawQuery ? `?${event.rawQuery}` : '';
    const url = `${cleanPath}${qs}`;

    const bodyBuffer = event.body
      ? Buffer.from(event.body, event.isBase64Encoded ? 'base64' : 'utf8')
      : Buffer.alloc(0);

    const req = new EventEmitter();
    req.url = url;
    req.originalUrl = url;
    req.method = event.httpMethod || 'GET';
    req.headers = Object.fromEntries(
      Object.entries(event.headers || {}).map(([k, v]) => [k.toLowerCase(), v])
    );
    req.connection = { encrypted: true };
    req.socket = { encrypted: true };

    const chunks = [];
    const headersOut = {};
    const res = new EventEmitter();
    res.statusCode = 200;
    res.locals = {};
    res.setHeader = (name, value) => {
      headersOut[name.toLowerCase()] = value;
    };
    res.getHeader = (name) => headersOut[name.toLowerCase()];
    res.removeHeader = (name) => {
      delete headersOut[name.toLowerCase()];
    };
    res.writeHead = (code, hdrs = {}) => {
      res.statusCode = code;
      for (const [k, v] of Object.entries(hdrs)) {
        headersOut[k.toLowerCase()] = v;
      }
      return res;
    };
    res.write = (chunk) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      return true;
    };
    res.end = (chunk) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      const multiValueHeaders = {};
      const singleHeaders = {};
      for (const [k, v] of Object.entries(headersOut)) {
        if (Array.isArray(v)) multiValueHeaders[k] = v;
        else singleHeaders[k] = String(v);
      }
      resolve({
        statusCode: res.statusCode,
        headers: singleHeaders,
        multiValueHeaders,
        body: Buffer.concat(chunks).toString('utf8'),
      });
    };

    app(req, res);

    process.nextTick(() => {
      if (bodyBuffer.length > 0) {
        req.emit('data', bodyBuffer);
      }
      req.emit('end');
    });
  });
};
