const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const dataDir = path.join(root, 'data');
const invoicesFile = path.join(dataDir, 'issued-invoices.json');
const port = Number(process.env.PORT || 4173);

function json(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(value));
}

function readInvoices() {
  fs.mkdirSync(dataDir, { recursive: true });
  if (!fs.existsSync(invoicesFile)) fs.writeFileSync(invoicesFile, '[]', 'utf8');
  return JSON.parse(fs.readFileSync(invoicesFile, 'utf8'));
}

function body(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 20000) reject(new Error('Requête trop volumineuse'));
    });
    req.on('end', () => {
      try { resolve(JSON.parse(raw || '{}')); }
      catch { reject(new Error('JSON invalide')); }
    });
    req.on('error', reject);
  });
}

const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml' };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (url.pathname === '/api/invoices' || url.pathname.startsWith('/api/invoices/')) {
    if (req.method === 'GET') return json(res, 200, readInvoices());
    if (req.method === 'POST' && url.pathname === '/api/invoices') {
      if (!/^livreur[1-3]$/.test(req.headers['x-demo-role'] || '')) return json(res, 403, { error: 'Seul le livreur affecté peut émettre une facture à la livraison.' });
      try {
        const input = await body(req);
        const required = ['orderId', 'date', 'clientId', 'ht', 'vat', 'ttc', 'payment', 'paid', 'amountReceived'];
        if (required.some(k => input[k] === undefined) || !['Espèces', 'Chèque', 'Crédit'].includes(input.payment)) return json(res, 400, { error: 'Données de facture incomplètes.' });
        const ht = Number(input.ht), vat = Number(input.vat), ttc = Number(input.ttc), amountReceived = Number(input.amountReceived);
        if (![ht, vat, ttc, amountReceived].every(Number.isFinite) || ht < 0 || amountReceived < 0 || amountReceived > ttc || (input.paid && amountReceived + 0.01 < ttc) || Math.abs(vat - ht * 0.2) > 0.02 || Math.abs(ttc - ht - vat) > 0.02) return json(res, 400, { error: 'Invoice totals or amount received are invalid.' });
        const invoices = readInvoices();
        const existing = invoices.find(x => x.orderId === String(input.orderId));
        if (existing) return json(res, 200, existing);
        const invoice = Object.freeze({
          id: `FAC-${Date.now().toString().slice(-8)}`,
          orderId: String(input.orderId), date: String(input.date), clientId: Number(input.clientId),
          ht, vat, ttc, payment: input.payment, paid: Boolean(input.paid), amountReceived, locked: true,
          issuedAt: new Date().toISOString()
        });
        invoices.push(invoice);
        fs.writeFileSync(invoicesFile, JSON.stringify(invoices, null, 2), 'utf8');
        return json(res, 201, invoice);
      } catch (err) {
        return json(res, 400, { error: err.message || 'Impossible de créer la facture.' });
      }
    }
    if (['PUT', 'PATCH', 'DELETE'].includes(req.method)) return json(res, 405, { error: 'Une facture émise est immuable.' });
    return json(res, 405, { error: 'Méthode non autorisée.' });
  }

  if (url.pathname.startsWith('/data/')) return json(res, 404, { error: 'Fichier introuvable.' });
  if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: 'Méthode non autorisée.' });
  let requested = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
  let file = path.resolve(root, `.${requested}`);
  if (!file.startsWith(root + path.sep) && file !== path.join(root, 'index.html')) return json(res, 403, { error: 'Accès refusé.' });
  fs.readFile(file, (err, data) => {
    if (err) return json(res, 404, { error: 'Fichier introuvable.' });
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    if (req.method === 'HEAD') return res.end();
    res.end(data);
  });
});

server.listen(port, '127.0.0.1', () => console.log(`Al Baraka prêt sur http://127.0.0.1:${port}`));
