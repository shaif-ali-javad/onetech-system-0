/// <reference lib="webworker" />
self.addEventListener('install', () => (self as unknown as ServiceWorkerGlobalScope).skipWaiting());
self.addEventListener('activate', (e) =>
	e.waitUntil((self as unknown as ServiceWorkerGlobalScope).clients.claim())
);
self.addEventListener('fetch', () => {});
