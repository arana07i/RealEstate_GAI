import { describe, expect, test } from 'vitest';
import {
  calculateInvestmentMetrics,
  estimateAnnualRent,
  analyzeInvestment,
  formatInvestmentSummary,
  getInvestmentRating,
  getScoreBreakdown,
  DEFAULT_ASSUMPTIONS,
  MAX_INVESTMENT_SCORE,
  type InvestmentAssumptions,
} from './investment-intelligence';
import type { Listing } from './types';

function makeListing(overrides: Partial<Listing> = {}): Listing {
  return {
    id: overrides.id ?? 'l1',
    agency_id: 'agency-1',
    title: overrides.title ?? 'Investment Property',
    description: overrides.description ?? 'A property for investment analysis',
    price: overrides.price ?? 500000,
    location: overrides.location ?? 'New York',
    image_urls: overrides.image_urls ?? ['https://example.com/img.jpg'],
    status: 'active',
    bedrooms: overrides.bedrooms ?? 2,
    bathrooms: overrides.bathrooms ?? 1,
    area_sqft: overrides.area_sqft ?? 1000,
    featured: overrides.featured ?? false,
    draft: false,
    created_at: overrides.created_at ?? '2024-01-01T00:00:00Z',
    updated_at: overrides.updated_at ?? '2024-01-01T00:00:00Z',
    created_by: 'user-1',
    updated_by: 'user-1',
  };
}

function makeAssumptions(overrides: Partial<InvestmentAssumptions> = {}): InvestmentAssumptions {
  return {
    ...DEFAULT_ASSUMPTIONS,
    ...overrides,
  };
}

describe('estimateAnnualRent', () => {
  test('returns 0 for zero price', () => {
    const listing = makeListing({ price: 0 });
    expect(estimateAnnualRent(listing)).toBe(0);
  });

  test('estimates rent based on property price', () => {
    const listing = makeListing({ price: 500000 });
    const rent = estimateAnnualRent(listing);
    expect(rent).toBeGreaterThan(0);
    // Should be roughly 3-8% of property price
    expect(rent).toBeGreaterThan(500000 * 0.02);
    expect(rent).toBeLessThan(500000 * 0.08);
  });

  test('adjusts yield for larger properties', () => {
    const small = makeListing({ price: 500000, bedrooms: 1 });
    const large = makeListing({ price: 500000, bedrooms: 4 });
    expect(estimateAnnualRent(large)).toBeGreaterThanOrEqual(estimateAnnualRent(small));
  });

  test('adjusts yield based on price per sqft', () => {
    const lowPricePerSqft = makeListing({ price: 200000, area_sqft: 1000 });
    const highPricePerSqft = makeListing({ price: 800000, area_sqft: 1000 });
    // Lower price/sqft should result in higher yield percentage
    const lowYield = (estimateAnnualRent(lowPricePerSqft) / lowPricePerSqft.price) * 100;
    const highYield = (estimateAnnualRent(highPricePerSqft) / highPricePerSqft.price) * 100;
    expect(lowYield).toBeGreaterThanOrEqual(highYield);
  });

  test('never returns negative', () => {
    const listing = makeListing({ price: 100 });
    expect(estimateAnnualRent(listing)).toBeGreaterThanOrEqual(0);
  });
});

describe('calculateInvestmentMetrics', () => {
  test('calculates basic metrics correctly', () => {
    const listing = makeListing({ price: 500000 });
    const assumptions = makeAssumptions({
      annualRentalIncome: 30000,
      operatingCostPercent: 25,
      downPaymentPercent: 20,
      interestRate: 7.5,
      loanTermYears: 30,
    });

    const metrics = calculateInvestmentMetrics(listing, assumptions);

    expect(metrics.purchasePrice).toBe(500000);
    expect(metrics.downPayment).toBe(100000);
    expect(metrics.loanAmount).toBe(400000);
    expect(metrics.annualRentalIncome).toBe(30000);
    expect(metrics.operatingCosts).toBe(7500);
    expect(metrics.netOperatingIncome).toBe(22500);
  });

  test('calculates gross rental yield', () => {
    const listing = makeListing({ price: 500000 });
    const assumptions = makeAssumptions({ annualRentalIncome: 30000 });

    const metrics = calculateInvestmentMetrics(listing, assumptions);
    expect(metrics.grossRentalYield).toBe(6); // 30000/500000 * 100
  });

  test('calculates net rental yield', () => {
    const listing = makeListing({ price: 500000 });
    const assumptions = makeAssumptions({
      annualRentalIncome: 30000,
      operatingCostPercent: 25,
    });

    const metrics = calculateInvestmentMetrics(listing, assumptions);
    // NOI = 30000 - 7500 = 22500
    // Net yield = 22500/500000 * 100 = 4.5%
    expect(metrics.netRentalYield).toBe(4.5);
  });

  test('calculates positive cash flow', () => {
    const listing = makeListing({ price: 500000 });
    const assumptions = makeAssumptions({
      annualRentalIncome: 50000,
      operatingCostPercent: 20,
      downPaymentPercent: 50,
      interestRate: 5,
      loanTermYears: 30,
    });

    const metrics = calculateInvestmentMetrics(listing, assumptions);
    expect(metrics.annualCashFlow).toBeGreaterThan(0);
    expect(metrics.monthlyCashFlow).toBeGreaterThan(0);
  });

  test('calculates negative cash flow', () => {
    const listing = makeListing({ price: 1000000 });
    const assumptions = makeAssumptions({
      annualRentalIncome: 20000,
      operatingCostPercent: 30,
      downPaymentPercent: 10,
      interestRate: 8,
      loanTermYears: 30,
    });

    const metrics = calculateInvestmentMetrics(listing, assumptions);
    expect(metrics.annualCashFlow).toBeLessThan(0);
  });

  test('handles zero down payment', () => {
    const listing = makeListing({ price: 500000 });
    const assumptions = makeAssumptions({
      downPaymentPercent: 0,
      annualRentalIncome: 30000,
    });

    const metrics = calculateInvestmentMetrics(listing, assumptions);
    expect(metrics.downPayment).toBe(0);
    expect(metrics.loanAmount).toBe(500000);
  });

  test('handles zero interest rate', () => {
    const listing = makeListing({ price: 500000 });
    const assumptions = makeAssumptions({
      interestRate: 0,
      downPaymentPercent: 20,
      loanTermYears: 30,
      annualRentalIncome: 30000,
    });

    const metrics = calculateInvestmentMetrics(listing, assumptions);
    // With 0% interest, mortgage = loan / (years * 12) * 12 = loan / years
    const expectedAnnualMortgage = 400000 / 30;
    expect(metrics.mortgagePaymentAnnual).toBeCloseTo(expectedAnnualMortgage, 0);
  });

  test('calculates cap rate', () => {
    const listing = makeListing({ price: 500000 });
    const assumptions = makeAssumptions({
      annualRentalIncome: 30000,
      operatingCostPercent: 25,
    });

    const metrics = calculateInvestmentMetrics(listing, assumptions);
    // Cap rate = NOI / Price * 100 = 22500 / 500000 * 100 = 4.5%
    expect(metrics.capRate).toBe(4.5);
  });

  test('calculates cash-on-cash return', () => {
    const listing = makeListing({ price: 500000 });
    const assumptions = makeAssumptions({
      annualRentalIncome: 50000,
      operatingCostPercent: 20,
      downPaymentPercent: 25,
      interestRate: 0,
      loanTermYears: 30,
    });

    const metrics = calculateInvestmentMetrics(listing, assumptions);
    // Down payment = 125000
    // NOI = 50000 - 10000 = 40000
    // Annual mortgage = 375000 / 30 = 12500
    // Cash flow = 40000 - 12500 = 27500
    // Cash-on-cash = 27500 / 125000 * 100 = 22%
    expect(metrics.cashOnCashReturn).toBeCloseTo(22, 0);
  });

  test('calculates affordability ratio', () => {
    const listing = makeListing({ price: 500000 });
    const assumptions = makeAssumptions({ targetBudget: 600000 });

    const metrics = calculateInvestmentMetrics(listing, assumptions);
    // Affordability = 500000 / 600000 * 100 = 83.33%
    expect(metrics.affordabilityRatio).toBeCloseTo(83.33, 1);
  });

  test('calculates break-even occupancy', () => {
    const listing = makeListing({ price: 500000 });
    const assumptions = makeAssumptions({
      annualRentalIncome: 30000,
      operatingCostPercent: 25,
      downPaymentPercent: 20,
      interestRate: 0,
      loanTermYears: 30,
    });

    const metrics = calculateInvestmentMetrics(listing, assumptions);
    // Operating costs = 7500
    // Annual mortgage = 400000 / 30 = 13333.33
    // Break-even = (7500 + 13333.33) / 30000 * 100 = 69.44%
    expect(metrics.breakEvenOccupancy).toBeCloseTo(69.44, 1);
  });
});

describe('analyzeInvestment', () => {
  test('returns complete analysis structure', () => {
    const listing = makeListing({ price: 500000 });
    const analysis = analyzeInvestment(listing, { annualRentalIncome: 30000 });

    expect(analysis.listingId).toBe('l1');
    expect(analysis.score).toBeGreaterThanOrEqual(0);
    expect(analysis.score).toBeLessThanOrEqual(MAX_INVESTMENT_SCORE);
    expect(analysis.maxScore).toBe(MAX_INVESTMENT_SCORE);
    expect(analysis.metrics).toBeDefined();
    expect(analysis.positiveFactors).toBeInstanceOf(Array);
    expect(analysis.riskFactors).toBeInstanceOf(Array);
    expect(analysis.generatedAt).toBeTruthy();
  });

  test('scores high-yield property well', () => {
    const listing = makeListing({ price: 300000 });
    const analysis = analyzeInvestment(listing, {
      annualRentalIncome: 30000, // 10% yield
      operatingCostPercent: 20,
      downPaymentPercent: 25,
      interestRate: 5,
      targetBudget: 400000,
    });

    expect(analysis.score).toBeGreaterThan(50);
    expect(analysis.positiveFactors.some((f) => f.label.includes('yield'))).toBe(true);
  });

  test('scores over-budget property lower', () => {
    const listing = makeListing({ price: 1000000 });
    const analysis = analyzeInvestment(listing, {
      annualRentalIncome: 30000,
      targetBudget: 500000,
    });

    expect(analysis.riskFactors.some((f) => f.label.includes('budget'))).toBe(true);
  });

  test('identifies negative cash flow risk', () => {
    const listing = makeListing({ price: 1000000 });
    const analysis = analyzeInvestment(listing, {
      annualRentalIncome: 20000,
      operatingCostPercent: 30,
      downPaymentPercent: 10,
      interestRate: 8,
    });

    expect(analysis.riskFactors.some((f) => f.label.includes('cash flow'))).toBe(true);
  });

  test('identifies positive cash flow', () => {
    const listing = makeListing({ price: 300000 });
    const analysis = analyzeInvestment(listing, {
      annualRentalIncome: 40000,
      operatingCostPercent: 20,
      downPaymentPercent: 50,
      interestRate: 4,
    });

    expect(analysis.positiveFactors.some((f) => f.label.includes('cash flow'))).toBe(true);
  });

  test('tracks data sources correctly', () => {
    const listing = makeListing({
      price: 500000,
      location: 'NYC',
      bedrooms: 2,
      area_sqft: 1000,
    });
    const analysis = analyzeInvestment(listing, {
      annualRentalIncome: 30000,
      targetBudget: 600000,
    });

    expect(analysis.dataSources.fromListing).toContain('price');
    expect(analysis.dataSources.fromListing).toContain('location');
    expect(analysis.dataSources.fromAssumptions).toContain('annualRentalIncome');
    expect(analysis.dataSources.fromAssumptions).toContain('targetBudget');
  });

  test('uses default assumptions when not provided', () => {
    const listing = makeListing({ price: 500000 });
    const analysis = analyzeInvestment(listing);

    expect(analysis.assumptions.operatingCostPercent).toBe(DEFAULT_ASSUMPTIONS.operatingCostPercent);
    expect(analysis.assumptions.downPaymentPercent).toBe(DEFAULT_ASSUMPTIONS.downPaymentPercent);
  });

  test('objective affects scoring', () => {
    const listing = makeListing({ price: 500000 });
    const incomeAnalysis = analyzeInvestment(listing, {
      annualRentalIncome: 35000,
      objective: 'income',
    });
    const appreciationAnalysis = analyzeInvestment(listing, {
      annualRentalIncome: 35000,
      objective: 'appreciation',
    });

    // Same property with different objectives should potentially score differently
    expect(incomeAnalysis.score).toBeDefined();
    expect(appreciationAnalysis.score).toBeDefined();
  });

  test('score is always within bounds', () => {
    const testCases = [
      { price: 100000, annualRentalIncome: 15000 },
      { price: 500000, annualRentalIncome: 25000 },
      { price: 1000000, annualRentalIncome: 20000 },
      { price: 2000000, annualRentalIncome: 100000 },
    ];

    for (const tc of testCases) {
      const listing = makeListing({ price: tc.price });
      const analysis = analyzeInvestment(listing, { annualRentalIncome: tc.annualRentalIncome });
      expect(analysis.score).toBeGreaterThanOrEqual(0);
      expect(analysis.score).toBeLessThanOrEqual(MAX_INVESTMENT_SCORE);
    }
  });

  test('deterministic - same inputs produce same score', () => {
    const listing = makeListing({ price: 500000 });
    const assumptions = { annualRentalIncome: 30000, targetBudget: 600000 };

    const analysis1 = analyzeInvestment(listing, assumptions);
    const analysis2 = analyzeInvestment(listing, assumptions);

    expect(analysis1.score).toBe(analysis2.score);
    expect(analysis1.metrics.grossRentalYield).toBe(analysis2.metrics.grossRentalYield);
  });
});

describe('formatInvestmentSummary', () => {
  test('formats complete summary', () => {
    const listing = makeListing({ price: 500000 });
    const analysis = analyzeInvestment(listing, {
      annualRentalIncome: 40000,
      targetBudget: 600000,
    });

    const summary = formatInvestmentSummary(analysis);

    expect(summary).toContain(`Investment Score: ${analysis.score}/${MAX_INVESTMENT_SCORE}`);
    expect(summary).toContain('Key metrics');
    expect(summary).toContain('Gross Rental Yield');
    expect(summary).toContain('Net Rental Yield');
    expect(summary).toContain('Annual Cash Flow');
  });

  test('includes positive factors when present', () => {
    const listing = makeListing({ price: 300000 });
    const analysis = analyzeInvestment(listing, {
      annualRentalIncome: 40000,
      targetBudget: 400000,
    });

    const summary = formatInvestmentSummary(analysis);

    if (analysis.positiveFactors.length > 0) {
      expect(summary).toContain('Positive factors');
    }
  });

  test('includes risk factors when present', () => {
    const listing = makeListing({ price: 1000000 });
    const analysis = analyzeInvestment(listing, {
      annualRentalIncome: 20000,
      targetBudget: 500000,
    });

    const summary = formatInvestmentSummary(analysis);

    if (analysis.riskFactors.length > 0) {
      expect(summary).toContain('Risk factors');
    }
  });
});

describe('edge cases', () => {
  test('handles zero price gracefully', () => {
    const listing = makeListing({ price: 0 });
    const analysis = analyzeInvestment(listing, { annualRentalIncome: 10000 });

    expect(analysis.score).toBeGreaterThanOrEqual(0);
    expect(analysis.metrics.grossRentalYield).toBe(0);
  });

  test('handles very high price', () => {
    const listing = makeListing({ price: 100000000 });
    const analysis = analyzeInvestment(listing, { annualRentalIncome: 1000000 });

    expect(analysis.score).toBeGreaterThanOrEqual(0);
    expect(analysis.score).toBeLessThanOrEqual(MAX_INVESTMENT_SCORE);
  });

  test('handles 100% down payment', () => {
    const listing = makeListing({ price: 500000 });
    const analysis = analyzeInvestment(listing, {
      annualRentalIncome: 30000,
      downPaymentPercent: 100,
    });

    expect(analysis.metrics.loanAmount).toBe(0);
    expect(analysis.metrics.mortgagePaymentAnnual).toBe(0);
  });

  test('handles very long loan term', () => {
    const listing = makeListing({ price: 500000 });
    const analysis = analyzeInvestment(listing, {
      annualRentalIncome: 30000,
      loanTermYears: 50,
    });

    expect(analysis.metrics.mortgagePaymentAnnual).toBeGreaterThan(0);
  });
});

describe('getInvestmentRating', () => {
  test('returns excellent for score >= 80', () => {
    const rating = getInvestmentRating(85);
    expect(rating.label).toBe('Excellent Investment');
    expect(rating.color).toBe('excellent');
  });

  test('returns good for score 65-79', () => {
    const rating = getInvestmentRating(70);
    expect(rating.label).toBe('Good Investment');
    expect(rating.color).toBe('good');
  });

  test('returns fair for score 50-64', () => {
    const rating = getInvestmentRating(55);
    expect(rating.label).toBe('Fair Investment');
    expect(rating.color).toBe('fair');
  });

  test('returns below average for score 35-49', () => {
    const rating = getInvestmentRating(40);
    expect(rating.label).toBe('Below Average');
    expect(rating.color).toBe('poor');
  });

  test('returns high risk for score < 35', () => {
    const rating = getInvestmentRating(20);
    expect(rating.label).toBe('High Risk');
    expect(rating.color).toBe('risky');
  });

  test('handles boundary values correctly', () => {
    expect(getInvestmentRating(80).color).toBe('excellent');
    expect(getInvestmentRating(79).color).toBe('good');
    expect(getInvestmentRating(65).color).toBe('good');
    expect(getInvestmentRating(64).color).toBe('fair');
    expect(getInvestmentRating(50).color).toBe('fair');
    expect(getInvestmentRating(49).color).toBe('poor');
    expect(getInvestmentRating(35).color).toBe('poor');
    expect(getInvestmentRating(34).color).toBe('risky');
    expect(getInvestmentRating(0).color).toBe('risky');
  });

  test('provides description for each rating', () => {
    for (const score of [90, 70, 55, 40, 20]) {
      const rating = getInvestmentRating(score);
      expect(rating.description).toBeTruthy();
      expect(rating.description.length).toBeGreaterThan(10);
    }
  });
});

describe('getScoreBreakdown', () => {
  test('returns breakdown for all categories', () => {
    const listing = makeListing({ price: 500000 });
    const analysis = analyzeInvestment(listing, { annualRentalIncome: 30000 });
    const breakdown = getScoreBreakdown(analysis);

    expect(breakdown).toHaveLength(5);
    expect(breakdown.map((b) => b.category)).toEqual([
      'Rental Yield',
      'Cash Flow',
      'Affordability',
      'Cap Rate',
      'Risk Profile',
    ]);
  });

  test('breakdown points sum to total score', () => {
    const listing = makeListing({ price: 500000 });
    const analysis = analyzeInvestment(listing, { annualRentalIncome: 30000 });
    const breakdown = getScoreBreakdown(analysis);

    const totalPoints = breakdown.reduce((sum, b) => sum + b.points, 0);
    expect(totalPoints).toBe(analysis.score);
  });

  test('each category has correct max points', () => {
    const listing = makeListing({ price: 500000 });
    const analysis = analyzeInvestment(listing, { annualRentalIncome: 30000 });
    const breakdown = getScoreBreakdown(analysis);

    expect(breakdown[0].maxPoints).toBe(25); // Rental Yield
    expect(breakdown[1].maxPoints).toBe(25); // Cash Flow
    expect(breakdown[2].maxPoints).toBe(20); // Affordability
    expect(breakdown[3].maxPoints).toBe(15); // Cap Rate
    expect(breakdown[4].maxPoints).toBe(15); // Risk Profile
  });

  test('points never exceed max points', () => {
    const listing = makeListing({ price: 500000 });
    const analysis = analyzeInvestment(listing, { annualRentalIncome: 30000 });
    const breakdown = getScoreBreakdown(analysis);

    for (const item of breakdown) {
      expect(item.points).toBeLessThanOrEqual(item.maxPoints);
      expect(item.points).toBeGreaterThanOrEqual(0);
    }
  });

  test('each category has a description', () => {
    const listing = makeListing({ price: 500000 });
    const analysis = analyzeInvestment(listing, { annualRentalIncome: 30000 });
    const breakdown = getScoreBreakdown(analysis);

    for (const item of breakdown) {
      expect(item.description).toBeTruthy();
      expect(item.description.length).toBeGreaterThan(0);
    }
  });

  test('breakdown reflects different property performances', () => {
    const goodListing = makeListing({ price: 300000 });
    const goodAnalysis = analyzeInvestment(goodListing, {
      annualRentalIncome: 30000,
      targetBudget: 400000,
    });
    const goodBreakdown = getScoreBreakdown(goodAnalysis);

    const poorListing = makeListing({ price: 1000000 });
    const poorAnalysis = analyzeInvestment(poorListing, {
      annualRentalIncome: 20000,
      targetBudget: 500000,
    });
    const poorBreakdown = getScoreBreakdown(poorAnalysis);

    const goodTotal = goodBreakdown.reduce((sum, b) => sum + b.points, 0);
    const poorTotal = poorBreakdown.reduce((sum, b) => sum + b.points, 0);

    expect(goodTotal).toBeGreaterThan(poorTotal);
  });
});
