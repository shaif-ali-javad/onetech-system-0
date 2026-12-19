<script lang="ts">
	import { onMount } from 'svelte';
	import type { Sale } from '#lib/supabase';
	import { fetchSales, createSale, completeSale, deleteSale } from '#lib/api/sales';

	let sales = $state<Sale[]>([]);
	let filter = $state<'all' | 'pending' | 'done'>('all');

	let title = $state('');
	let clientName = $state('');
	let clientPhone = $state('');
	let amount = $state<number | string>('');
	let notes = $state('');

	let filteredSales = $derived(filter === 'all' ? sales : sales.filter((s) => s.status === filter));
	let pendingCount = $derived(sales.filter((s) => s.status === 'pending').length);
	let doneCount = $derived(sales.filter((s) => s.status === 'done').length);

	let completedTotal = $derived(
		sales.filter((s) => s.status === 'done').reduce((sum, s) => sum + Number(s.amount || 0), 0)
	);
	let pendingTotal = $derived(
		sales.filter((s) => s.status === 'pending').reduce((sum, s) => sum + Number(s.amount || 0), 0)
	);

	onMount(refresh);

	async function refresh() {
		sales = await fetchSales();
	}

	async function handleCreate(e: SubmitEvent) {
		e.preventDefault();
		if (!title.trim() && !clientName.trim() && !notes.trim() && !amount) return;

		await createSale({
			title,
			client_name: clientName,
			client_phone: clientPhone,
			amount: Number(amount) || 0,
			notes
		});

		title = '';
		clientName = '';
		clientPhone = '';
		amount = '';
		notes = '';
		await refresh();
	}

	async function run(action: () => Promise<void>) {
		await action();
		await refresh();
	}

	function sendWhatsApp(sale: Sale) {
		const lines = [
			'*OneTech Sale*',
			sale.title ? `Item: ${sale.title}` : '',
			sale.client_name ? `Client: ${sale.client_name}` : '',
			Number(sale.amount) > 0 ? `Amount: AED ${Number(sale.amount).toFixed(2)}` : '',
			sale.notes ? `Notes: ${sale.notes}` : '',
			`Status: ${sale.status === 'done' ? 'Completed' : 'Pending'}`
		].filter(Boolean);

		const phone = sale.client_phone?.replace(/[^0-9]/g, '') || '';
		window.open(`https://wa.me{phone}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank');
	}
</script>

<div class="flex flex-col gap-5">
	<div class="grid grid-cols-2 gap-3">
		<div class="bg-white border border-slate-200 rounded-xl p-4">
			<p class="text-xs font-semibold uppercase text-slate-500">Completed Sales</p>
			<p class="text-xl font-bold text-emerald-700 mt-1">AED {completedTotal.toFixed(2)}</p>
		</div>
		<div class="bg-white border border-slate-200 rounded-xl p-4">
			<p class="text-xs font-semibold uppercase text-slate-500">Pending Sales</p>
			<p class="text-xl font-bold text-amber-700 mt-1">AED {pendingTotal.toFixed(2)}</p>
		</div>
	</div>

	<section class="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
		<h2 class="font-semibold text-base text-slate-900 mb-3">Add New Sale <span class="text-xs font-normal text-slate-400">(All fields optional)</span></h2>
		<form onsubmit={handleCreate} class="flex flex-col gap-3">
			<input bind:value={title} placeholder="Sale / Service title (optional)" class="w-full min-h-11 px-3 text-base border border-slate-300 rounded-lg" />
			<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
				<input bind:value={clientName} placeholder="Client name (optional)" class="w-full min-h-11 px-3 text-base border border-slate-300 rounded-lg" />
				<input bind:value={clientPhone} type="tel" placeholder="Client phone (optional)" class="w-full min-h-11 px-3 text-base border border-slate-300 rounded-lg" />
			</div>
			<input type="number" min="0" step="0.01" bind:value={amount} placeholder="Amount in AED (optional)" class="w-full min-h-11 px-3 text-base border border-slate-300 rounded-lg" />
			<textarea bind:value={notes} rows="2" placeholder="Details / notes (optional)" class="w-full p-3 text-base border border-slate-300 rounded-lg"></textarea>
			<button type="submit" class="w-full min-h-11 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg cursor-pointer">
				Create Sale
			</button>
		</form>
	</section>

	<section>
		<div class="flex flex-col gap-3 mb-4">
			<h2 class="font-bold text-lg text-slate-900">All Sales</h2>
			<div class="grid grid-cols-3 bg-slate-200 p-1 rounded-xl gap-1">
				<button type="button" onclick={() => (filter = 'all')} class="min-h-9 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer {filter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}">
					All ({sales.length})
				</button>
				<button type="button" onclick={() => (filter = 'pending')} class="min-h-9 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer {filter === 'pending' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}">
					Pending ({pendingCount})
				</button>
				<button type="button" onclick={() => (filter = 'done')} class="min-h-9 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer {filter === 'done' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}">
					Completed ({doneCount})
				</button>
			</div>
		</div>

		{#if filteredSales.length === 0}
			<div class="text-center py-10 px-4 bg-white border border-dashed border-slate-300 rounded-xl text-slate-500 text-sm">
				No sales in this view.
			</div>
		{:else}
			<div class="flex flex-col gap-3">
				{#each filteredSales as sale (sale.id)}
					<div class="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row justify-between items-stretch md:items-start gap-3 {sale.status === 'done' ? 'opacity-75 bg-slate-50' : ''}">
						<div class="flex-1 min-w-0">
							<div class="flex justify-between items-start gap-2">
								<p class="font-semibold text-base {sale.status === 'done' ? 'line-through text-slate-500' : 'text-slate-900'}">
									{sale.title || 'Untitled Sale'}
								</p>
								{#if Number(sale.amount) > 0}
									<span class="font-bold text-base text-slate-900 shrink-0">AED {Number(sale.amount).toFixed(2)}</span>
								{/if}
							</div>
							{#if sale.notes}
								<p class="text-sm text-slate-600 mt-1 whitespace-pre-line">{sale.notes}</p>
							{/if}

							<div class="flex flex-wrap items-center gap-1.5 mt-2.5 text-xs">
								<span class="font-semibold px-2 py-0.5 rounded-md {sale.status === 'done' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}">
									{sale.status === 'done' ? 'Completed' : 'Pending'}
								</span>
								{#if sale.client_name}
									<span class="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700">
										Client: <strong>{sale.client_name}</strong>
									</span>
								{/if}
							</div>
						</div>

						<div class="flex flex-wrap gap-2 shrink-0">
							{#if sale.client_phone}
								<button type="button" onclick={() => sendWhatsApp(sale)} class="flex-1 md:flex-none min-h-10 px-3 text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg cursor-pointer">
									WhatsApp
								</button>
							{/if}
							{#if sale.status !== 'done'}
								<button type="button" onclick={() => run(() => completeSale(sale.id))} class="flex-1 md:flex-none min-h-10 px-3.5 text-sm font-semibold bg-white text-emerald-700 border border-emerald-300 rounded-lg cursor-pointer">
									Mark Done
								</button>
							{/if}
							<button type="button" onclick={() => run(() => deleteSale(sale.id))} class="flex-1 md:flex-none min-h-10 px-3 text-sm font-semibold bg-white text-red-600 border border-red-200 rounded-lg cursor-pointer">
								Delete
							</button>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</section>
</div>
