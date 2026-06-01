// === Wellness Score Simulator — Personas & mock data generation ===
// All randomness is seeded for reproducibility. Generation order: oldest -> newest.

const TODAY = new Date('2026-06-01T00:00:00');
const DAYS_TOTAL = 90;
const DAYS_DISPLAY = 60; // chart window (last N days)

function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function() {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;  s >>>= 0;
    return s / 4294967296;
  };
}

function gauss(rng, mean, std) {
  const u1 = Math.max(rng(), 1e-9);
  const u2 = rng();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return mean + z * std;
}

function dateForDay(daysAgo) {
  const d = new Date(TODAY);
  d.setDate(d.getDate() - daysAgo);
  return d;
}
function isWeekend(date) { const d = date.getDay(); return d === 0 || d === 6; }
function rint(rng, mean, std) { return Math.max(0, Math.round(gauss(rng, mean, std))); }
function rfloat(rng, mean, std, digits = 1) { return parseFloat(gauss(rng, mean, std).toFixed(digits)); }

const PERSONAS = [
  {
    id: 'mungmung',
    name: '멍멍',
    emoji: '🐕',
    breed: '골든리트리버 믹스',
    age: 3, weightKg: 22,
    profile: '건강한 성견. 활동량과 수면 모두 안정적.',
    testCase: '✓ Baseline 정상 케이스 — 점수가 85점 부근에서 안정적인지',
    seed: 1001,
    generate(daysAgo, rng) {
      return {
        steps: rint(rng, 8000, 1100),
        activityMinutes: rint(rng, 120, 18),
        sleepHours: rfloat(rng, 10, 0.7),
        restlessCount: rint(rng, 3, 1.2),
        vomitCount: 0,
        scratchCount: rint(rng, 15, 4),
        lickCount: rint(rng, 20, 5),
        foodStatus: 'normal',
        stoolStatus: 'normal',
        observations: []
      };
    }
  },
  {
    id: 'bori',
    name: '보리',
    emoji: '🐩',
    breed: '시츄',
    age: 12, weightKg: 6,
    profile: '노령견. 활동량이 점진적으로 감소하고 수면이 늘어나는 자연스러운 노화 패턴 (90일 동안 활동 -30%, 수면 +20%).',
    testCase: '⚠ Boiled frog 테스트 — 7일 baseline은 점진적 변화를 따라잡아 점수가 떨어지지 않을 것',
    seed: 1002,
    generate(daysAgo, rng) {
      const progress = 1 - daysAgo / (DAYS_TOTAL - 1); // 0 at oldest → 1 at today
      const declineFactor = 1 - 0.30 * progress;
      const sleepFactor = 1 + 0.22 * progress;
      return {
        steps: rint(rng, 4500 * declineFactor, 400),
        activityMinutes: rint(rng, 80 * declineFactor, 12),
        sleepHours: rfloat(rng, 12 * sleepFactor, 0.6),
        restlessCount: rint(rng, 4, 1.5),
        vomitCount: 0,
        scratchCount: rint(rng, 10, 3),
        lickCount: rint(rng, 14, 4),
        foodStatus: rng() < (0.08 + 0.20 * progress) ? 'leftSome' : 'normal',
        stoolStatus: 'normal',
        observations: []
      };
    }
  },
  {
    id: 'toto',
    name: '토토',
    emoji: '🦮',
    breed: '보더콜리',
    age: 1, weightKg: 18,
    profile: '에너지 넘치는 청소년견. 매일 활동량이 크게 변동 (걸음수 ±40% 변동).',
    testCase: '⚠ High variance 테스트 — 매일이 ±50% 변동권에 들어가 알고리즘이 거의 매일 페널티를 줄 가능성',
    seed: 1003,
    generate(daysAgo, rng) {
      return {
        steps: rint(rng, 15000, 4500),
        activityMinutes: rint(rng, 180, 50),
        sleepHours: rfloat(rng, 13, 1.0),
        restlessCount: rint(rng, 3, 1.5),
        vomitCount: 0,
        scratchCount: rint(rng, 10, 3),
        lickCount: rint(rng, 15, 4),
        foodStatus: 'normal',
        stoolStatus: 'normal',
        observations: []
      };
    }
  },
  {
    id: 'coco',
    name: '코코',
    emoji: '🐕‍🦺',
    breed: '포메라니안',
    age: 5, weightKg: 3,
    profile: '실내 위주 소형견. 평소 저활동, 비 오는 날(D-55, D-42, D-26, D-11)은 산책 안 가서 걸음수 1/3로 감소.',
    testCase: '⚠ Low absolute, high relative variance — 1500→500걸음도 -66% 변동',
    seed: 1004,
    generate(daysAgo, rng) {
      const rainyDays = [55, 42, 26, 11];
      const isRainy = rainyDays.includes(daysAgo);
      return {
        steps: rint(rng, isRainy ? 800 : 2500, isRainy ? 150 : 500),
        activityMinutes: rint(rng, isRainy ? 15 : 45, isRainy ? 4 : 10),
        sleepHours: rfloat(rng, 13, 0.8),
        restlessCount: rint(rng, 3, 1.2),
        vomitCount: 0,
        scratchCount: rint(rng, 12, 3),
        lickCount: rint(rng, 18, 4),
        foodStatus: 'normal',
        stoolStatus: 'normal',
        observations: []
      };
    }
  },
  {
    id: 'dangdang',
    name: '댕댕',
    emoji: '🐶',
    breed: '비글',
    age: 6, weightKg: 11,
    profile: '평소 건강. D-15부터 D-12까지 급성 위염 발병 (구토, 활동 급감, 묽은 변, 식사 거부).',
    testCase: '✓ Acute event 감지 — D-15~D-12에 점수가 크게 떨어지고 floor(40)에 닿는지',
    seed: 1005,
    generate(daysAgo, rng) {
      if (daysAgo === 15) return { steps: rint(rng, 3500, 250), activityMinutes: rint(rng, 60, 8), sleepHours: 11.5, restlessCount: 7, vomitCount: 1, scratchCount: 10, lickCount: 15, foodStatus: 'leftSome', stoolStatus: 'soft', observations: [] };
      if (daysAgo === 14) return { steps: rint(rng, 2000, 200), activityMinutes: rint(rng, 30, 5), sleepHours: 13.0, restlessCount: 9, vomitCount: 2, scratchCount: 8, lickCount: 12, foodStatus: 'leftMost', stoolStatus: 'diarrhea', observations: ['lethargy'] };
      if (daysAgo === 13) return { steps: rint(rng, 2800, 200), activityMinutes: rint(rng, 40, 6), sleepHours: 12.0, restlessCount: 6, vomitCount: 1, scratchCount: 9, lickCount: 13, foodStatus: 'leftSome', stoolStatus: 'soft', observations: [] };
      if (daysAgo === 12) return { steps: rint(rng, 4500, 350), activityMinutes: rint(rng, 75, 10), sleepHours: 11.0, restlessCount: 4, vomitCount: 0, scratchCount: 10, lickCount: 15, foodStatus: 'normal', stoolStatus: 'normal', observations: [] };
      return {
        steps: rint(rng, 6000, 800),
        activityMinutes: rint(rng, 100, 15),
        sleepHours: rfloat(rng, 10.5, 0.7),
        restlessCount: rint(rng, 3, 1.2),
        vomitCount: 0,
        scratchCount: rint(rng, 12, 3),
        lickCount: rint(rng, 18, 4),
        foodStatus: 'normal',
        stoolStatus: 'normal',
        observations: []
      };
    }
  },
  {
    id: 'lucky',
    name: '럭키',
    emoji: '🐺',
    breed: '프렌치불독',
    age: 4, weightKg: 12,
    profile: '활동·수면 정상. D-40부터 만성 알러지로 긁기·핥기가 서서히 증가 (오늘은 평소의 약 6배).',
    testCase: '⚠ Gradual penalty 테스트 — 7일 baseline이 같이 올라가 +100% 임계치를 안 넘을 가능성',
    seed: 1006,
    generate(daysAgo, rng) {
      let scratchBase = 12, lickBase = 16;
      if (daysAgo <= 40) {
        const ramp = (40 - daysAgo) / 40;
        scratchBase = 12 + 70 * ramp;
        lickBase = 16 + 38 * ramp;
      }
      return {
        steps: rint(rng, 5000, 700),
        activityMinutes: rint(rng, 90, 14),
        sleepHours: rfloat(rng, 11, 0.7),
        restlessCount: rint(rng, 4, 1.5),
        vomitCount: 0,
        scratchCount: rint(rng, scratchBase, scratchBase * 0.15),
        lickCount: rint(rng, lickBase, lickBase * 0.15),
        foodStatus: 'normal',
        stoolStatus: 'normal',
        observations: []
      };
    }
  },
  {
    id: 'mochi',
    name: '모찌',
    emoji: '🐾',
    breed: '말티즈',
    age: 7, weightKg: 4,
    profile: 'D-25에 수술. D-25~D-19은 회복 초기(저활동·과수면·다리절음), D-18~D-12은 점진적 회복, D-11부터 정상.',
    testCase: '⚠ Recovery contamination — 회복기가 baseline을 오염시켜 정상 복귀시 "+50% 과활동"으로 페널티?',
    seed: 1007,
    generate(daysAgo, rng) {
      if (daysAgo === 25) {
        return { steps: 600, activityMinutes: 15, sleepHours: 17.0, restlessCount: 2, vomitCount: 0, scratchCount: 5, lickCount: 25, foodStatus: 'leftSome', stoolStatus: 'normal', observations: ['limp'] };
      }
      if (daysAgo <= 24 && daysAgo >= 19) {
        const rec = (25 - daysAgo) / 6;
        return {
          steps: rint(rng, 800 + 600 * rec, 100),
          activityMinutes: rint(rng, 20 + 15 * rec, 5),
          sleepHours: rfloat(rng, 16 - 1 * rec, 0.5),
          restlessCount: rint(rng, 3, 1),
          vomitCount: 0,
          scratchCount: rint(rng, 6, 2),
          lickCount: rint(rng, 20, 5),
          foodStatus: rng() < 0.45 ? 'leftSome' : 'normal',
          stoolStatus: 'normal',
          observations: ['limp']
        };
      }
      if (daysAgo <= 18 && daysAgo >= 12) {
        const rec = (18 - daysAgo) / 6;
        return {
          steps: rint(rng, 1800 + 1700 * rec, 220),
          activityMinutes: rint(rng, 40 + 30 * rec, 10),
          sleepHours: rfloat(rng, 14 - 1.5 * rec, 0.5),
          restlessCount: rint(rng, 3, 1.2),
          vomitCount: 0,
          scratchCount: rint(rng, 8, 2),
          lickCount: rint(rng, 18, 4),
          foodStatus: 'normal',
          stoolStatus: 'normal',
          observations: daysAgo > 14 ? ['limp'] : []
        };
      }
      return {
        steps: rint(rng, 4500, 650),
        activityMinutes: rint(rng, 75, 13),
        sleepHours: rfloat(rng, 11.5, 0.7),
        restlessCount: rint(rng, 3, 1.2),
        vomitCount: 0,
        scratchCount: rint(rng, 8, 3),
        lickCount: rint(rng, 15, 4),
        foodStatus: 'normal',
        stoolStatus: 'normal',
        observations: []
      };
    }
  },
  {
    id: 'bobo',
    name: '보보',
    emoji: '🐕',
    breed: '진돗개 믹스',
    age: 4, weightKg: 17,
    profile: '주말에만 등산·산책 동행하는 주말 워리어. 주말 ~12000걸음, 평일 ~3500걸음.',
    testCase: '⚠ 요일 효과 — 7일 baseline은 한 사이클을 평균화하지만 매일 ±100% 변동',
    seed: 1008,
    generate(daysAgo, rng) {
      const date = dateForDay(daysAgo);
      const weekend = isWeekend(date);
      return {
        steps: rint(rng, weekend ? 12000 : 3500, weekend ? 1500 : 600),
        activityMinutes: rint(rng, weekend ? 150 : 45, weekend ? 22 : 10),
        sleepHours: rfloat(rng, 10, 0.7),
        restlessCount: rint(rng, 3, 1.2),
        vomitCount: 0,
        scratchCount: rint(rng, 10, 3),
        lickCount: rint(rng, 14, 4),
        foodStatus: 'normal',
        stoolStatus: 'normal',
        observations: []
      };
    }
  }
];

// Generate all 90 days for a persona. Returns array indexed by daysAgo (0 = today).
function generateAllDays(persona) {
  const rng = makeRng(persona.seed);
  const days = new Array(DAYS_TOTAL);
  // Generate oldest first so RNG state matches "natural" time order
  for (let daysAgo = DAYS_TOTAL - 1; daysAgo >= 0; daysAgo--) {
    const data = persona.generate(daysAgo, rng);
    data.daysAgo = daysAgo;
    data.date = dateForDay(daysAgo);
    days[daysAgo] = data;
  }
  return days;
}
