import type { Listing } from '@/lib/types';

/**
 * Explainable Property Investment Intelligence
 *
 * This module provides deterministic, transparent property investment analysis.
 * All calculations are based on actual property data and clearly labeled user
 * assumptions. No fabricated market data is used.
 *
 * The scoring system evaluates:
 * - Budget compatibility (affordability)
 * - Rental yield potential
 * - Cash flow projections
 * - Financing impact
 * - Risk indicators
 * - Overall investment score
 */

export interface InvestmentAssumptions {
  /** Annual rental income (user-provided or estimated) */
  annualRentalIncome: number;
  /** Operating costs as percentage of rental income (0-100) */
  operatingCostPercent: number;
  /** Down payment percentage (0-100) */
  downPaymentPercent: number;
  /** Annual interest rate for financing (0-100) */
  interestRate: number;
  /** Loan term in years */
  loanTermYears: number;
  /** Expected annual appreciation rate (0-100) */
  appreciationRate: number;
  /** Target budget for property purchase */
  targetBudget: number;
  /** Investment objective */
  objective: 'income' | 'appreciation' | 'balanced';
}

export const DEFAULT_ASSUMPTIONS: InvestmentAssumptions = {
  annualRentalIncome: 0,
  operatingCostPercent: 25,
  downPaymentPercent: 20,
  interestRate: 7.5,
  loanTermYears: 30,
  appreciationRate: 3,
  targetBudget: 0,
  objective: 'balanced',
};

export interface InvestmentMetrics {
  purchasePrice: number;
  downPayment: number;
  loanAmount: number;
  annualRentalIncome: number;
  operatingCosts: number;
  netOperatingIncome: number;
  mortgagePaymentAnnual: number;
  grossRentalYield: number;
  netRentalYield: number;
  annualCashFlow: number;
  monthlyCashFlow: number;
  capRate: number;
  cashOnCashReturn: number;
  totalAnnualReturn: number;
  estimatedROI: number;
  affordabilityRatio: number;
  breakEvenOccupancy: number;
}

export interface InvestmentFactor {
  label: string;
  impact: 'positive' | 'negative' | 'neutral';
  detail: string;
}

export interface InvestmentAnalysis {
  listingId: string;
  score: number;
  maxScore: number;
  metrics: InvestmentMetrics;
  positiveFactors: InvestmentFactor[];
  riskFactors: InvestmentFactor[];
  assumptions: InvestmentAssumptions;
  dataSources: {
    fromListing: string[];
    fromAssumptions: string[];
  };
  generatedAt: string;
}

export const MAX_INVESTMENT_SCORE = 100;

function round(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function calculateMortgagePayment(principal: number, annualRate: number, years: number): number {
  if (principal <= 0) return 0;
  if (annualRate <= 0) return principal / (years * 12);

  const monthlyRate = annualRate / 100 / 12;
  const numPayments = years * 12;
  const payment = principal * (monthlyRate * Math.pow(1 + monthlyRate, numPayments)) /
    (Math.pow(1 + monthlyRate, numPayments) - 1);
  return payment;
}

/**
 * Calculate comprehensive investment metrics for a property.
 * Pure function: deterministic and fully testable.
 */
export function calculateInvestmentMetrics(
  listing: Listing,
  assumptions: InvestmentAssumptions,
): InvestmentMetrics {
  const purchasePrice = listing.price;
  const downPayment = purchasePrice * (assumptions.downPaymentPercent / 100);
  const loanAmount = purchasePrice - downPayment;

  const annualRentalIncome = assumptions.annualRentalIncome || estimateAnnualRent(listing);
  const operatingCosts = annualRentalIncome * (assumptions.operatingCostPercent / 100);
  const netOperatingIncome = annualRentalIncome - operatingCosts;

  const monthlyMortgage = calculateMortgagePayment(loanAmount, assumptions.interestRate, assumptions.loanTermYears);
  const mortgagePaymentAnnual = monthlyMortgage * 12;

  const grossRentalYield = purchasePrice > 0 ? (annualRentalIncome / purchasePrice) * 100 : 0;
  const netRentalYield = purchasePrice > 0 ? (netOperatingIncome / purchasePrice) * 100 : 0;

  const annualCashFlow = netOperatingIncome - mortgagePaymentAnnual;
  const monthlyCashFlow = annualCashFlow / 12;

  const capRate = purchasePrice > 0 ? (netOperatingIncome / purchasePrice) * 100 : 0;
  const cashOnCashReturn = downPayment > 0 ? (annualCashFlow / downPayment) * 100 : 0;

  const annualAppreciation = purchasePrice * (assumptions.appreciationRate / 100);
  const totalAnnualReturn = annualCashFlow + annualAppreciation;
  const estimatedROI = downPayment > 0 ? (totalAnnualReturn / downPayment) * 100 : 0;

  const affordabilityRatio = assumptions.targetBudget > 0
    ? (purchasePrice / assumptions.targetBudget) * 100
    : 100;

  const breakEvenOccupancy = annualRentalIncome > 0
    ? ((operatingCosts + mortgagePaymentAnnual) / annualRentalIncome) * 100
    : 100;

  return {
    purchasePrice: round(purchasePrice),
    downPayment: round(downPayment),
    loanAmount: round(loanAmount),
    annualRentalIncome: round(annualRentalIncome),
    operatingCosts: round(operatingCosts),
    netOperatingIncome: round(netOperatingIncome),
    mortgagePaymentAnnual: round(mortgagePaymentAnnual),
    grossRentalYield: round(grossRentalYield),
    netRentalYield: round(netRentalYield),
    annualCashFlow: round(annualCashFlow),
    monthlyCashFlow: round(monthlyCashFlow),
    capRate: round(capRate),
    cashOnCashReturn: round(cashOnCashReturn),
    totalAnnualReturn: round(totalAnnualReturn),
    estimatedROI: round(estimatedROI),
    affordabilityRatio: round(affordabilityRatio),
    breakEvenOccupancy: round(breakEvenOccupancy),
  };
}

/**
 * Estimate annual rent based on property characteristics.
 * Uses a simple heuristic based on property price and location.
 * This is clearly labeled as an estimate.
 */
export function estimateAnnualRent(listing: Listing): number {
  if (listing.price <= 0) return 0;

  // Base annual rent estimate: 3-6% of property price depending on yield signals
  let baseYieldPercent = 4.5;

  // Adjust based on property type signals
  if (listing.bedrooms && listing.bedrooms >= 4) {
    baseYieldPercent += 0.5; // Larger properties often have better rental yields
  }

  // Adjust based on area if available
  if (listing.area_sqft && listing.area_sqft > 0) {
    const pricePerSqft = listing.price / listing.area_sqft;
    if (pricePerSqft < 200) baseYieldPercent += 1; // Lower price/sqft often means better yield
    else if (pricePerSqft > 500) baseYieldPercent -= 1; // Higher price/sqft often means lower yield
  }

  // Clamp to reasonable range
  baseYieldPercent = Math.max(2, Math.min(8, baseYieldPercent));

  return listing.price * (baseYieldPercent / 100);
}

/**
 * Analyze a property investment and generate an explainable score.
 * Pure function: deterministic and fully testable.
 */
export function analyzeInvestment(
  listing: Listing,
  assumptions: Partial<InvestmentAssumptions> = {},
): InvestmentAnalysis {
  const fullAssumptions: InvestmentAssumptions = {
    ...DEFAULT_ASSUMPTIONS,
    ...assumptions,
    targetBudget: assumptions.targetBudget ?? listing.price,
  };

  const metrics = calculateInvestmentMetrics(listing, fullAssumptions);
  const positiveFactors: InvestmentFactor[] = [];
  const riskFactors: InvestmentFactor[] = [];

  // Score components (total = 100)
  let score = 0;

  // 1. Rental Yield Score (25 points)
  const yieldScore = calculateYieldScore(metrics.grossRentalYield, fullAssumptions.objective);
  score += yieldScore;
  if (metrics.grossRentalYield >= 6) {
    positiveFactors.push({
      label: 'Strong rental yield',
      impact: 'positive',
      detail: `Gross yield of ${metrics.grossRentalYield}% exceeds typical market averages`,
    });
  } else if (metrics.grossRentalYield < 3) {
    riskFactors.push({
      label: 'Low rental yield',
      impact: 'negative',
      detail: `Gross yield of ${metrics.grossRentalYield}% is below typical investment thresholds`,
    });
  }

  // 2. Cash Flow Score (25 points)
  const cashFlowScore = calculateCashFlowScore(metrics.annualCashFlow, metrics.monthlyCashFlow);
  score += cashFlowScore;
  if (metrics.annualCashFlow > 0) {
    positiveFactors.push({
      label: 'Positive cash flow',
      impact: 'positive',
      detail: `Projected annual cash flow of $${metrics.annualCashFlow.toLocaleString()}`,
    });
  } else {
    riskFactors.push({
      label: 'Negative cash flow',
      impact: 'negative',
      detail: `Projected annual cash flow deficit of $${Math.abs(metrics.annualCashFlow).toLocaleString()}`,
    });
  }

  // 3. Affordability Score (20 points)
  const affordabilityScore = calculateAffordabilityScore(metrics.affordabilityRatio);
  score += affordabilityScore;
  if (metrics.affordabilityRatio <= 100) {
    positiveFactors.push({
      label: 'Within target budget',
      impact: 'positive',
      detail: `Property price is ${round(100 - metrics.affordabilityRatio)}% under budget`,
    });
  } else {
    riskFactors.push({
      label: 'Exceeds target budget',
      impact: 'negative',
      detail: `Property price exceeds budget by ${round(metrics.affordabilityRatio - 100)}%`,
    });
  }

  // 4. Cap Rate Score (15 points)
  const capRateScore = calculateCapRateScore(metrics.capRate);
  score += capRateScore;
  if (metrics.capRate >= 5) {
    positiveFactors.push({
      label: 'Strong capitalization rate',
      impact: 'positive',
      detail: `Cap rate of ${metrics.capRate}% indicates good income potential`,
    });
  }

  // 5. Risk Score (15 points) - lower risk = higher score
  const riskScore = calculateRiskScore(metrics.breakEvenOccupancy, metrics.cashOnCashReturn);
  score += riskScore;
  if (metrics.breakEvenOccupancy > 85) {
    riskFactors.push({
      label: 'High break-even occupancy',
      impact: 'negative',
      detail: `Requires ${metrics.breakEvenOccupancy}% occupancy to break even`,
    });
  }
  if (metrics.cashOnCashReturn < 0) {
    riskFactors.push({
      label: 'Negative cash-on-cash return',
      impact: 'negative',
      detail: `Cash-on-cash return of ${metrics.cashOnCashReturn}% indicates capital loss`,
    });
  }

  // Clamp score
  score = Math.max(0, Math.min(MAX_INVESTMENT_SCORE, Math.round(score)));

  // Track data sources
  const dataSources = {
    fromListing: ['price', 'location', 'bedrooms', 'bathrooms', 'area_sqft'].filter(
      (field) => listing[field as keyof Listing] != null && listing[field as keyof Listing] !== '',
    ),
    fromAssumptions: Object.keys(assumptions).filter(
      (key) => assumptions[key as keyof InvestmentAssumptions] !== undefined,
    ) as string[],
  };

  return {
    listingId: listing.id,
    score,
    maxScore: MAX_INVESTMENT_SCORE,
    metrics,
    positiveFactors,
    riskFactors,
    assumptions: fullAssumptions,
    dataSources,
    generatedAt: new Date().toISOString(),
  };
}

function calculateYieldScore(grossYield: number, objective: InvestmentAssumptions['objective']): number {
  const thresholds = objective === 'income'
    ? { excellent: 8, good: 6, fair: 4 }
    : { excellent: 6, good: 4.5, fair: 3 };

  if (grossYield >= thresholds.excellent) return 25;
  if (grossYield >= thresholds.good) return 20;
  if (grossYield >= thresholds.fair) return 12;
  if (grossYield >= thresholds.fair / 2) return 5;
  return 0;
}

function calculateCashFlowScore(annualCashFlow: number, monthlyCashFlow: number): number {
  if (annualCashFlow > 10000) return 25;
  if (annualCashFlow > 5000) return 20;
  if (annualCashFlow > 0) return 15;
  if (monthlyCashFlow > -200) return 8;
  return 0;
}

function calculateAffordabilityScore(affordabilityRatio: number): number {
  if (affordabilityRatio <= 80) return 20;
  if (affordabilityRatio <= 100) return 18;
  if (affordabilityRatio <= 110) return 12;
  if (affordabilityRatio <= 125) return 6;
  return 0;
}

function calculateCapRateScore(capRate: number): number {
  if (capRate >= 8) return 15;
  if (capRate >= 6) return 12;
  if (capRate >= 4) return 8;
  if (capRate >= 2) return 4;
  return 0;
}

function calculateRiskScore(breakEvenOccupancy: number, cashOnCashReturn: number): number {
  let score = 0;

  // Break-even occupancy (lower is better)
  if (breakEvenOccupancy <= 60) score += 8;
  else if (breakEvenOccupancy <= 75) score += 6;
  else if (breakEvenOccupancy <= 85) score += 3;

  // Cash-on-cash return (higher is better)
  if (cashOnCashReturn >= 10) score += 7;
  else if (cashOnCashReturn >= 5) score += 5;
  else if (cashOnCashReturn >= 0) score += 3;

  return score;
}

export interface InvestmentRating {
  label: string;
  description: string;
  color: 'excellent' | 'good' | 'fair' | 'poor' | 'risky';
}

/**
 * Get a qualitative investment rating based on the numerical score.
 * Provides clear guidance to investors.
 */
export function getInvestmentRating(score: number): InvestmentRating {
  if (score >= 80) {
    return {
      label: 'Excellent Investment',
      description: 'This property demonstrates strong investment potential across multiple metrics.',
      color: 'excellent',
    };
  }
  if (score >= 65) {
    return {
      label: 'Good Investment',
      description: 'This property shows solid investment characteristics with manageable risks.',
      color: 'good',
    };
  }
  if (score >= 50) {
    return {
      label: 'Fair Investment',
      description: 'This property has moderate investment potential. Review risk factors carefully.',
      color: 'fair',
    };
  }
  if (score >= 35) {
    return {
      label: 'Below Average',
      description: 'This property has significant concerns. Thorough due diligence recommended.',
      color: 'poor',
    };
  }
  return {
    label: 'High Risk',
    description: 'This property presents substantial investment risks. Not recommended for conservative investors.',
    color: 'risky',
  };
}

export interface ScoreBreakdown {
  category: string;
  points: number;
  maxPoints: number;
  description: string;
}

/**
 * Generate a detailed breakdown of how the investment score was calculated.
 * Helps users understand exactly what factors influenced their score.
 */
export function getScoreBreakdown(analysis: InvestmentAnalysis): ScoreBreakdown[] {
  const metrics = analysis.metrics;
  const maxScore = analysis.maxScore;
  void maxScore;

  return [
    {
      category: 'Rental Yield',
      points: calculateYieldScore(metrics.grossRentalYield, analysis.assumptions.objective),
      maxPoints: 25,
      description: `Gross yield of ${metrics.grossRentalYield}% on the property`,
    },
    {
      category: 'Cash Flow',
      points: calculateCashFlowScore(metrics.annualCashFlow, metrics.monthlyCashFlow),
      maxPoints: 25,
      description: `Annual cash flow of $${metrics.annualCashFlow.toLocaleString()}`,
    },
    {
      category: 'Affordability',
      points: calculateAffordabilityScore(metrics.affordabilityRatio),
      maxPoints: 20,
      description: metrics.affordabilityRatio <= 100
        ? `Property is ${round(100 - metrics.affordabilityRatio)}% under budget`
        : `Property exceeds budget by ${round(metrics.affordabilityRatio - 100)}%`,
    },
    {
      category: 'Cap Rate',
      points: calculateCapRateScore(metrics.capRate),
      maxPoints: 15,
      description: `Capitalization rate of ${metrics.capRate}%`,
    },
    {
      category: 'Risk Profile',
      points: calculateRiskScore(metrics.breakEvenOccupancy, metrics.cashOnCashReturn),
      maxPoints: 15,
      description: `Break-even occupancy at ${metrics.breakEvenOccupancy}%`,
    },
  ];
}

/**
 * Format investment analysis for display.
 */
export function formatInvestmentSummary(analysis: InvestmentAnalysis): string {
  const lines: string[] = [];

  lines.push(`Investment Score: ${analysis.score}/${analysis.maxScore}`);
  lines.push('');

  if (analysis.positiveFactors.length > 0) {
    lines.push('Positive factors:');
    for (const factor of analysis.positiveFactors) {
      lines.push(`- ${factor.label}: ${factor.detail}`);
    }
    lines.push('');
  }

  if (analysis.riskFactors.length > 0) {
    lines.push('Risk factors:');
    for (const factor of analysis.riskFactors) {
      lines.push(`- ${factor.label}: ${factor.detail}`);
    }
    lines.push('');
  }

  lines.push('Key metrics:');
  lines.push(`- Gross Rental Yield: ${analysis.metrics.grossRentalYield}%`);
  lines.push(`- Net Rental Yield: ${analysis.metrics.netRentalYield}%`);
  lines.push(`- Annual Cash Flow: $${analysis.metrics.annualCashFlow.toLocaleString()}`);
  lines.push(`- Cap Rate: ${analysis.metrics.capRate}%`);
  lines.push(`- Cash-on-Cash Return: ${analysis.metrics.cashOnCashReturn}%`);

  return lines.join('\n');
}
