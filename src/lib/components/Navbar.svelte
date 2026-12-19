<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import type { User } from '#lib/supabase';
	import { requestNotificationPermission } from '#lib/utils/notify';

	let { user, onLogout }: { user: User; onLogout: () => void } = $props();

	let notifyEnabled = $state(false);
	let canNotify = $state(false);

	onMount(() => {
		if ('Notification' in window) {
			canNotify = true;
			notifyEnabled = Notification.permission === 'granted';
		}
	});

		async function enableAlerts() {
		notifyEnabled = await requestNotificationPermission();
		if (notifyEnabled) {
			sendDeviceNotification('Onetech Alerts Enabled', 'You will now receive live task updates.');
		}
	}

	const badge = (r: string) =>
		r === 'admin'
			? 'bg-purple-100 text-purple-700'
			: r === 'manager'
				? 'bg-amber-100 text-amber-800'
				: 'bg-sky-100 text-sky-700';

	const isActive = (path: '/' | '/sales' | '/accounts') => page.url.pathname === resolve(path);
</script>

<header class="sticky top-0 z-10 bg-white border-b border-slate-200">
	<div class="max-w-3xl mx-auto px-4 pt-3 pb-2 flex flex-col gap-2.5">
		<div class="flex justify-between items-center gap-2">
			<a href={resolve('/')} class="flex items-center gap-2 font-bold text-slate-900">
				<img src={resolve('/logo.webp')} alt="Onetech" class="w-7 h-7 rounded-md object-contain" />
				<span>Onetech <span class="font-normal text-slate-500">Workspace</span></span>
			</a>

			<div class="flex items-center gap-1.5 text-sm">
				{#if canNotify && !notifyEnabled}
					<button
						type="button"
						onclick={enableAlerts}
						class="min-h-8 px-2.5 text-xs font-semibold text-blue-600 bg-blue-50 border border-blue-200 rounded-lg cursor-pointer"
					>
						Enable Alerts
					</button>
				{/if}
				<span class="hidden sm:inline text-slate-600">{user.email}</span>
				<span class="uppercase text-[11px] font-bold px-2.5 py-0.5 rounded-full {badge(user.role)}">
					{user.role}
				</span>
				<button
					type="button"
					onclick={onLogout}
					class="min-h-8 px-2.5 text-xs font-medium text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
				>
					Log out
				</button>
			</div>
		</div>

		{#if user.role === 'admin'}
			<nav class="grid grid-cols-3 bg-slate-100 p-1 rounded-xl gap-1">
				<a
					href={resolve('/')}
					class="min-h-9 flex items-center justify-center rounded-lg text-xs sm:text-sm font-bold transition {isActive('/') ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'}"
				>
					Tasks
				</a>
				<a
					href={resolve('/sales')}
					class="min-h-9 flex items-center justify-center rounded-lg text-xs sm:text-sm font-bold transition {isActive('/sales') ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'}"
				>
					Sales & Invoices
				</a>
				<a
					href={resolve('/accounts')}
					class="min-h-9 flex items-center justify-center rounded-lg text-xs sm:text-sm font-bold transition {isActive('/accounts') ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'}"
				>
					Accounts
				</a>
			</nav>
		{/if}
	</div>
</header>
