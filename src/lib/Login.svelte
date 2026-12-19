<script lang="ts">
	import { resolve } from '$app/paths';
	import type { User } from '#lib/supabase';
	import { loginUser } from '#lib/api/auth';

	let { onLogin }: { onLogin: (user: User) => void } = $props();

	let email = $state('');
	let password = $state('');
	let errorMsg = $state('');
	let busy = $state(false);

	async function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		errorMsg = '';
		busy = true;

		const loggedInUser = await loginUser(email, password);
		busy = false;

		if (!loggedInUser) {
			errorMsg = 'Invalid email or password.';
			return;
		}
		onLogin(loggedInUser);
	}
</script>

<div class="min-h-dvh flex items-center justify-center p-4 bg-slate-100 text-slate-800">
	<div class="w-full max-w-sm bg-white p-7 rounded-2xl border border-slate-200 shadow-sm">
		<div class="text-center mb-6">
			<img
				src={resolve('/logo.webp')}
				alt="Onetech Logo"
				class="w-16 h-16 mx-auto mb-3 rounded-xl object-contain"
			/>
			<h1 class="text-2xl font-bold text-slate-900">Onetech</h1>
			<p class="text-sm text-slate-500 mt-1">Work Management System</p>
		</div>

		{#if errorMsg}
			<div class="p-3 mb-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg">
				{errorMsg}
			</div>
		{/if}

		<form onsubmit={handleSubmit} class="flex flex-col gap-3.5">
			<label class="flex flex-col gap-1 text-sm font-medium text-slate-700">
				<span>Email</span>
				<input
					type="email"
					bind:value={email}
					autocapitalize="none"
					class="w-full min-h-11 px-3 py-2 text-base lowercase border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
					placeholder="admin@local.test"
					required
				/>
			</label>
			<label class="flex flex-col gap-1 text-sm font-medium text-slate-700">
				<span>Password</span>
				<input
					type="password"
					bind:value={password}
					class="w-full min-h-11 px-3 py-2 text-base border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
					placeholder="••••••••"
					required
				/>
			</label>
			<button
				type="submit"
				disabled={busy}
				class="w-full min-h-11 mt-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold rounded-lg cursor-pointer"
			>
				{busy ? 'Logging in...' : 'Log in'}
			</button>
		</form>
	</div>
</div>
