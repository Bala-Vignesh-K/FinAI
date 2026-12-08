const FALLBACK_CURRENCY_CODES = `AED AFN ALL AMD ANG AOA ARS AUD AWG AZN BAM BBD BDT BGN BHD BIF BMD BND BOB BRL BSD BTN BWP BYN BZD CAD CDF CHF CLP CNY COP CRC CUC CUP CVE CZK DJF DKK DOP DZD EGP ERN ETB EUR FJD FKP GBP GEL GHS GIP GMD GNF GTQ GYD HKD HNL HRK HTG HUF IDR ILS INR IQD IRR ISK JMD JOD JPY KES KGS KHR KMF KPW KRW KWD KYD KZT LAK LBP LKR LRD LSL LYD MAD MDL MGA MKD MMK MNT MOP MRU MUR MVR MWK MXN MYR MZN NAD NGN NIO NOK NPR NZD OMR PAB PEN PGK PHP PKR PLN PYG QAR RON RSD RUB RWF SAR SBD SCR SDG SEK SGD SHP SLE SLL SOS SRD SSP STN SVC SYP SZL THB TJS TMT TND TOP TRY TTD TWD TZS UAH UGX USD UYU UZS VES VND VUV WST XAF XCD XCG XDR XOF XPF XSU YER ZAR ZMW ZWG ZWL`.split(" ")

type CurrencyIntl = typeof Intl & {
  supportedValuesOf?: (key: "currency") => string[]
}

const currencyIntl = Intl as CurrencyIntl
const currencyCodes = currencyIntl.supportedValuesOf?.("currency") ?? FALLBACK_CURRENCY_CODES
const currencyNames = new Intl.DisplayNames(["en"], { type: "currency" })

export const CURRENCY_OPTIONS = currencyCodes.map((code) => {
  const symbol = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: code,
    currencyDisplay: "symbol",
  })
    .formatToParts(0)
    .find((part) => part.type === "currency")?.value ?? code

  return {
    code,
    name: currencyNames.of(code) ?? code,
    symbol,
  }
})

export function getCurrencySymbol(currency: string) {
  return CURRENCY_OPTIONS.find((option) => option.code === currency)?.symbol ?? currency
}

export function formatCurrencyAmount(amount: number, currency = "INR", locale = "en-IN") {
  const normalizedCurrency = CURRENCY_OPTIONS.some((option) => option.code === currency) ? currency : "INR"

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: normalizedCurrency,
  }).format(amount)
}

export function getCurrencyFractionDigits(currency: string) {
  const normalizedCurrency = CURRENCY_OPTIONS.some((option) => option.code === currency) ? currency : "INR"

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: normalizedCurrency,
  }).resolvedOptions().maximumFractionDigits ?? 2
}
