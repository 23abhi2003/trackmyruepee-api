export interface Bindings {
  DB: D1Database;
  ALLOWED_ORIGINS?: string;
}

export type ExpenseCategory =
  | "food"
  | "travel"
  | "bills"
  | "shopping"
  | "health"
  | "home"
  | "entertainment"
  | "business"
  | "others";

export type IncomeCategory = "salary" | "business" | "interest" | "freelance" | "gift" | "others";
export type PaymentMode = "upi" | "cash" | "bank" | "card";

export interface Expense {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  paymentMode: PaymentMode;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Income {
  id: string;
  source: string;
  category: IncomeCategory;
  amount: number;
  date: string;
  paymentMode: PaymentMode;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type InterestRateUnit = "monthly_per_100" | "yearly_percent";
export type InterestCalcType = "simple" | "compound_yearly" | "compound_monthly";
export type InterestDirection = "given" | "taken";
export type InterestStatus = "active" | "settled";

export interface InterestPayment {
  id: string;
  date: string;
  amount: number;
  kind: "interest" | "principal" | "principal_add" | "settlement";
  note: string;
}

export interface InterestEntry {
  id: string;
  personName: string;
  phone?: string;
  direction: InterestDirection;
  principal: number;
  rate: number;
  rateUnit: InterestRateUnit;
  calcType: InterestCalcType;
  dateGiven: string;
  asOfDate?: string;
  customInterestOverride?: number | null;
  notes: string;
  payments: InterestPayment[];
  status: InterestStatus;
  createdAt: string;
  updatedAt: string;
}

export interface LendPayment {
  id: string;
  date: string;
  amount: number;
  kind: "repayment" | "extra_given";
  note: string;
}

export interface LendEntry {
  id: string;
  personName: string;
  phone?: string;
  direction: "lent" | "borrowed";
  amount: number;
  date: string;
  dueDate?: string;
  notes: string;
  payments: LendPayment[];
  status: "pending" | "settled";
  createdAt: string;
  updatedAt: string;
}

export interface ChittReminder {
  id: string;
  title: string;
  amount: number;
  date: string;
  note?: string;
  status: "pending" | "paid";
  createdAt: string;
  updatedAt: string;
}

export interface TrackMyRupeeStore {
  expenses: Expense[];
  incomes: Income[];
  interests: InterestEntry[];
  lends: LendEntry[];
  chitts: ChittReminder[];
}
