import model from './riskModel.json';

/**
 * On-device attendance risk prediction.
 * The network was trained with TensorFlow/Keras (see ml/train_risk_model.py)
 * and its weights are stored in riskModel.json. Inference runs fully on the
 * phone: no internet and no server call.
 */

export type RiskInput = { attended: number; total: number; target: number };

export type RiskResult = {
  ready: boolean;
  probMeet: number; // probability of finishing the semester at/above target (0..1)
  risk: number; // 1 - probMeet
  level: 'Low' | 'Medium' | 'High';
  message: string;
};

type Layer = { W: number[][]; b: number[]; activation: string };

const PLANNED: number = (model as any).planned;
const LAYERS = (model as any).layers as Layer[];
const MIN_CLASSES = 3;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function buildFeatures(attended: number, total: number, target: number): number[] {
  const t = Math.max(total, 1);
  const cur = attended / t;
  const tgt = target / 100;
  const prog = Math.min(t / PLANNED, 1);
  const gap = cur - tgt;
  const remaining = Math.max(PLANNED - t, 1);
  const need = clamp((tgt * PLANNED - attended) / remaining, 0, 1.5) / 1.5;
  return [cur, tgt, prog, gap, need];
}

function forward(input: number[]): number {
  let x = input;
  for (const layer of LAYERS) {
    const out = layer.b.slice();
    for (let j = 0; j < out.length; j++) {
      let sum = out[j];
      for (let i = 0; i < x.length; i++) sum += x[i] * layer.W[i][j];
      out[j] = sum;
    }
    x = out.map((v) => {
      if (layer.activation === 'relu') return Math.max(0, v);
      if (layer.activation === 'sigmoid') return 1 / (1 + Math.exp(-v));
      return v;
    });
  }
  return x[0];
}

export function predictRisk({ attended, total, target }: RiskInput): RiskResult {
  if (total < MIN_CLASSES) {
    return {
      ready: false,
      probMeet: 0,
      risk: 0,
      level: 'Low',
      message: `Attend at least ${MIN_CLASSES} classes to see a prediction.`,
    };
  }

  const probMeet = forward(buildFeatures(attended, total, target));
  const risk = 1 - probMeet;
  const level = risk < 0.25 ? 'Low' : risk < 0.6 ? 'Medium' : 'High';

  const message =
    level === 'Low'
      ? `You are likely to finish above your ${target}% target.`
      : level === 'Medium'
      ? `It is close. Missing a few more classes could put your ${target}% target at risk.`
      : `You are likely to end below your ${target}% target unless you attend most upcoming classes.`;

  return { ready: true, probMeet, risk, level, message };
}
