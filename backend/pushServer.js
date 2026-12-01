/**
 * ============================================================================
 * [WEEK 11: BACKEND PUSH NOTIFICATION SERVER - TASK 01 & TASK 02]
 * Endpoint Server Sederhana (Zero Dependencies) untuk:
 * 1. POST /api/notifications/register -> Menyimpan Push Token perangkat
 * 2. GET  /api/notifications/devices  -> Melihat daftar token terdaftar
 * 3. POST /api/notifications/send     -> Mengirim notifikasi ke Expo Push API
 *
 * Cara Menjalankan:
 *   node backend/pushServer.js
 * ============================================================================
 */
const http = require('http');

const PORT = process.env.PORT || 4000;
const EXPO_PUSH_ENDPOINT = 'https://exp.host/--/api/v2/push/send';

// Penyimpanan sementara daftar perangkat terdaftar (in-memory)
const registeredDevices = new Map();

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Traverse-Client',
  });
  res.end(JSON.stringify(payload, null, 2));
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (err) {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 204, {});
  }

  // Health Check
  if (req.method === 'GET' && req.url === '/') {
    return sendJson(res, 200, {
      service: 'Traverse Push Notification Backend Server',
      status: 'running',
      endpoints: [
        'POST /api/notifications/register',
        'GET  /api/notifications/devices',
        'POST /api/notifications/send',
      ],
    });
  }

  // TASK 01: Register Device Push Token
  if (req.method === 'POST' && req.url === '/api/notifications/register') {
    try {
      const { userId, username, pushToken, platform, deviceName } = await readRequestBody(req);

      if (!pushToken) {
        return sendJson(res, 400, {
          success: false,
          message: 'Field pushToken wajib dikirim.',
        });
      }

      const record = {
        userId: userId || 'user-001',
        username: username || 'TraverseUser',
        pushToken,
        platform: platform || 'unknown',
        deviceName: deviceName || 'Mobile Device',
        registeredAt: new Date().toISOString(),
      };

      registeredDevices.set(pushToken, record);
      console.log('[REGISTER] Device registered:', record);

      return sendJson(res, 200, {
        success: true,
        message: 'Perangkat berhasil didaftarkan di server.',
        device: record,
      });
    } catch (error) {
      return sendJson(res, 400, { success: false, message: error.message });
    }
  }

  // List Registered Devices
  if (req.method === 'GET' && req.url === '/api/notifications/devices') {
    return sendJson(res, 200, {
      success: true,
      count: registeredDevices.size,
      devices: Array.from(registeredDevices.values()),
    });
  }

  // TASK 02: Send Push Notification to Expo Push Provider
  if (req.method === 'POST' && req.url === '/api/notifications/send') {
    try {
      const { to, title, body, data } = await readRequestBody(req);
      const targetToken = to || Array.from(registeredDevices.keys())[0];

      if (!targetToken || !title || !body) {
        return sendJson(res, 400, {
          success: false,
          message: 'Field to (push token), title, dan body wajib diisi.',
        });
      }

      const messagePayload = {
        to: targetToken,
        sound: 'default',
        title,
        body,
        data: data || { screen: 'NotificationDetail', category: 'Pengumuman' },
      };

      // Jika token merupakan token lokal pengembangan, kembalikan respon sukses
      if (
        String(targetToken).includes('TraverseLocal') ||
        String(targetToken).includes('TraverseWeb') ||
        String(targetToken).includes('Demo')
      ) {
        console.log('[SEND LOCAL]', messagePayload);
        return sendJson(res, 200, {
          success: true,
          mode: 'local',
          message: 'Notifikasi diproses oleh server Traverse.',
          payload: messagePayload,
        });
      }

      // Kirim ke Expo Push Provider (FCM / APNs)
      const expoRes = await fetch(EXPO_PUSH_ENDPOINT, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Accept-encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(messagePayload),
      });

      const expoJson = await expoRes.json();
      console.log('[SEND EXPO]', expoJson);

      return sendJson(res, expoRes.ok ? 200 : 502, {
        success: expoRes.ok,
        provider: 'Expo Push Provider',
        data: expoJson.data || expoJson,
      });
    } catch (error) {
      return sendJson(res, 500, { success: false, message: error.message });
    }
  }

  return sendJson(res, 404, { success: false, message: 'Endpoint tidak ditemukan.' });
});

server.listen(PORT, () => {
  console.log(`Traverse Push Server berjalan di http://localhost:${PORT}`);
});
