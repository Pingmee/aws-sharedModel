import { describe, expect, it } from '@jest/globals'
import { Plans, PlanType } from './Model.js'
import {
  CHECKOUT_ADDON_PRICES,
  CHECKOUT_VAT_MULTIPLIER,
  PLAN_CHECKOUT_ADDONS,
  computeCheckoutQuote,
  isCheckoutQuoteError,
} from './plan-checkout-quote.js'

function expectQuote(result: ReturnType<typeof computeCheckoutQuote>) {
  expect(isCheckoutQuoteError(result)).toBe(false)
  if (isCheckoutQuoteError(result)) {
    throw new Error(result.error)
  }
  return result
}

describe('computeCheckoutQuote extra-agent pricing', () => {
  const plan = PlanType.expended
  const cfg = PLAN_CHECKOUT_ADDONS[ plan ]
  const extraAgents = 2
  const agents = cfg.includedAgents + extraAgents
  const addonsMonthly = extraAgents * CHECKOUT_ADDON_PRICES.extraAgentPerMonth

  it('charges extra agents at the monthly addon rate on a monthly quote', () => {
    const quote = expectQuote(computeCheckoutQuote({
      plan,
      isPaymentYearly: false,
      agents,
    }))

    const priceExVat = Plans[ plan ].monthlyPrice + addonsMonthly

    expect(quote.extraAgents).toBe(extraAgents)
    expect(quote.agents).toBe(agents)
    expect(quote.isPaymentYearly).toBe(false)
    expect(quote.priceExVat).toBe(priceExVat)
    expect(quote.priceIncVat).toBe(Math.round(priceExVat * CHECKOUT_VAT_MULTIPLIER * 100) / 100)
    expect(quote.description).toBe(`תוכנית ${ Plans[ plan ].name } | חודשי | +${ extraAgents } סוכנים`)
  })

  it('charges extra agents for 11 months on a yearly quote, matching the 1-month-free plan discount', () => {
    const quote = expectQuote(computeCheckoutQuote({
      plan,
      isPaymentYearly: true,
      agents,
    }))

    const priceExVat = Plans[ plan ].yearlyPrice + addonsMonthly * 11

    expect(quote.extraAgents).toBe(extraAgents)
    expect(quote.agents).toBe(agents)
    expect(quote.isPaymentYearly).toBe(true)
    expect(quote.priceExVat).toBe(priceExVat)
    expect(quote.priceExVat).toBe(Plans[ plan ].monthlyPrice * 11 + addonsMonthly * 11)
    expect(quote.priceIncVat).toBe(Math.round(priceExVat * CHECKOUT_VAT_MULTIPLIER * 100) / 100)
    expect(quote.description).toBe(`תוכנית ${ Plans[ plan ].name } | שנתי | +${ extraAgents } סוכנים`)
  })
})
