<script lang="ts">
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

<div class="auth-wrapper">
	<div class="auth-card">
		<div class="brand">
			<h1>OneTech</h1>
			<p>Work Management System</p>
		</div>

		{#if errorMsg}
			<div class="alert error">{errorMsg}</div>
		{/if}

		<form onsubmit={handleSubmit} class="stack">
			<label>
				<span>Email</span>
				<input
					type="email"
					bind:value={email}
					autocapitalize="none"
					style="text-transform: lowercase;"
					placeholder="admin@local.test"
					required
				/>
			</label>
			<label>
				<span>Password</span>
				<input type="password" bind:value={password} placeholder="••••••••" required />
			</label>
			<button type="submit" class="btn-primary" disabled={busy}>
				{busy ? 'Logging in...' : 'Log in'}
			</button>
		</form>
	</div>
</div>

<style>
	.auth-wrapper { min-height: 100dvh; display: flex; align-items: center; justify-content: center; padding: 1rem; }
	.auth-card { background: #fff; width: 100%; max-width: 400px; padding: 1.75rem; border-radius: 14px; border: 1px solid #e2e8f0; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.06); }
	.brand { text-align: center; margin-bottom: 1.5rem; }
	.brand h1 { margin: 0; font-size: 1.5rem; }
	.brand p { margin: 0.25rem 0 0; font-size: 0.875rem; color: #64748b; }
	.stack { display: flex; flex-direction: column; gap: 0.75rem; }
	label { display: flex; flex-direction: column; gap: 0.35rem; font-size: 0.875rem; font-weight: 500; }
	input { width: 100%; min-height: 44px; padding: 0.65rem 0.75rem; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 16px; }
	.btn-primary { width: 100%; min-height: 46px; margin-top: 0.25rem; background: #2563eb; color: #fff; border: none; border-radius: 8px; font-size: 1rem; font-weight: 600; cursor: pointer; }
	.btn-primary:disabled { opacity: 0.6; }
	.alert.error { padding: 0.7rem 0.85rem; border-radius: 8px; font-size: 0.875rem; margin-bottom: 0.75rem; background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; }
</style>
