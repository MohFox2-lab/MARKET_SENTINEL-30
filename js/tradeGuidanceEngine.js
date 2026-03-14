const tradeGuidanceEngine = {
  build(result){
    const decision = result?.decision || {};
    const ind = result?.indicators || {};
    const ctx = result?.context || {};
    const close = Number(ind.close || 0);
    const vwap = Number(ind.vwap || 0);
    const sma20 = Number(ctx.lastSma20 || 0);
    const sma200 = Number(ind.sma200 || ctx.lastSma200 || 0);
    const rsi = Number(ind.rsi || 0);
    const volRatio = Number(ind.volRatio || 0);
    const atr = Number(ind.atr || ctx.lastAtr || 0);
    const atrRatio = Number(ctx.atrRatio || 0);
    const bottom = Number(result?.bottomStrength?.score || 0);
    const sector = String(result?.sectorSync?.state || '').toUpperCase();
    const candleConf = Number(result?.candlestickSignals?.confidence || 0);
    const iceberg = !!(result?.iceberg?.found);
    const smart = String(result?.smartMoney?.state || '').toUpperCase();
    const regime = String(ctx.regime || '').toUpperCase();
    const highAlerts = (Array.isArray(result?.alerts) ? result.alerts : []).filter(a => String(a.level||'').toUpperCase() === 'HIGH').length;

    let probability = 0;
    if (smart === 'ACCUMULATION') probability += 24;
    if (iceberg) probability += 14;
    if (volRatio >= 1.3) probability += 12;
    if (candleConf >= 60) probability += 12;
    if (bottom >= 60) probability += 14;
    if (sector === 'STRONG' || sector === 'LEADING') probability += 10;
    if (regime === 'UPTREND') probability += 8;
    if (highAlerts === 0) probability += 5;
    if (smart === 'DISTRIBUTION') probability -= 16;
    if (regime === 'DOWNTREND') probability -= 12;
    if (highAlerts >= 2) probability -= 8;
    probability = Math.max(1, Math.min(99, Math.round(probability)));

    const decisionLabel = String(decision.label||'');
    const isLong = String(decision.tag||'').includes('OPPORTUNITY') || decisionLabel.includes('شراء') || decisionLabel.includes('دخول');
    const riskLevel = probability >= 75 ? 'منخفض' : (probability >= 55 ? 'متوسط' : 'مرتفع');

    const anchor = Math.max(vwap || 0, sma20 || 0, close || 0);
    let entryLow = close * 0.995;
    let entryHigh = close * 1.005;
    if (isLong && anchor > 0) {
      entryLow = Math.min(close, anchor) * 0.995;
      entryHigh = Math.max(close, anchor) * 1.005;
    }

    const step = atr > 0 ? atr : close * 0.025;
    let target1 = close + step * 1.0;
    let target2 = close + step * 1.8;
    let target3 = close + step * 2.6;
    let stopLoss = Math.min(close - step * 1.1, (vwap || close) * 0.985);
    let expectedWindow = probability >= 70 ? '3–5 أيام' : '3–7 أيام';
    let signal = 'WATCH';
    let note = 'المعطيات الحالية تحتاج متابعة قبل فتح صفقة جديدة.';

    if (isLong) {
      signal = probability >= 75 ? 'LONG_SETUP_STRONG' : 'LONG_SETUP';
      note = probability >= 75
        ? 'إشارة Swing قصيرة قوية نسبيًا إذا استمرت السيولة والإيجابية الحالية.'
        : 'فرصة Swing قصيرة لكنها تحتاج تأكيدًا إضافيًا من السعر والسيولة.';
    } else if (decisionLabel.includes('بيع') || decisionLabel.includes('تصريف')) {
      signal = 'EXIT_MANAGEMENT';
      entryLow = entryHigh = close;
      target1 = close * 0.995;
      target2 = close * 0.98;
      target3 = close * 0.965;
      stopLoss = close * 1.02;
      expectedWindow = '1–3 أيام';
      note = 'الأولوية الحالية حماية رأس المال أو تخفيف المخاطرة.';
    }

    if (rsi >= 75) {
      note += ' RSI مرتفع نسبيًا؛ تجنب مطاردة السعر.';
    }

    if (rsi <= 30 && isLong) {
      note += ' السهم قريب من مناطق تشبع بيع وقد يعطي ارتدادًا أسرع.';
    }

    const trendDirection = regime === 'UPTREND' ? 'صاعد' : regime === 'DOWNTREND' ? 'هابط' : regime === 'VOLATILE' ? 'متذبذب عالي' : 'عرضي';
    const volatilityLabel = atrRatio >= 0.05 ? 'عالي' : atrRatio >= 0.025 ? 'متوسط' : 'منخفض';

    return {
      status: 'ok',
      signal,
      probabilityScore: probability,
      riskLevel,
      expectedWindow,
      trendDirection,
      volatilityLabel,
      atr,
      entryZone: { low: entryLow, high: entryHigh },
      target1: { value: target1, label: 'الهدف الأول' },
      target2: { value: target2, label: 'الهدف الثاني' },
      target3: { value: target3, label: 'الهدف الثالث' },
      stopLoss,
      note
    };
  }
};
window.tradeGuidanceEngine = tradeGuidanceEngine;
window.marketSentinel.tradeGuidanceEngine = tradeGuidanceEngine;
