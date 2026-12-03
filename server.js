// FindIt Campus backend (plain Node.js, no extra packages)
const http = require('http');

const PORT = process.env.PORT || 3000; // Render gives the PORT

// Data is kept in memory, so it resets when the server restarts
const items = [
  { id: 1, type: 'Lost', name: 'Blue backpack', cat: 'Bags', place: 'Central Library', date: '2026-12-02', desc: 'Navy blue with a bottle pocket.' },
  { id: 2, type: 'Found', name: 'Student ID card', cat: 'Cards', place: 'Main canteen', date: '2026-12-02', desc: 'Name hidden for privacy.' },
  { id: 3, type: 'Found', name: 'Scientific calculator', cat: 'Electronics', place: 'Lecture Hall 3', date: '2026-12-01', desc: 'Left on the last bench.' },
  { id: 4, type: 'Lost', name: 'Set of keys', cat: 'Keys', place: 'Sports ground', date: '2026-11-30', desc: 'Three keys on one ring.' }
];
const claims = []; // private: never sent back to the browser

function send(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*', // CORS: lets the Cloudflare site call this server
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(data));
}

function readBody(req, done) {
  let body = '';
  req.on('data', chunk => {
    body += chunk;
    if (body.length > 500000) req.destroy(); // block very large uploads
  });
  req.on('end', () => {
    try { done(JSON.parse(body) || {}); } catch (e) { done({}); }
  });
}

const text = (value, max) => String(value || '').trim().slice(0, max);

http.createServer((req, res) => {
  if (req.method === 'OPTIONS') return send(res, 200, {});

  if (req.method === 'GET' && req.url === '/') return send(res, 200, { message: 'FindIt Campus API is running' });

  if (req.method === 'GET' && req.url === '/api/items') return send(res, 200, { items, claimCount: claims.length });

  if (req.method === 'POST' && req.url === '/api/items') {
    return readBody(req, b => {
      const item = {
        id: Date.now(),
        type: b.type === 'Found' ? 'Found' : 'Lost',
        name: text(b.name, 60),
        cat: text(b.cat, 20),
        place: text(b.place, 60),
        date: text(b.date, 10),
        desc: text(b.desc, 300)
      };
      if (!item.name || !item.place || !/^\d{4}-\d{2}-\d{2}$/.test(item.date)) {
        return send(res, 400, { error: 'Name, place and date are required' });
      }
      items.unshift(item);
      if (items.length > 100) items.pop();
      send(res, 201, item);
    });
  }

  if (req.method === 'POST' && req.url === '/api/claims') {
    return readBody(req, b => {
      const claim = { itemId: Number(b.itemId), message: text(b.message, 300), email: text(b.email, 100) };
      if (!items.some(i => i.id === claim.itemId) || !claim.message || !claim.email.includes('@')) {
        return send(res, 400, { error: 'Item, message and email are required' });
      }
      claims.push(claim);
      send(res, 201, { ok: true });
    });
  }

  send(res, 404, { error: 'Not found' });
}).listen(PORT, () => console.log('Server running on port ' + PORT));
