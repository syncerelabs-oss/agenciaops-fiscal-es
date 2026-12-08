'use strict';

const fiscal = require('./agenciaops_fiscal');

const casos = [
  { cliente: 'Estudio Norte SL', base: 3200, regimen: 'ES_AUTONOMO_15' },
  { cliente: 'Grupo Reforma SA de CV', base: 45000, regimen: 'MX_RESICO_PM' },
  { cliente: 'Andes Digital SAS', base: 8500000, regimen: 'CO_RETEFUENTE_11' },
  { cliente: 'Lima Retail SAC', base: 6400, regimen: 'PE_GENERAL' },
  { cliente: 'SaaS Export LLC', base: 2400, regimen: 'INTL_EXPORT' }
];

console.log('=== Desglose fiscal ES/LatAm ===');
for (const c of casos) {
  const r = fiscal.calculateFiscalBreakdown(c.base, c.regimen);
  const baseFmt = fiscal.formatCurrencyES(r.base, r.defaultCurrency);
  const taxFmt = fiscal.formatCurrencyES(r.taxAmount, r.defaultCurrency);
  const whFmt = fiscal.formatCurrencyES(r.whAmount, r.defaultCurrency);
  const totalFmt = fiscal.formatCurrencyES(r.total, r.defaultCurrency);
  console.log(
    `${c.cliente} [${r.regime}]: base ${baseFmt} + ${r.taxName} ${r.taxPct}% (${taxFmt})` +
    (r.whPct > 0 ? ` - ${r.whName} ${r.whPct}% (${whFmt})` : '') +
    ` = neto ${totalFmt} (ID: ${r.idLabel})`
  );
}

console.log('\n=== Enlace WhatsApp sanitizado ===');
console.log(
  fiscal.buildWhatsAppUrl(
    '+34 612-345-678',
    'Hola Marta, te compartimos el recordatorio de la factura FAC-2026-014.'
  )
);

console.log('\n=== Guardia anti-duplicado y tope diario ===');
console.log('Primer envio:', fiscal.shouldDispatchSafely('BORRADOR', 3, 20, '2026-12-07', '2026-12-08'));
console.log('Mismo dia:', fiscal.shouldDispatchSafely('ENVIAR', 3, 20, '2026-12-08', '2026-12-08'));
console.log('Tope alcanzado:', fiscal.shouldDispatchSafely('ENVIAR', 20, 20, '2026-12-01', '2026-12-08'));
