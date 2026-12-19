<script lang="ts">
	import { onMount } from 'svelte';
	import type { User } from '#lib/supabase';
	import { restoreSession, logoutUser } from '#lib/api/auth';
	import Login from '#lib/Login.svelte';
	import Dashboard from '#lib/Dashboard.svelte';

	let user = $state<User | null>(null);
	let loading = $state(true);

	onMount(async () => {
		try {
			if ('serviceWorker' in navigator) {
				navigator.serviceWorker.addEventListener('controllerchange', () => {
					window.location.reload();
				});
			}
			user = await restoreSession();
		} finally {
			loading = false;
		}
	});

	function handleLogout() {
		logoutUser();
		user = null;
	}
</script>

{#if loading}
	<div class="min-h-dvh flex items-center justify-center bg-slate-100 text-slate-500">
		Loading OneTech...
	</div>
{:else if !user}
	<Login onLogin={(u) => (user = u)} />
{:else}
	<Dashboard {user} onLogout={handleLogout} />
{/if}
