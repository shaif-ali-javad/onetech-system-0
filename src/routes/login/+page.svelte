<script lang="ts">
	import { enhance } from '$app/forms';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();
</script>

<div class="auth-wrapper">
	<div class="auth-card">
		<div class="brand">
			<h1>OneTech</h1>
			<p>Work Management System</p>
		</div>

		{#if form?.incorrect}
			<div class="alert error">Invalid email or password.</div>
		{/if}
		{#if form?.missing}
			<div class="alert error">Please enter both email and password.</div>
		{/if}

		<form method="POST" use:enhance>
			<label>
				<span>Email</span>
				<input
					name="email"
					type="email"
					value={form?.email ?? ''}
					placeholder="admin@local.test"
					required
				/>
			</label>

			<label>
				<span>Password</span>
				<input name="password" type="password" placeholder="••••••••" required />
			</label>

			<button type="submit" class="btn-primary">Log in</button>
		</form>
	</div>
</div>

<style>
	:global(body) {
		margin: 0;
		font-family: system-ui, -apple-system, sans-serif;
		background: #f4f6f8;
		color: #1e293b;
	}

	.auth-wrapper {
		min-height: 100vh;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 1rem;
	}

	.auth-card {
		background: #ffffff;
		width: 100%;
		max-width: 380px;
		padding: 2rem;
		border-radius: 12px;
		box-shadow: 0 4px 20px rgba(0, 0, 0, 0.06);
		border: 1px solid #e2e8f0;
	}

	.brand {
		text-align: center;
		margin-bottom: 1.5rem;
	}

	.brand h1 {
		margin: 0;
		font-size: 1.5rem;
		color: #0f172a;
	}

	.brand p {
		margin: 0.25rem 0 0;
		font-size: 0.875rem;
		color: #64748b;
	}

	.alert.error {
		background: #fef2f2;
		color: #b91c1c;
		border: 1px solid #fecaca;
		padding: 0.75rem;
		border-radius: 8px;
		font-size: 0.875rem;
		margin-bottom: 1rem;
	}

	form {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	label {
		display: flex;
		flex-direction: column;
		gap: 0.375rem;
		font-size: 0.875rem;
		font-weight: 500;
		color: #334155;
	}

	input {
		padding: 0.625rem 0.75rem;
		border: 1px solid #cbd5e1;
		border-radius: 8px;
		font-size: 0.95rem;
		outline: none;
		transition: border-color 0.15s;
	}

	input:focus {
		border-color: #2563eb;
		box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
	}

	.btn-primary {
		margin-top: 0.5rem;
		padding: 0.75rem;
		background: #2563eb;
		color: #ffffff;
		border: none;
		border-radius: 8px;
		font-size: 0.95rem;
		font-weight: 600;
		cursor: pointer;
		transition: background 0.15s;
	}

	.btn-primary:hover {
		background: #1d4ed8;
	}
</style>
