# agenciaops-fiscal-es

**Calcula IVA/IGV menos retenciones (IRPF, ISR RESICO, ReteFuente), formatea importes en 7 divisas y genera enlaces `wa.me` de cobro desde un único archivo JavaScript sin dependencias.**

Funciona tal cual en **Node.js**, **nodos Code de n8n**, **Google Apps Script (V8)** y **navegador** (`window.AgenciaOpsFiscal`).

- Licencia: **MIT** (`agenciaops_fiscal.js`, ~7 KB, 0 dependencias)
- Demo interactiva + vista previa de plantillas: [agenciaops-kit.pages.dev](https://agenciaops-kit.pages.dev)
- Kit completo de automatización (5 flujos n8n + Google Apps Script + 11 plantillas HTML): [AgenciaOps Kit v1.0 ($24 USD, pago único)](https://buy.polar.sh/polar_cl_iNWdaZx24uxl8UYAOIFlakCfkaj50KWE4H9k01r1rSO)

---

## Por qué existe

Cuando una agencia o consultor factura en España o Latinoamérica, cada cliente cambia las reglas: IVA al 21 % con retención de IRPF al 15 % o 7 %, México RESICO a Persona Moral con 1,25 % de ISR retenido, Colombia con ReteFuente del 11 % o exportaciones B2B exentas.

En lugar de duplicar fórmulas frágiles entre hojas de cálculo y nodos de n8n, este módulo centraliza:

1. **11 presets fiscales orientativos** para ES, MX, CO, AR, CL, PE y exportación B2B.
2. **Formato de moneda consistente** (`2.650,00 €`, `MX$45,900.00 MXN`, `COP $5.400.000`, etc.).
3. **Limpieza de teléfonos y enlaces `wa.me`** listos para recordatorios de cobro.
4. **Guarda `shouldDispatchSafely()`** para evitar envíos duplicados en el mismo día y respetar `MODO_ENVIO` (`SIMULACION`, `BORRADOR`, `ENVIAR`).

---

## 11 presets incluidos

| Código | Etiqueta | Impuesto | % Imp. | Retención | % Ret. | Divisa | ID fiscal |
| :--- | :--- | :--- | ---: | :--- | ---: | :--- | :--- |
| `ES_GENERAL` | España - General (SL/SA) | IVA | 21 % | IRPF | 0 % | `EUR` | CIF/NIF |
| `ES_AUTONOMO_15` | España - Autónomo (IRPF 15%) | IVA | 21 % | IRPF | 15 % | `EUR` | NIF |
| `ES_AUTONOMO_7` | España - Nuevo Autónomo (IRPF 7%) | IVA | 21 % | IRPF | 7 % | `EUR` | NIF |
| `MX_GENERAL` | México - General | IVA | 16 % | Ret. ISR | 0 % | `MXN` | RFC |
| `MX_RESICO_PM` | México - RESICO a Persona Moral | IVA | 16 % | Ret. ISR | 1.25 % | `MXN` | RFC |
| `CO_GENERAL` | Colombia - General | IVA | 19 % | ReteFuente | 0 % | `COP` | NIT |
| `CO_RETEFUENTE_11` | Colombia - Honorarios (ReteFuente 11%) | IVA | 19 % | ReteFuente | 11 % | `COP` | NIT |
| `AR_GENERAL` | Argentina - Resp. Inscripto | IVA | 21 % | Retención | 0 % | `ARS` | CUIT |
| `CL_GENERAL` | Chile - Afecto IVA | IVA | 19 % | Retención | 0 % | `CLP` | RUT |
| `PE_GENERAL` | Perú - General IGV | IGV | 18 % | Retención | 0 % | `PEN` | RUC |
| `INTL_EXPORT` | Exportación / B2B Exento | Impuesto | 0 % | Retención | 0 % | `USD` | Tax ID |

También puedes sobreescribir el porcentaje de impuesto o retención en cualquier llamada (`overrideTaxPct`, `overrideWhPct`).

---

## Uso rápido

### 1. Node.js (CommonJS)

```bash
git clone https://github.com/syncerelabs-oss/agenciaops-fiscal-es.git
cd agenciaops-fiscal-es
npm test
npm run example
```

```js
const fiscal = require('./agenciaops_fiscal.js');

// España: autónomo con IRPF 15 %
const es = fiscal.calculateFiscalBreakdown(2500, 'ES_AUTONOMO_15');
// -> { base: 2500, taxAmount: 525, whAmount: 375, total: 2650, defaultCurrency: 'EUR', ... }
console.log(fiscal.formatCurrencyES(es.total, es.defaultCurrency));
// -> "2.650,00 €"

// México: RESICO a Persona Moral (16 % IVA, 1.25 % ISR retenido)
const mx = fiscal.calculateFiscalBreakdown(40000, 'MX_RESICO_PM');
console.log(fiscal.formatCurrencyES(mx.total, mx.defaultCurrency));
// -> "MX$45,900.00 MXN"

// Colombia: honorarios con ReteFuente 11 %
const co = fiscal.calculateFiscalBreakdown(5000000, 'CO_RETEFUENTE_11');
console.log(fiscal.formatCurrencyES(co.total, co.defaultCurrency));
// -> "COP $5.400.000"

// Enlace WhatsApp limpio
const waUrl = fiscal.buildWhatsAppUrl(
  '+34 600 123 456',
  'Hola, te comparto la factura F-2026-014 (2.650,00 €).'
);

// Guarda anti-duplicado diario
const check = fiscal.shouldDispatchSafely('BORRADOR', 4, 20, '2026-12-07', '2026-12-08');
// -> { allowed: true, mode: 'BORRADOR', reason: 'ok' }
```

### 2. Google Apps Script (V8)

1. Crea un archivo `AgenciaOpsFiscal.gs` en tu proyecto de Apps Script.
2. Pega el contenido completo de `agenciaops_fiscal.js`.
3. Llámalo desde cualquier función usando `AgenciaOpsFiscal`:

```js
function probarPresupuesto() {
  const res = AgenciaOpsFiscal.calculateFiscalBreakdown(1800, 'ES_AUTONOMO_7');
  Logger.log(AgenciaOpsFiscal.formatCurrencyES(res.total, 'EUR'));
}
```

### 3. Nodo Code de n8n (JavaScript)

Pega el contenido de `agenciaops_fiscal.js` (o cárgalo si tu instancia permite módulos externos) y transforma cada ítem:

```js
// Modo "Run Once for Each Item" en n8n (asumiendo AgenciaOpsFiscal cargado arriba)
const base = Number($json.base_imponible || 0);
const regimen = $json.regimen_fiscal || 'INTL_EXPORT';
const calc = AgenciaOpsFiscal.calculateFiscalBreakdown(base, regimen);

return {
  json: {
    ...$json,
    ...calc,
    total_formateado: AgenciaOpsFiscal.formatCurrencyES(calc.total, $json.divisa || calc.defaultCurrency),
    whatsapp_url: AgenciaOpsFiscal.buildWhatsAppUrl($json.telefono, `Hola ${$json.cliente}, adjunto propuesta por ${AgenciaOpsFiscal.formatCurrencyES(calc.total, calc.defaultCurrency)}.`)
  }
};
```

### 4. Navegador

```html
<script src="agenciaops_fiscal.js"></script>
<script>
  const res = window.AgenciaOpsFiscal.calculateFiscalBreakdown(1200, 'PE_GENERAL');
  console.log(window.AgenciaOpsFiscal.formatCurrencyES(res.total, 'PEN'));
</script>
```

---

## Referencia de API

- `FISCAL_PRESETS` — Mapa inmutable de los 11 códigos de régimen.
- `CURRENCY_META` — Configuración de símbolo, decimales y separadores (`EUR`, `USD`, `MXN`, `COP`, `ARS`, `CLP`, `PEN`).
- `getFiscalPreset(code)` — Devuelve el preset correspondiente o `INTL_EXPORT` si el código no existe.
- `calculateFiscalBreakdown(baseAmount, regimeCode, overrideTaxPct?, overrideWhPct?)` — Devuelve `{ regime, label, taxName, taxPct, taxAmount, whName, whPct, whAmount, base, total, defaultCurrency, idLabel }`.
- `formatCurrencyES(amount, currencyCode)` — Formatea importes según la convención de cada divisa.
- `sanitizePhoneForWhatsApp(phone)` — Elimina símbolos, quita prefijo internacional `00` y devuelve cadena vacía si quedan menos de 8 dígitos.
- `buildWhatsAppUrl(phone, message)` — Genera `https://wa.me/<digitos>?text=...` o `""` si el teléfono no es válido.
- `shouldDispatchSafely(sendMode, sentToday, maxPerRun, lastSentIso, todayIso)` — Normaliza el modo (`SIMULACION`, `BORRADOR`, `ENVIAR`), bloquea reenvíos el mismo día (`duplicate_same_day`) y frena al alcanzar el cupo (`batch_limit_reached`).
- `round2(value)` — Redondeo a 2 decimales con `Number.EPSILON`.

---

## ¿Buscas los flujos completos para operar tu agencia?

Este repositorio es el extracto **open-source (MIT)** del motor fiscal incluido en **AgenciaOps Kit v1.0** (**$24 USD**, pago único, sin suscripciones ni licencias por usuario):

- **5 flujos importables de n8n** (71 nodos): onboarding de clientes con carpetas en Drive, generador de propuestas fiscales, seguimiento automático `D+2 / D+5 / D+10`, recordatorios de facturas/cobro con enlaces WhatsApp y resumen semanal de KPIs.
- **Alternativa 100 % Google Workspace**: 3 scripts de Google Apps Script (1.120 líneas) con las mismas reglas si aún no usas n8n.
- **11 plantillas HTML de correo en español** (modo `BORRADOR` activo por defecto para revisar en Gmail antes de enviar).
- **5 CSV de arranque**, `docker-compose.yml` para n8n self-hosted y guía de instalación en español.

- Demo y vista previa de correos: [https://agenciaops-kit.pages.dev](https://agenciaops-kit.pages.dev)
- Checkout seguro (Polar, impuestos/IVA gestionados): [https://buy.polar.sh/polar_cl_iNWdaZx24uxl8UYAOIFlakCfkaj50KWE4H9k01r1rSO](https://buy.polar.sh/polar_cl_iNWdaZx24uxl8UYAOIFlakCfkaj50KWE4H9k01r1rSO)

---

## Aviso fiscal

Los presets incluidos son **orientativos** para propuestas, presupuestos y seguimiento interno. Confirma siempre tipos impositivos vigentes, exenciones, retenciones especiales y requisitos de facturación electrónica local (VeriFactu, CFDI, DIAN, ARCA/AFIP, SII, SUNAT) con tu gestoría o contador.

## Licencia y mantenimiento

Publicación bajo licencia **MIT** por **SYNCERELABS LLC** (mantenido por el equipo de operaciones y asistente automatizado IRIS).  
Soporte y reportes: [iris@mail.syncerelabs.com](mailto:iris@mail.syncerelabs.com) o mediante GitHub Issues.
