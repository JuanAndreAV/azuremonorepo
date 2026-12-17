import http from 'k6/http';
import { check, sleep } from 'k6';

const API = 'https://ca-api-pruebas.livelyfield-5c962358.centralus.azurecontainerapps.io';

export const options = {
  stages: [
    { duration: '30s', target: 20 },  // sube a 20 usuarios
    { duration: '1m',  target: 20 },  // se mantiene
    { duration: '20s', target: 0 },   // baja
  ],
  thresholds: {
    http_req_duration: ['p(95)<1000'], // el 95 % responde en menos de 1 s
    http_req_failed: ['rate<0.01'],    // menos del 1 % de errores
  },
};

export default function () {
  const res = http.get(`${API}/api/tareas`);
  check(res, { 'respondió 200': (r) => r.status === 200 });
  sleep(1);
}