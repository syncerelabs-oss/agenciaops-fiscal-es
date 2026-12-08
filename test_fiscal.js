'use strict';

const assert = require('assert');
const fiscal = require('./agenciaops_fiscal');

const expectedCodes = [
  'ES_GENERAL', 'ES_AUTONOMO_15', 'ES_AUTONOMO_7',
  'MX_GENERAL', 'MX_RESICO_PM',
  'CO_GENERAL', 'CO_RETEFUENTE_11',
  'AR_GENERAL', 'CL_GENERAL', 'PE_GENERAL', 'INTL_EXPORT'
];

assert.strictEqual(Object.keys(fiscal.FISCAL_PRESETS).length, 11, 'Debe incluir exactamente 11 presets');
for (const code of expectedCodes) {
  assert.ok(fiscal.FISCAL_PRESETS[code], 'Falta preset ' + code);
}

// Casos verificados de referencia ES / MX / CO
const es15 = fiscal.calculateFiscalBreakdown(1000, 'ES_AUTONOMO_15');
assert.strictEqual(es15.taxAmount, 210);
assert.strictEqual(es15.whAmount, 150);
assert.strictEqual(es15.total, 1060);
assert.strictEqual(fiscal.formatCurrencyES(es15.total, 'EUR'), '1.060,00 €');

const es7 = fiscal.calculateFiscalBreakdown(2500, 'ES_AUTONOMO_7');
assert.strictEqual(es7.taxAmount, 525);
assert.strictEqual(es7.whAmount, 175);
assert.strictEqual(es7.total, 2850);

const mxResico = fiscal.calculateFiscalBreakdown(20000, 'MX_RESICO_PM');
assert.strictEqual(mxResico.taxAmount, 3200);
assert.strictEqual(mxResico.whAmount, 250);
assert.strictEqual(mxResico.total, 22950);
assert.strictEqual(fiscal.formatCurrencyES(mxResico.total, 'MXN'), 'MX$22,950.00 MXN');

const coHon = fiscal.calculateFiscalBreakdown(5000000, 'CO_RETEFUENTE_11');
assert.strictEqual(coHon.taxAmount, 950000);
assert.strictEqual(coHon.whAmount, 550000);
assert.strictEqual(coHon.total, 5400000);
assert.strictEqual(fiscal.formatCurrencyES(coHon.total, 'COP'), 'COP $5.400.000');

const pe = fiscal.calculateFiscalBreakdown(1500, 'PE_GENERAL');
assert.strictEqual(pe.taxName, 'IGV');
assert.strictEqual(pe.taxAmount, 270);
assert.strictEqual(pe.total, 1770);
assert.strictEqual(fiscal.formatCurrencyES(pe.total, 'PEN'), 'S/1,770.00 PEN');

// Sobrescritura manual (p. ej. IGIC Canarias 7%)
const custom = fiscal.calculateFiscalBreakdown(1000, 'ES_GENERAL', 7, 0);
assert.strictEqual(custom.taxAmount, 70);
assert.strictEqual(custom.total, 1070);

// Fallback seguro a INTL_EXPORT
const fallback = fiscal.calculateFiscalBreakdown(3200, 'CODIGO_DESCONOCIDO');
assert.strictEqual(fallback.regime, 'INTL_EXPORT');
assert.strictEqual(fallback.total, 3200);

// WhatsApp y guardia anti-duplicado
assert.strictEqual(
  fiscal.buildWhatsAppUrl('+34 600-123-456', 'Hola, recordatorio factura FAC-001'),
  'https://wa.me/34600123456?text=Hola%2C%20recordatorio%20factura%20FAC-001'
);
assert.strictEqual(fiscal.sanitizePhoneForWhatsApp('0052 55 1234 5678'), '525512345678');
assert.strictEqual(fiscal.shouldDispatchSafely('BORRADOR', 0, 20, '2026-12-08', '2026-12-08').allowed, false);
assert.strictEqual(fiscal.shouldDispatchSafely('DESCONOCIDO', 0, 20, '2026-12-07', '2026-12-08').mode, 'BORRADOR');
assert.strictEqual(fiscal.shouldDispatchSafely('ENVIAR', 20, 20, '2026-12-07', '2026-12-08').reason, 'batch_limit_reached');

console.log('OK: 11 presets y pruebas de formato/WhatsApp/seguridad verificados.');
