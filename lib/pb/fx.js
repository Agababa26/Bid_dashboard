// Exchange rates for the postback report, refreshed every 6 hours. 1 <currency> = rate <report currency>.
//  - XE when XE_ACCOUNT_ID and XE_API_KEY are set (paid XE Currency Data API)
//  - otherwise free sources without a key: European Central Bank (via frankfurter) + ExchangeRate-API open access
// A rate in the sheet's FX tab always wins over these (done in the page).
async function getJson(url, headers = {}) {
  const r = await fetch(url, { headers: { 'user-agent': 'accounthub', ...headers }, signal: AbortSignal.timeout(8000), cache: 'no-store' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
let FXC = { at: 0, base: '', rates: [], date: '', source: '' };
export async function autoFx(base) {
  if (FXC.base === base && FXC.rates.length && Date.now() - FXC.at < 6 * 3600e3) return { rates: FXC.rates, date: FXC.date, source: FXC.source };
  const errs = [];
  const id = process.env.XE_ACCOUNT_ID, key = process.env.XE_API_KEY;
  if (id && key) {
    try {
      const j = await getJson(`https://xecdapi.xe.com/v1/convert_from.json/?from=${encodeURIComponent(base)}&to=*&amount=1`,
        { authorization: 'Basic ' + Buffer.from(id + ':' + key).toString('base64') });
      const rates = (j.to || []).filter((x) => x.mid > 0).map((x) => ({ cur: x.quotecurrency, rate: 1 / x.mid, src: 'XE' }));
      if (rates.length) { FXC = { at: Date.now(), base, rates, date: String(j.timestamp || '').slice(0, 16).replace('T', ' '), source: 'XE' }; return { rates, date: FXC.date, source: 'XE' }; }
      errs.push('XE: no rates');
    } catch (e) { errs.push('XE: ' + e.message); }
  }
  const got = new Map(); let date = ''; const used = [];
  for (const host of ['https://api.frankfurter.dev/v1', 'https://api.frankfurter.app']) {
    try {
      const j = await getJson(`${host}/latest?base=${encodeURIComponent(base)}`);
      Object.entries(j.rates || {}).forEach(([cur, v]) => { if (v > 0) got.set(cur, { cur, rate: 1 / v, src: 'ECB' }); });
      if (got.size) { date = j.date || ''; used.push('ECB'); break; }
    } catch (e) { errs.push(host + ': ' + e.message); }
  }
  try {
    const j = await getJson(`https://open.er-api.com/v6/latest/${encodeURIComponent(base)}`);
    if (j.result === 'success') {
      Object.entries(j.rates || {}).forEach(([cur, v]) => { if (v > 0 && cur !== base && !got.has(cur)) got.set(cur, { cur, rate: 1 / v, src: 'ExchangeRate-API' }); });
      used.push('ExchangeRate-API'); if (!date) date = String(j.time_last_update_utc || '').slice(5, 16);
    } else errs.push('ExchangeRate-API: ' + (j['error-type'] || 'error'));
  } catch (e) { errs.push('ExchangeRate-API: ' + e.message); }
  if (got.size) {
    const rates = [...got.values()];
    FXC = { at: Date.now(), base, rates, date, source: used.join(' + ') };
    return { rates, date, source: FXC.source, error: errs.join('; ') || undefined };
  }
  return { rates: FXC.base === base ? FXC.rates : [], date: FXC.date, source: FXC.source, error: errs.join('; ') || 'Could not load exchange rates' };
}
