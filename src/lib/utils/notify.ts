export async function requestNotificationPermission(): Promise<boolean> {
	if (typeof window === 'undefined' || !('Notification' in window)) return false;
	if (Notification.permission === 'granted') return true;
	if (Notification.permission === 'denied') return false;
	const result = await Notification.requestPermission();
	return result === 'granted';
}

export async function sendDeviceNotification(title: string, body: string): Promise<void> {
	if (typeof window === 'undefined' || !('Notification' in window)) return;
	if (Notification.permission !== 'granted') return;

	if ('vibrate' in navigator) {
		navigator.vibrate([150, 80, 150]);
	}

	try {
		if ('serviceWorker' in navigator) {
			const reg = await navigator.serviceWorker.getRegistration();
			if (reg) {
				await reg.showNotification(title, {
					body,
					icon: '/onetech-192.png',
					badge: '/onetech-192.png'
				});
				return;
			}
		}
	} catch {
		// Fall through to standard Notification API
	}

	new Notification(title, { body, icon: '/onetech-192.png' });
}
