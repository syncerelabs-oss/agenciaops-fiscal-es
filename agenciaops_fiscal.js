/**
 * agenciaops-fiscal-es (MIT License)
 * SYNCERELABS LLC — Extracto open-source del motor fiscal de AgenciaOps Kit v1.0
 *
 * Compatible con:
 *  - Node.js (CommonJS require)
 *  - Navegador (window.AgenciaOpsFiscal)
 *  - Google Apps Script V8 (copiar y pegar en un archivo .gs)
 *  - Nodos Code de n8n (JavaScript)
 *
 * Aviso: Presets estandar orientativos. Confirmar siempre impuestos, exenciones,
 * facturacion electronica local (VeriFactu, CFDI, DIAN, AFIP, SII, SUNAT) y
 * retenciones especiales con tu gestoria o contador.
 */
(function (root) {
  'use strict';

  var FISCAL_PRESETS = {
    ES_GENERAL: { label: 'España - General (SL/SA)', taxName: 'IVA', taxPct: 21, whName: 'IRPF', whPct: 0, currency: 'EUR', idLabel: 'CIF/NIF' },
    ES_AUTONOMO_15: { label: 'España - Autónomo (IRPF 15%)', taxName: 'IVA', taxPct: 21, whName: 'IRPF', whPct: 15, currency: 'EUR', idLabel: 'NIF' },
    ES_AUTONOMO_7: { label: 'España - Nuevo Autónomo (IRPF 7%)', taxName: 'IVA', taxPct: 21, whName: 'IRPF', whPct: 7, currency: 'EUR', idLabel: 'NIF' },
    MX_GENERAL: { label: 'México - General', taxName: 'IVA', taxPct: 16, whName: 'Ret. ISR', whPct: 0, currency: 'MXN', idLabel: 'RFC' },
    MX_RESICO_PM: { label: 'México - RESICO a Persona Moral', taxName: 'IVA', taxPct: 16, whName: 'Ret. ISR', whPct: 1.25, currency: 'MXN', idLabel: 'RFC' },
    CO_GENERAL: { label: 'Colombia - General', taxName: 'IVA', taxPct: 19, whName: 'ReteFuente', whPct: 0, currency: 'COP', idLabel: 'NIT' },
    CO_RETEFUENTE_11: { label: 'Colombia - Honorarios (ReteFuente 11%)', taxName: 'IVA', taxPct: 19, whName: 'ReteFuente', whPct: 11, currency: 'COP', idLabel: 'NIT' },
    AR_GENERAL: { label: 'Argentina - Resp. Inscripto', taxName: 'IVA', taxPct: 21, whName: 'Retención', whPct: 0, currency: 'ARS', idLabel: 'CUIT' },
    CL_GENERAL: { label: 'Chile - Afecto IVA', taxName: 'IVA', taxPct: 19, whName: 'Retención', whPct: 0, currency: 'CLP', idLabel: 'RUT' },
    PE_GENERAL: { label: 'Perú - General IGV', taxName: 'IGV', taxPct: 18, whName: 'Retención', whPct: 0, currency: 'PEN', idLabel: 'RUC' },
    INTL_EXPORT: { label: 'Exportación / B2B Exento', taxName: 'Impuesto', taxPct: 0, whName: 'Retención', whPct: 0, currency: 'USD', idLabel: 'Tax ID' }
  };

  var CURRENCY_META = {
    EUR: { symbol: 'EUR ', suffix: ' EUR', decimals: 2, thousands: '.', decimal: ',' },
    USD: { symbol: '$', suffix: ' USD', decimals: 2, thousands: ',', decimal: '.' },
    MXN: { symbol: 'MX$', suffix: ' MXN', decimals: 2, thousands: ',', decimal: '.' },
    COP: { symbol: 'COP $', suffix: '', decimals: 0, thousands: '.', decimal: ',' },
    ARS: { symbol: 'ARS $', suffix: '', decimals: 2, thousands: '.', decimal: ',' },
    CLP: { symbol: 'CLP $', suffix: '', decimals: 0, thousands: '.', decimal: ',' },
    PEN: { symbol: 'S/', suffix: ' PEN', decimals: 2, thousands: ',', decimal: '.' }
  };

  function round2(value) {
    var num = Number(value);
    if (!isFinite(num)) return 0;
    return Math.round((num + Number.EPSILON) * 100) / 100;
  }

  function getFiscalPreset(code) {
    var key = String(code || 'INTL_EXPORT').trim().toUpperCase();
    return FISCAL_PRESETS[key] || FISCAL_PRESETS.INTL_EXPORT;
  }

  function calculateFiscalBreakdown(baseAmount, regimeCode, overrideTaxPct, overrideWhPct) {
    var normalized = String(regimeCode || '').trim().toUpperCase();
    var preset = getFiscalPreset(normalized);
    var base = round2(baseAmount);
    var taxPct = (overrideTaxPct !== undefined && overrideTaxPct !== '' && overrideTaxPct !== null && isFinite(Number(overrideTaxPct)))
      ? Number(overrideTaxPct)
      : preset.taxPct;
    var whPct = (overrideWhPct !== undefined && overrideWhPct !== '' && overrideWhPct !== null && isFinite(Number(overrideWhPct)))
      ? Number(overrideWhPct)
      : preset.whPct;
    var taxAmount = round2(base * taxPct / 100);
    var whAmount = round2(base * whPct / 100);
    var total = round2(base + taxAmount - whAmount);

    return {
      regime: FISCAL_PRESETS[normalized] ? normalized : 'INTL_EXPORT',
      label: preset.label,
      taxName: preset.taxName,
      taxPct: taxPct,
      taxAmount: taxAmount,
      whName: preset.whName,
      whPct: whPct,
      whAmount: whAmount,
      base: base,
      total: total,
      defaultCurrency: preset.currency,
      idLabel: preset.idLabel
    };
  }

  function formatCurrencyES(amount, currencyCode) {
    var code = String(currencyCode || 'EUR').trim().toUpperCase();
    var meta = CURRENCY_META[code] || { symbol: '', suffix: ' ' + code, decimals: 2, thousands: ',', decimal: '.' };
    var num = Number(amount);
    if (!isFinite(num)) num = 0;
    var neg = num < 0;
    var abs = Math.abs(num);
    var fixed = abs.toFixed(meta.decimals);
    var parts = fixed.split('.');
    var intPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, meta.thousands);
    var body = meta.decimals > 0 ? (intPart + meta.decimal + parts[1]) : intPart;
    var prefix = neg ? '-' : '';
    if (code === 'EUR') {
      return prefix + body + ' €';
    }
    return prefix + meta.symbol + body + meta.suffix;
  }

  function sanitizePhoneForWhatsApp(phone) {
    var digits = String(phone || '').replace(/[^\d]/g, '');
    if (digits.indexOf('00') === 0 && digits.length > 10) {
      digits = digits.slice(2);
    }
    return digits.length >= 8 ? digits : '';
  }

  function buildWhatsAppUrl(phone, message) {
    var clean = sanitizePhoneForWhatsApp(phone);
    if (!clean) return '';
    var text = encodeURIComponent(String(message || '').trim());
    return 'https://wa.me/' + clean + (text ? '?text=' + text : '');
  }

  function shouldDispatchSafely(sendMode, sentToday, maxPerRun, lastSentIso, todayIso) {
    var mode = String(sendMode || 'BORRADOR').trim().toUpperCase();
    if (['SIMULACION', 'BORRADOR', 'ENVIAR'].indexOf(mode) === -1) {
      mode = 'BORRADOR';
    }
    var limit = Math.max(1, Number(maxPerRun) || 20);
    if (lastSentIso && todayIso && String(lastSentIso).slice(0, 10) === String(todayIso).slice(0, 10)) {
      return { allowed: false, mode: mode, reason: 'duplicate_same_day' };
    }
    if (Number(sentToday || 0) >= limit) {
      return { allowed: false, mode: mode, reason: 'batch_limit_reached' };
    }
    return { allowed: true, mode: mode, reason: 'ok' };
  }

  var api = {
    VERSION: '1.0.0',
    FISCAL_PRESETS: FISCAL_PRESETS,
    CURRENCY_META: CURRENCY_META,
    round2: round2,
    getFiscalPreset: getFiscalPreset,
    calculateFiscalBreakdown: calculateFiscalBreakdown,
    formatCurrencyES: formatCurrencyES,
    sanitizePhoneForWhatsApp: sanitizePhoneForWhatsApp,
    buildWhatsAppUrl: buildWhatsAppUrl,
    shouldDispatchSafely: shouldDispatchSafely
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else if (root) {
    root.AgenciaOpsFiscal = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
