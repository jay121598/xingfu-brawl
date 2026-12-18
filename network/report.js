// Older servers may only have xfb_report. Never retry a denied or ambiguous write.
export async function reportResult(sb, won, chars) {
  let { data, error } = await sb.rpc("xfb_report2", { won, chars });
  if (error?.code === "PGRST202") {
    ({ data, error } = await sb.rpc("xfb_report", { won }));
  }
  if (error || !data || ![data.coins, data.wins, data.games].every(Number.isSafeInteger)) return null;
  return data;
}
