<script lang="ts">
	import type { User } from '#lib/supabase';
	import { createUser, deleteUser } from '#lib/api/users';

	let { currentUser, users, onRefresh }: { currentUser: User; users: User[]; onRefresh: () => Promise<void> } = $props();

	let email = $state('');
	let password = $state('');
	let role = $state<'employee' | 'manager' | 'admin'>('employee');
	let msg = $state<{ type: 'error' | 'success'; text: string } | null>(null);

	const badge = (r: string) =>
		r === 'admin' ? 'bg-purple-100 text-purple-700' : r === 'manager' ? 'bg-amber-100 text-amber-800' : 'bg-sky-100 text-sky-700';

	async function handleAdd(e: SubmitEvent) {
		e.preventDefault();
		msg = null;
		const res = await createUser(email, password, role);
		if (!res.ok) {
			msg = { type: 'error', text: res.error! };
			return;
		}
		email = '';
		password = '';
		msg = { type: 'success', text: 'Account created.' };
		await onRefresh();
	}

	async function handleRemove(id: string) {
		if (id === currentUser.id) return;
		await deleteUser(id);
		await onRefresh();
	}
</script>

<section class="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
	<h2 class="font-semibold text-base text-slate-900 mb-3">Add Team / Admin Account</h2>
	{#if msg}
		<div class="p-3 mb-3 text-sm rounded-lg border {msg.type === 'error' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}">
			{msg.text}
		</div>
	{/if}

	<form onsubmit={handleAdd} class="flex flex-col gap-3">
		<input type="email" bind:value={email} autocapitalize="none" placeholder="user@local.test" required class="w-full min-h-11 px-3 text-base lowercase border border-slate-300 rounded-lg" />
		<input type="password" bind:value={password} placeholder="Password" required class="w-full min-h-11 px-3 text-base border border-slate-300 rounded-lg" />
		<div class="grid grid-cols-3 gap-2">
			{#each ['employee', 'manager', 'admin'] as r}
				<label class="flex items-center gap-1.5 min-h-11 px-2.5 border border-slate-300 rounded-lg bg-slate-50 text-xs sm:text-sm font-medium capitalize cursor-pointer">
					<input type="radio" bind:group={role} value={r} />
					<span>{r}</span>
				</label>
			{/each}
		</div>
		<button type="submit" class="w-full min-h-11 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg cursor-pointer">
			Create Account
		</button>
	</form>

	<div class="mt-6 pt-4 border-t border-slate-100">
		<h3 class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Team Directory ({users.length})</h3>
		<ul class="flex flex-col gap-2">
			{#each users as u (u.id)}
				<li class="flex justify-between items-center gap-2 p-2.5 bg-slate-50 rounded-lg text-sm">
					<span class="truncate">
						{u.email}
						<strong class="ml-1 uppercase text-[10px] px-2 py-0.5 rounded-full {badge(u.role)}">{u.role}</strong>
					</span>
					{#if u.id !== currentUser.id}
						<button type="button" onclick={() => handleRemove(u.id)} class="min-h-8 px-2.5 text-xs text-red-600 border border-red-200 rounded-md hover:bg-red-50 cursor-pointer">
							Delete
						</button>
					{/if}
				</li>
			{/each}
		</ul>
	</div>
</section>
