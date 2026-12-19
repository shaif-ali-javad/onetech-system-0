<script lang="ts">
	import { onMount } from 'svelte';
	import type { User } from '#lib/supabase';
	import { restoreSession, logoutUser } from '#lib/api/auth';
	import Login from '#lib/Login.svelte';
	import Dashboard from '#lib/Dashboard.svelte';

	let user = $state<User | null>(null);
	let loading = $state(true);

	onMount(async () => {
		user = await restoreSession();
		loading = false;
	});

	function handleLogout() {
		logoutUser();
		user = null;
	}
</script>

{#if loading}
	<div class="loader">Loading OneTech...</div>
{:else if !user}
	<Login onLogin={(u) => (user = u)} />
{:else}
	<Dashboard {user} onLogout={handleLogout} />
{/if}

<style>
	:global(*) { box-sizing: border-box; }
	:global(body) { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #f4f6f8; color: #1e293b; -webkit-tap-highlight-color: transparent; }
	.loader { min-height: 100dvh; display: flex; align-items: center; justify-content: center; color: #64748b; }
</style>
