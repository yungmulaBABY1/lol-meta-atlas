// Strict summaries overlap; disjoint bucket indices 0–9 retain their meanings.
export const DEFINITIONS = Object.freeze([
  {id:'gt50', label:'>50%', operator:'>', threshold_pct:50},
  {id:'gt52', label:'>52%', operator:'>', threshold_pct:52},
  {id:'lt50', label:'<50%', operator:'<', threshold_pct:50},
  {id:'lt48', label:'<48%', operator:'<', threshold_pct:48}
]);
export const NOTE = 'Overlapping strict thresholds: >52% is also in >50%; <48% is also in <50%. Exact boundary values are excluded. Percentages use the same position’s eligible champion count, not games.';
export function getThreshold(part, key, role, index) {
  const pair=part?.groups?.[key]?.[role]?.[index-10];
  return pair && Number.isInteger(pair[0]) && Number.isFinite(pair[1]) ? pair : null;
}
export function exportThresholds(part, key) {
  return {schema:part.schema,definitions:DEFINITIONS,overlapping:true,
    comparison_basis:part.strict_comparison_basis,denominator:part.denominator,
    chapter:part.chapter,policy:part.policy,observation:key,by_position:part.groups[key]??null};
}
