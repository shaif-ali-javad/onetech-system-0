<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { User } from '#lib/supabase';
	import { restoreSession, logoutUser } from '#lib/api/auth';
	import { fetchUsers } from '#lib/api/users';
	import Navbar from '#lib/components/Navbar.svelte';
	import AccountsTab from '#lib/components/AccountsTab.svelte';

	let user = $state<User | null>(null);
	let users = $state<User[]>([]);
	let loading = $state(true);

	onMount(async () => {
		user = await restoreSession();
		if (!user || user.role !== 'admin') {
			goto(resolve('/'));
			return;
		}
		users = await fetchUsers();
		loading = false;
	});

	async function refreshUsers() {
		users = await fetchUsers();
	}

	function handleLogout() {
		logoutUser();
		goto(resolve('/'));
	}
</script>

{#if loading}
	<div class="min-h-dvh flex items-center justify-center bg-slate-100 text-slate-500">Loading...</div>
{:else if user}
	<div class="min-h-dvh bg-slate-100 text-slate-800 pb-12">
		<Navbar {user} onLogout={handleLogout} />
		<main class="max-w-3xl mx-auto px-4 mt-5">
			<AccountsTab currentUser={user} {users} onRefresh={refreshUsers} />
		</main>
	</div>
{/if}
