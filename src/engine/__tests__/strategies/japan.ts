// Japon : « historique pur » (doit échouer de peu) et « historique + ancrage des anticipations + salaires » (victoire tendue).
// Dates ✅ : taux 0,5 % (1995), 0 % (1999), QE (2001), base monétaire ×3 (2010-2015), Abenomics (2012).

import { combine, schedule, set } from './helpers';

export const japanHistorical = schedule({
  '1991-07': [set('policyRate', 0.055)],
  '1992-01': [set('policyRate', 0.04), set('spending', 0.02)],
  '1993-01': [set('policyRate', 0.025)],
  '1995-01': [set('policyRate', 0.005), set('spending', 0.04)],
  '1998-01': [set('spending', 0.05)],
  '1999-01': [set('policyRate', 0)],
  '2001-01': [set('qe', 0.3), set('spending', 0.04)],
  '2010-01': [set('qe', 0.5)],
  '2012-01': [set('qe', 1), set('spending', 0.05), set('structuralReform', 1)],
});

/** Stratégie « cours » : l'histoire + ce qui a manqué (✅) : ancrage des anticipations et hausse des salaires. */
export const japanCourse = combine(
  japanHistorical,
  schedule({ '2012-01': [set('wageIncrease', 0.8), set('forwardGuidance', 1)] }),
);
