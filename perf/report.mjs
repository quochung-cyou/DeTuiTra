// Usage: node report.mjs <labelA> [labelB]   -> markdown table (median, p95; with B: delta vs A)
import fs from 'node:fs';
const load = (l) => JSON.parse(fs.readFileSync(`results/${l}.json`, 'utf8'));
const [A, B] = [process.argv[2], process.argv[3]].filter(Boolean).map(load);
// [scenario, metric, label, unit]
const ROWS = [
  ['loginPage', 'fcp', 'Login page: first contentful paint', 'ms'],
  ['loginToDashboard', 'readyMs', 'Login -> dashboard content in DOM', 'ms'],
  ['loginToDashboard', 'settledMs', 'Login -> dashboard visually settled', 'ms'],
  ['loginToDashboard', 'skeletonEpisodes', 'Login -> skeleton flashes', '#'],
  ['loginToDashboard', 'fsRequests', 'Login -> Firestore requests', '#'],
  ['loginToDashboard', 'fsKBdown', 'Login -> Firestore KB downloaded', 'KB'],
  ['loginToDashboard', 'tbt', 'Login -> total blocking time', 'ms'],
  ['warmRelaunch', 'readyMs', 'Warm relaunch (authed) -> content in DOM', 'ms'],
  ['warmRelaunch', 'settledMs', 'Warm relaunch -> visually settled', 'ms'],
  ['warmRelaunch', 'lcp', 'Warm relaunch -> LCP', 'ms'],
  ['warmRelaunch', 'skeletonEpisodes', 'Warm relaunch -> skeleton flashes', '#'],
  ['warmRelaunch', 'fsKBdown', 'Warm relaunch -> Firestore KB', 'KB'],
  ['warmRelaunch', 'tbt', 'Warm relaunch -> total blocking time', 'ms'],
  ['authedColdStart', 'readyMs', 'Authed, empty cache -> content in DOM', 'ms'],
  ['authedColdStart', 'settledMs', 'Authed, empty cache -> settled', 'ms'],
  ['authedColdStart', 'lcp', 'Authed, empty cache -> LCP', 'ms'],
  ['authedColdStart', 'js', 'Authed, empty cache -> JS transferred', 'B'],
  ['openFund', 'readyMs', 'Tap fund -> fund page content', 'ms'],
  ['openFund', 'settledMs', 'Tap fund -> fund page settled', 'ms'],
  ['openFund', 'dataReadyMs', 'Tap fund -> its 500 transactions loaded & shown', 'ms'],
  ['openFund', 'fsKBdown', 'Tap fund -> Firestore KB', 'KB'],
  ['openFund', 'fsRequests', 'Tap fund -> Firestore requests', '#'],
  ['openFund', 'tbt', 'Tap fund -> total blocking time', 'ms'],
  ['openFund', 'commits', 'Tap fund -> React commits', '#'],
  ['idleFundPage', 'cpuBusyMs', 'Fund page idle 8s -> CPU busy', 'ms'],
  ['idleFundPage', 'commits', 'Fund page idle 8s -> React commits', '#'],
  ['idleFundPage', 'layoutCount', 'Fund page idle 8s -> layouts', '#'],
  ['openTxTab', 'readyMs', 'Tap "Giao dịch" tab (500 tx) -> first row', 'ms'],
  ['openTxTab', 'tbt', 'Tap "Giao dịch" tab -> total blocking time', 'ms'],
  ['openTxTab', 'maxInteraction', 'Tap "Giao dịch" tab -> worst input delay', 'ms'],
  ['openTxTab', 'nodes', 'Transactions tab DOM nodes', '#'],
  ['openTxTab', 'heapMB', 'Transactions tab JS heap', 'MB'],
  ['scroll', 'jankPct', 'Touch scroll: janky frames (>33ms)', '%'],
  ['scroll', 'frameP95Ms', 'Touch scroll: frame time p95', 'ms'],
  ['scroll', 'worstFrameMs', 'Touch scroll: worst frame', 'ms'],
  ['openSheet', 'readyMs', 'Tap "Thêm giao dịch" -> sheet open', 'ms'],
  ['openSheet', 'maxInteraction', 'Open sheet -> worst input delay', 'ms'],
  ['createTx', 'rowVisibleMs', 'Submit transaction -> row visible', 'ms'],
  ['createTx', 'sheetClosedMs', 'Submit transaction -> sheet closed', 'ms'],
  ['createTx', 'tbt', 'Submit transaction -> total blocking time', 'ms'],
  ['createTx', 'fsKBdown', 'Submit transaction -> Firestore KB', 'KB'],
  ['createTx', 'fsRequests', 'Submit transaction -> Firestore requests', '#'],
  ['backToDashboard', 'readyMs', 'Back to dashboard -> content', 'ms'],
  ['backToDashboard', 'settledMs', 'Back to dashboard -> settled', 'ms'],
  ['relaunchOpenFund', 'dataReadyMs', 'Relaunch -> open big fund: data shown', 'ms'],
  ['relaunchOpenFund', 'fsKBdown', 'Relaunch -> open big fund: Firestore KB', 'KB'],
  ['idle', 'fsKBdown', 'Idle 30s -> Firestore KB downloaded', 'KB'],
  ['idle', 'fsRequests', 'Idle 30s -> Firestore requests', '#'],
  ['idle', 'cpuBusyMs', 'Idle 30s -> CPU busy', 'ms'],
];
const get = (R, sc, k) => R.summary?.[sc]?.[k];
const f = (v) => (v == null ? '—' : Math.abs(v) >= 100 ? Math.round(v).toLocaleString('en-US') : String(Math.round(v * 10) / 10));
console.log(`# ${A.label}${B ? ' vs ' + B.label : ''}  (${A.config.RUNS} runs, CPU ${A.config.CPU}x, Firebase RTT ~${A.config.rttMs}ms)\n`);
console.log(B ? '| Metric | Before (median) | After (median) | Change | After p95 |\n|---|---:|---:|---:|---:|' : '| Metric | Median | p95 | n |\n|---|---:|---:|---:|');
for (const [sc, k, label, unit] of ROWS) {
  const a = get(A, sc, k); if (!a && !(B && get(B, sc, k))) continue;
  if (!B) { console.log(`| ${label} | ${f(a?.median)} ${unit} | ${f(a?.p95)} | ${a?.n} |`); continue; }
  const b = get(B, sc, k);
  const ch = a?.median != null && b?.median != null && a.median !== 0 ? ((b.median - a.median) / a.median) * 100 : null;
  console.log(`| ${label} | ${f(a?.median)} ${unit} | ${f(b?.median)} ${unit} | ${ch == null ? '—' : (ch > 0 ? '+' : '') + Math.round(ch) + '%'} | ${f(b?.p95)} |`);
}
