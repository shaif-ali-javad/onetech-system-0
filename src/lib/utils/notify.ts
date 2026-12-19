export async function requestNotificationPermission(): Promise<boolean> {
	if (typeof window === 'undefined' || !('Notification' in window)) return false;
	if (Notification.permission === 'granted') return true;
	if (Notification.permission === 'denied') return false;
	const result = await Notification.requestPermission();
	return result === 'granted';
}

export function sendDeviceNotification(title: string, body: string): void {
	if (typeof window === 'undefined' || !('Notification' in window)) return;
	if (Notification.permission !== 'granted') return;

	if ('vibrate' in navigator) {
		navigator.vibrate([150, 80, 150]);
	}

	if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
		navigator.serviceWorker.ready.then((reg) => {
			reg.showNotification(title, {
				body,
				icon: './icon-192.png',
				badge: './icon-192.png'
			});
		});
	} else {
		new Notification(title, { body, icon: './icon-192.png' });
	}
}
