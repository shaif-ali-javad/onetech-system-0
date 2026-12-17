import type { User } from '#lib/server/db';
// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		interface Locals {
			user: Omit<User, 'password'> | null;
		}
	}
}

export {};
