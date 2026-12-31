export class ConcurrencyLimiter {
	#activeCount = 0;
	#limit: number;
	#waiters: Array<() => void> = [];

	constructor(limit: number) {
		this.#limit = Number.isFinite(limit) ? Math.max(1, Math.floor(limit)) : 1;
	}

	async run<Result>(task: () => Promise<Result>): Promise<Result> {
		if (this.#activeCount >= this.#limit) {
			await new Promise<void>((resolve) => this.#waiters.push(resolve));
		} else {
			this.#activeCount += 1;
		}

		try {
			return await task();
		} finally {
			const nextWaiter = this.#waiters.shift();
			if (nextWaiter) nextWaiter();
			else this.#activeCount -= 1;
		}
	}
}

export default async function mapWithConcurrency<Item, Result>(
	items: readonly Item[],
	concurrency: number,
	mapper: (item: Item, index: number) => Promise<Result>
): Promise<Result[]> {
	const results = new Array<Result>(items.length);
	const limit = Number.isFinite(concurrency) ? Math.max(1, Math.floor(concurrency)) : 1;
	let nextIndex = 0;
	const workerCount = Math.min(items.length, limit);
	const workers = Array.from({ length: workerCount }, async () => {
		while (nextIndex < items.length) {
			const itemIndex = nextIndex;
			nextIndex += 1;
			results[itemIndex] = await mapper(items[itemIndex], itemIndex);
		}
	});

	await Promise.all(workers);
	return results;
}
