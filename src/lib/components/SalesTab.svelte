<script lang="ts">
	import { onMount } from 'svelte';
	import type { LineItem, SalesDoc, User } from '#lib/supabase';
	import { fetchDocs, createDoc, convertToInvoice, markDocPaid, deleteDoc } from '#lib/api/sales';

	let { currentUser }: { currentUser: User } = $props();

	let docs = $state<SalesDoc[]>([]);
	let viewFilter = $state<'all' | 'quotation' | 'invoice'>('all');

	let docType = $state<'quotation' | 'invoice'>('quotation');
	let clientName = $state('');
	let clientPhone = $state('');
	let vatRate = $state(5);
	let items = $state<LineItem[]>([{ name: '', qty: 1, price: 0 }]);

	let subtotal = $derived(items.reduce((sum, i) => sum + (Number(i.qty) || 0) * (Number(i.price) || 0), 0));
	let vatAmount = $derived(subtotal * (Number(vatRate) / 100));
	let grandTotal = $derived(subtotal + vatAmount);

	let totalSales = $derived(
		docs.filter((d) => d.type === 'invoice' && d.status === 'paid').reduce((s, d) => s + Number(d.total), 0)
	);
	let unpaidTotal = $derived(
		docs.filter((d) => d.type === 'invoice' && d.status !== 'paid').reduce((s, d) => s + Number(d.total), 0)
	);
	let filteredDocs = $derived(viewFilter === 'all' ? docs : docs.filter((d) => d.type === viewFilter));

	onMount(refresh);

	async function refresh() {
		docs = await fetchDocs();
	}

	function addItem() {
		items = [...items, { name: '', qty: 1, price: 0 }];
	}

	function removeItem(idx: number) {
		if (items.length > 1) items = items.filter((_, i) => i !== idx);
	}

	async function handleCreate(e: SubmitEvent) {
		e.preventDefault();
		const validItems = items.filter((i) => i.name.trim());
		if (!clientName.trim() || validItems.length === 0) return;

		await createDoc({
			type: docType,
			client_name: clientName.trim(),
			client_phone: clientPhone.trim(),
			items: validItems,
			vat_rate: Number(vatRate) || 0,
			total: Number(grandTotal.toFixed(2)),
			created_by: currentUser.id
		});

		clientName = '';
		clientPhone = '';
		items = [{ name: '', qty: 1, price: 0 }];
		await refresh();
	}

	async function run(action: () => Promise<void>) {
		await action();
		await refresh();
	}

	function shareWhatsApp(doc: SalesDoc) {
		const lines = doc.items.map((i) => `• ${i.name} (${i.qty} x ${i.price} AED)`).join('\n');
		const text = `*OneTech ${doc.type.toUpperCase()} (${doc.doc_number})*\nClient: ${doc.client_name}\n\n${lines}\n\n*Total (incl. ${doc.vat_rate}% VAT): AED ${Number(doc.total).toFixed(2)}*`;
		const phone = doc.client_phone?.replace(/[^0-9]/g, '') || '';
		window.open(`https://wa.me{phone}?text=${encodeURIComponent(text)}`, '_blank');
	}
</script>

<div class="flex flex-col gap-5">
	<div class="grid grid-cols-2 gap-3">
		<div class="bg-white border border-slate-200 rounded-xl p-4">
			<p class="text-xs font-semibold uppercase text-slate-500">Paid Sales</p>
			<p class="text-xl font-bold text-emerald-700 mt-1">AED {totalSales.toFixed(2)}</p>
		</div>
		<div class="bg-white border border-slate-200 rounded-xl p-4">
			<p class="text-xs font-semibold uppercase text-slate-500">Pending Invoices</p>
			<p class="text-xl font-bold text-amber-700 mt-1">AED {unpaidTotal.toFixed(2)}</p>
		</div>
	</div>

	<section class="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
		<div class="flex justify-between items-center mb-3">
			<h2 class="font-semibold text-base text-slate-900">New {docType === 'quotation' ? 'Quotation' : 'Invoice'}</h2>
			<div class="grid grid-cols-2 bg-slate-200 p-0.5 rounded-lg text-xs font-bold">
				<button type="button" onclick={() => (docType = 'quotation')} class="px-3 py-1.5 rounded-md cursor-pointer {docType === 'quotation' ? 'bg-white text-blue-600' : 'text-slate-600'}">
					Quotation
				</button>
				<button type="button" onclick={() => (docType = 'invoice')} class="px-3 py-1.5 rounded-md cursor-pointer {docType === 'invoice' ? 'bg-white text-blue-600' : 'text-slate-600'}">
					Invoice
				</button>
			</div>
		</div>

		<form onsubmit={handleCreate} class="flex flex-col gap-3">
			<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
				<input bind:value={clientName} placeholder="Client / Company name" required class="w-full min-h-11 px-3 text-base border border-slate-300 rounded-lg" />
				<input bind:value={clientPhone} type="tel" placeholder="Client WhatsApp (e.g. 97150...)" class="w-full min-h-11 px-3 text-base border border-slate-300 rounded-lg" />
			</div>

			<div class="flex flex-col gap-2">
				<span class="text-xs font-semibold text-slate-600">Line Items</span>
				{#each items as item, idx}
					<div class="grid grid-cols-12 gap-1.5 items-center">
						<input bind:value={item.name} placeholder="Service or item" required class="col-span-6 min-h-10 px-2.5 text-sm border border-slate-300 rounded-lg" />
						<input type="number" min="1" bind:value={item.qty} placeholder="Qty" class="col-span-2 min-h-10 px-2 text-sm border border-slate-300 rounded-lg" />
						<input type="number" min="0" step="0.01" bind:value={item.price} placeholder="AED" class="col-span-3 min-h-10 px-2 text-sm border border-slate-300 rounded-lg" />
						<button type="button" onclick={() => removeItem(idx)} class="col-span-1 min-h-10 text-red-500 font-bold cursor-pointer">×</button>
					</div>
				{/each}
				<button type="button" onclick={addItem} class="self-start text-xs font-semibold text-blue-600 hover:underline cursor-pointer">
					+ Add another item
				</button>
			</div>

			<div class="flex justify-between items-center pt-2 border-t border-slate-100 text-sm">
				<label class="flex items-center gap-1.5 text-slate-600">
					<span>VAT %</span>
					<input type="number" min="0" max="100" bind:value={vatRate} class="w-16 min-h-9 px-2 text-sm border border-slate-300 rounded-lg" />
				</label>
				<div class="text-right">
					<p class="text-xs text-slate-500">Subtotal: AED {subtotal.toFixed(2)} | VAT: AED {vatAmount.toFixed(2)}</p>
					<p class="font-bold text-base text-slate-900">Total: AED {grandTotal.toFixed(2)}</p>
				</div>
			</div>

			<button type="submit" class="w-full min-h-11 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg cursor-pointer">
				Save {docType === 'quotation' ? 'Quotation' : 'Invoice'}
			</button>
		</form>
	</section>

	<section>
		<div class="flex flex-col gap-3 mb-3">
			<h2 class="font-bold text-lg text-slate-900">Quotations & Invoices</h2>
			<div class="grid grid-cols-3 bg-slate-200 p-1 rounded-xl gap-1">
				<button type="button" onclick={() => (viewFilter = 'all')} class="min-h-9 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer {viewFilter === 'all' ? 'bg-white text-slate-900' : 'text-slate-600'}">
					All ({docs.length})
				</button>
				<button type="button" onclick={() => (viewFilter = 'quotation')} class="min-h-9 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer {viewFilter === 'quotation' ? 'bg-white text-slate-900' : 'text-slate-600'}">
					Quotations
				</button>
				<button type="button" onclick={() => (viewFilter = 'invoice')} class="min-h-9 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer {viewFilter === 'invoice' ? 'bg-white text-slate-900' : 'text-slate-600'}">
					Invoices
				</button>
			</div>
		</div>

		{#if filteredDocs.length === 0}
			<div class="text-center py-10 bg-white border border-dashed border-slate-300 rounded-xl text-slate-500 text-sm">
				No quotations or invoices yet.
			</div>
		{:else}
			<div class="flex flex-col gap-3">
				{#each filteredDocs as doc (doc.id)}
					<div class="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-3">
						<div class="flex justify-between items-start gap-2">
							<div>
								<div class="flex items-center gap-2">
									<span class="font-bold text-sm text-slate-900">{doc.doc_number}</span>
									<span class="uppercase text-[10px] font-bold px-2 py-0.5 rounded-full {doc.type === 'invoice' ? 'bg-indigo-100 text-indigo-700' : 'bg-cyan-100 text-cyan-800'}">
										{doc.type}
									</span>
									<span class="uppercase text-[10px] font-bold px-2 py-0.5 rounded-full {doc.status === 'paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}">
										{doc.status}
									</span>
								</div>
								<p class="font-semibold text-base text-slate-800 mt-1">{doc.client_name}</p>
							</div>
							<p class="font-bold text-base text-slate-900 shrink-0">AED {Number(doc.total).toFixed(2)}</p>
						</div>

						<ul class="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg flex flex-col gap-1">
							{#each doc.items as item}
								<li class="flex justify-between">
									<span>{item.name} × {item.qty}</span>
									<span>AED {(item.qty * item.price).toFixed(2)}</span>
								</li>
							{/each}
						</ul>

						<div class="flex flex-wrap gap-2">
							<button type="button" onclick={() => shareWhatsApp(doc)} class="flex-1 min-h-9 px-3 text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg cursor-pointer">
								Send WhatsApp
							</button>
							{#if doc.type === 'quotation'}
								<button type="button" onclick={() => run(() => convertToInvoice(doc.id))} class="flex-1 min-h-9 px-3 text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 rounded-lg cursor-pointer">
									Convert to Invoice
								</button>
							{/if}
							{#if doc.type === 'invoice' && doc.status !== 'paid'}
								<button type="button" onclick={() => run(() => markDocPaid(doc.id))} class="flex-1 min-h-9 px-3 text-xs font-semibold bg-white text-emerald-700 border border-emerald-300 rounded-lg cursor-pointer">
									Mark Paid
								</button>
							{/if}
							{#if currentUser.role === 'admin'}
								<button type="button" onclick={() => run(() => deleteDoc(doc.id))} class="min-h-9 px-3 text-xs font-semibold bg-white text-red-600 border border-red-200 rounded-lg cursor-pointer">
									Delete
								</button>
							{/if}
						</div>
					</div>
				{/each}
			</div>
            {/if}
	</section>
</div>
