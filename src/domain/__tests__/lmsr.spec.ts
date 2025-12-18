import { LMSR } from "../lmsr";

const EPS = 1e-9;

function close(a: number, b: number, eps = EPS) {
  expect(Math.abs(a - b)).toBeLessThanOrEqual(eps);
}
function nonneg(x: number, eps = EPS) {
  expect(x + eps).toBeGreaterThanOrEqual(0);
}

describe("LMSR core invariants", () => {
  test("uniform start → uniform prices (N=2,3)", () => {
    const b = 100;

    let lmsr = new LMSR(b);
    let q2 = [0, 0];
    let p2 = lmsr.prices(q2);
    close(p2[0] + p2[1], 1);
    close(p2[0], 0.5);
    close(p2[1], 0.5);

    let q3 = [0, 0, 0];
    let p3 = lmsr.prices(q3);
    close(p3[0] + p3[1] + p3[2], 1);
    p3.forEach(pi => close(pi, 1/3));
  });

  test("sum of prices = 1 for random q", () => {
    const lmsr = new LMSR(50);
    for (let i=0;i<100;i++) {
      const q = Array.from({length: 5}, () => Math.random()*20);
      const p = lmsr.prices(q);
      close(p.reduce((a,b)=>a+b,0), 1, 1e-8);
      p.forEach(pi => nonneg(pi));
    }
  });

  test("monotonicity: increasing q_k increases price_k", () => {
    const lmsr = new LMSR(80);
    const q = [2, 2, 2];
    const p = lmsr.prices(q);
    const q2 = [...q]; q2[1] += 5; // bump outcome 1
    const p2 = lmsr.prices(q2);
    expect(p2[1]).toBeGreaterThan(p[1]);
    expect(p2[0]).toBeLessThan(p[0]);
    expect(p2[2]).toBeLessThan(p[2]);
  });

  test("offset invariance: add c·1 to q leaves prices and costs unchanged", () => {
    const lmsr = new LMSR(120);
    const q = [3, 1, 4, 2];
    const c = 17;
    const qOff = q.map(x => x + c);

    const p = lmsr.prices(q);
    const pOff = lmsr.prices(qOff);
    p.forEach((pi, i) => close(pi, pOff[i], 1e-10));

    const s = 7;
    for (let k=0;k<q.length;k++) {
      close(lmsr.buyCost(q, k, s), lmsr.buyCost(qOff, k, s), 1e-9);
      close(lmsr.sellProceeds(q.map((x,i)=>x+(i===k?s:0)), k, s),
            lmsr.sellProceeds(qOff.map((x,i)=>x+(i===k?s:0)), k, s), 1e-9);
    }
  });

  test("round-trip: buy s then sell s → net ≈ 0 (no fees)", () => {
    const lmsr = new LMSR(100);
    const q0 = [0,0];
    const k = 0, s = 10;

    const cost = lmsr.buyCost(q0, k, s);
    const q1 = [...q0]; q1[k] += s;
    const proceeds = lmsr.sellProceeds(q1, k, s);

    close(cost, proceeds, 1e-8);
  });

  test("inverse budget ↔ shares and proceeds ↔ shares", () => {
    const lmsr = new LMSR(60);
    const q = [5, 3, 1];
    const k = 0, s = 12;

    const budget = lmsr.buyCost(q, k, s);
    const s2 = lmsr.buySharesForBudget(q, k, budget);
    close(s2, s, 1e-7);

    const q2 = [...q]; q2[k] += s;
    const proceeds = lmsr.sellProceeds(q2, k, s);
    const s3 = lmsr.sellSharesForProceeds(q2, k, proceeds, s+5 /* cap */);
    close(s3, s, 1e-7);
  });

  test("gradient check: dC/dq_k ≈ price_k", () => {
    const lmsr = new LMSR(40);
    const q = [2, 1, 4, 3];
    const p = lmsr.prices(q);
    const base = lmsr.cost(q);
    const h = 1e-6;

    for (let k=0;k<q.length;k++) {
      const qh = [...q]; qh[k] += h;
      const diff = (lmsr.cost(qh) - base) / h;
      close(diff, p[k], 1e-5);
    }
  });

  test("max loss bound (binary): 0 ≤ b ln 2 + max(q) − C(q) ≤ b ln 2", () => {
    const b = 75;
    const lmsr = new LMSR(b);
    const BLN2 = b * Math.log(2);

    for (let i=0;i<200;i++) {
      const q = [Math.random()*50, Math.random()*50];
      const C = lmsr.cost(q);
      const loss = BLN2 + Math.max(q[0], q[1]) - C;
      expect(loss).toBeGreaterThanOrEqual(-1e-7);
      expect(loss).toBeLessThanOrEqual(BLN2 + 1e-7);
    }
  });
});
