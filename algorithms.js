// === Wellness Score algorithms ===
// Each algorithm exposes compute(day, days, daysAgo) → { final, activityScore, sleepScore, penalty, penaltyItems, baseline, details }
// `days` is the array from generateAllDays (indexed by daysAgo). Allows lookup of history for baseline.

function rateOf(today, avg) {
  if (avg === 0 || !isFinite(avg)) {
    return today > 0 ? Infinity : 0;
  }
  return (today - avg) / avg;
}

// === Default v0 deduction tables (from heuristic spec image) ===
function activityDeduction(rate) {
  if (rate <= -0.40 || rate >= 0.50) return 60;
  if (rate <= -0.30) return 50;
  if (rate <= -0.20) return 40;
  if (rate <= -0.10) return 20;
  return 0;
}

function sleepTimeDeduction(rate) {
  if (rate >= 1.00) return 60;
  if (rate <= -0.45) return 60;
  if (rate <= -0.35) return 50;
  if (rate >= 0.50) return 40;
  if (rate <= -0.25) return 40;
  if (rate <= -0.15) return 20;
  return 0;
}

function restlessDeduction(rate) {
  if (rate >= 1.00) return 20;
  return 0;
}

function compute7DayBaseline(days, fromDaysAgo) {
  const sums = { steps: 0, activityMinutes: 0, sleepHours: 0, restlessCount: 0, scratchCount: 0, lickCount: 0 };
  let n = 0;
  for (let i = 1; i <= 7; i++) {
    const idx = fromDaysAgo + i;
    if (idx >= days.length) break;
    const d = days[idx];
    sums.steps += d.steps;
    sums.activityMinutes += d.activityMinutes;
    sums.sleepHours += d.sleepHours;
    sums.restlessCount += d.restlessCount;
    sums.scratchCount += d.scratchCount;
    sums.lickCount += d.lickCount;
    n++;
  }
  if (n === 0) return null;
  return {
    n,
    steps: sums.steps / n,
    activityMinutes: sums.activityMinutes / n,
    sleepHours: sums.sleepHours / n,
    restlessCount: sums.restlessCount / n,
    scratchCount: sums.scratchCount / n,
    lickCount: sums.lickCount / n
  };
}

function labelFood(s) {
  return ({ leftSome: '조금 남김', leftMost: '많이 남김', didntEat: '안 먹음' })[s] || s;
}
function labelStool(s) {
  return ({ soft: '묽음', diarrhea: '설사', constipation: '변비' })[s] || s;
}
function labelObs(s) {
  return ({ cough: '기침', limp: '다리절음', accessoryMissing: '액세서리 빠짐', lethargy: '무기력' })[s] || s;
}

function defaultCompute(day, days, daysAgo) {
  const baseline = compute7DayBaseline(days, daysAgo);
  if (!baseline) return null;

  // A. 활동량 (60%) = 걸음수(80%) + 활동시간(20%)
  const stepsRate = rateOf(day.steps, baseline.steps);
  const actRate = rateOf(day.activityMinutes, baseline.activityMinutes);
  const stepsDed = activityDeduction(stepsRate);
  const actDed = activityDeduction(actRate);
  const activityScore = (100 - stepsDed) * 0.8 + (100 - actDed) * 0.2;

  // B. 수면 (40%) = 수면시간(80%) + 뒤척임(20%)
  const sleepRate = rateOf(day.sleepHours, baseline.sleepHours);
  const restRate = rateOf(day.restlessCount, baseline.restlessCount);
  const sleepTimeDed = sleepTimeDeduction(sleepRate);
  const restDed = restlessDeduction(restRate);
  const sleepScore = (100 - sleepTimeDed) * 0.8 + (100 - restDed) * 0.2;

  // C. 페널티 (절대 감점)
  const penaltyItems = [];
  if (day.vomitCount >= 2) penaltyItems.push({ name: `구토 ${day.vomitCount}회`, pts: 50 });
  else if (day.vomitCount === 1) penaltyItems.push({ name: '구토 1회', pts: 20 });

  const scratchRate = rateOf(day.scratchCount, baseline.scratchCount);
  const lickRate = rateOf(day.lickCount, baseline.lickCount);
  if (scratchRate >= 1.00 && isFinite(scratchRate))
    penaltyItems.push({ name: `긁기 +${(scratchRate*100).toFixed(0)}% 이상`, pts: 20 });
  if (lickRate >= 1.00 && isFinite(lickRate))
    penaltyItems.push({ name: `핥기 +${(lickRate*100).toFixed(0)}% 이상`, pts: 20 });

  if (day.foodStatus !== 'normal') penaltyItems.push({ name: `식사: ${labelFood(day.foodStatus)}`, pts: 20 });
  if (day.stoolStatus !== 'normal') penaltyItems.push({ name: `배변: ${labelStool(day.stoolStatus)}`, pts: 20 });
  for (const obs of (day.observations || [])) {
    penaltyItems.push({ name: labelObs(obs), pts: 20 });
  }

  const penalty = penaltyItems.reduce((s, p) => s + p.pts, 0);
  const baseScore = activityScore * 0.6 + sleepScore * 0.4;
  const final = Math.max(40, baseScore - penalty);

  return {
    final: Math.round(final * 10) / 10,
    activityScore: Math.round(activityScore * 10) / 10,
    sleepScore: Math.round(sleepScore * 10) / 10,
    baseScore: Math.round(baseScore * 10) / 10,
    penalty,
    penaltyItems,
    baseline,
    details: { stepsRate, actRate, sleepRate, restRate, scratchRate, lickRate,
               stepsDed, actDed, sleepTimeDed, restDed }
  };
}

const ALGORITHMS = {
  default: {
    id: 'default',
    name: '기본 (휴리스틱 v0)',
    description: '활동량(60%) + 수면(40%) - 페널티, floor 40, 7일 개인 baseline',
    compute: defaultCompute
  }
};
