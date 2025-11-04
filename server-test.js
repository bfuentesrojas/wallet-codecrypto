// Servidor simple solo para servir test.html en puerto 3000
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const testHtmlPath = path.join(__dirname, 'test.html');

const server = http.createServer((req, res) => {
  // Solo servir test.html
  if (req.url === '/' || req.url === '/test.html') {
    fs.readFile(testHtmlPath, 'utf8', (err, data) => {
      if (err) {
        res.writeHead(500);
        res.end('Error reading test.html');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(data);
    });
  } else {
    res.writeHead(404);
    res.end('Not Found');
  }
});

server.listen(PORT, () => {
  console.log(`✅ Servidor de prueba corriendo en http://localhost:${PORT}/test.html`);
  console.log('📝 Solo sirve test.html para pruebas');
});

