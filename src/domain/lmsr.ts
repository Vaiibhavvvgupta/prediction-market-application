
export class LMSR {
  constructor(private readonly b: number) { if (!(b > 0)) throw new Error("b must be > 0"); }

   cost(q: number[]): number {
    const max = Math.max(...q.map(x => x / this.b));
    const sumExp = q.reduce((acc, qi) => acc + Math.exp(qi / this.b - max), 0);
    return this.b * (Math.log(sumExp) + max);
  }

  prices(q: number[]): number[] {
    const max = Math.max(...q.map(x => x / this.b));
    const exps = q.map(qi => Math.exp(qi / this.b - max));
    const denom = exps.reduce((a,b)=>a+b,0);
    return exps.map(e => e / denom);
  }

  buyCost(q: number[], k: number, s: number): number {
    if (s <= 0) throw new Error("shares must be > 0");
    const q2 = q.slice(); q2[k] += s; return this.cost(q2) - this.cost(q);
  }
  sellProceeds(q: number[], k: number, s: number): number {
    if (s <= 0) throw new Error("shares must be > 0");
    if (s > q[k]) throw new Error("cannot sell more than pool quantity");
    const q2 = q.slice(); q2[k] -= s; return this.cost(q) - this.cost(q2);
  }

  buySharesForBudget(q: number[], k: number, budget: number, eps=1e-9): number {
    if (budget <= 0) return 0;
    let lo = 0, hi = 1;
    while (this.buyCost(q, k, hi) < budget) { hi *= 2; if (hi > 1e9) break; }
    for (let i=0;i<80;i++){ const mid=(lo+hi)/2; const c=this.buyCost(q,k,mid); if (c>budget) hi=mid; else lo=mid; if (hi-lo<eps) break; }
    return lo;
  }
  /** Inverse: max shares sellable to get target proceeds P (<= current shares) */
  sellSharesForProceeds(q: number[], k: number, target: number, maxShares: number, eps=1e-9): number {
    if (target <= 0) return 0;
    let lo=0, hi=Math.max(0, maxShares);
    if (hi===0) return 0;
    while (this.sellProceeds(q,k,hi) < target && hi < maxShares) hi = Math.min(maxShares, hi*2);
    for (let i=0;i<80;i++){ const mid=(lo+hi)/2; const p=this.sellProceeds(q,k,mid); if (p>target) hi=mid; else lo=mid; if (hi-lo<eps) break; }
    return lo;
  }
}
