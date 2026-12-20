// 탈판: 홈 화면에 앱으로 설치할 수 있게 해 주는 최소한의 서비스 워커.
// 화면을 따로 저장(캐시)하지 않아서, 사이트를 고치면 바로 반영돼요.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
