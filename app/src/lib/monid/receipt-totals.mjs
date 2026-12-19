// Only provider-confirmed settlements contribute to the wallet-spend display.
export function sumSettledReceipts(receipts) {
  const latest = new Map();
  for (const receipt of receipts) {
    if (receipt.cached || receipt.reconciliationStatus !== "settled") continue;
    const key = `${receipt.provider}:${receipt.endpoint}:${receipt.runId}`;
    const previous = latest.get(key);
    if (!previous || String(receipt.capturedAt) >= String(previous.capturedAt)) latest.set(key, receipt);
  }
  return Number([...latest.values()].reduce((sum, receipt) => sum + (Number.isFinite(receipt.actualCostUsd) ? Math.max(0, receipt.actualCostUsd) : 0), 0).toFixed(6));
}

export function receiptRunKey(receipt) { return `${receipt.provider}:${receipt.endpoint}:${receipt.runId}`; }
export function summarizeReceiptRuns(receipts) {
  const runs=new Map();
  for(const receipt of receipts){if(receipt.cached)continue;const key=receiptRunKey(receipt);const existing=runs.get(key)??{estimated:0,settled:false,unresolved:false};existing.estimated=Math.max(existing.estimated,Number.isFinite(receipt.estimatedCostUsd)?Math.max(0,receipt.estimatedCostUsd):0);if(receipt.reconciliationStatus==="settled"||receipt.reconciliationStatus==="zero_on_error")existing.settled=true;else existing.unresolved=true;runs.set(key,existing);}
  const unresolvedKeys=new Set([...runs].filter(([,state])=>state.unresolved&&!state.settled).map(([key])=>key));
  return {estimatedUsd:Number([...runs.values()].reduce((sum,state)=>sum+state.estimated,0).toFixed(6)),unresolvedKeys};
}
