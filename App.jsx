import { useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip as RTooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid
} from "recharts";
import {
  Users, BarChart2, Store, Info, ArrowLeft, TrendingUp, TrendingDown,
  Search, Bell, X, MapPin, Clock, Coffee, Activity, Target, Shield,
  Layers, LayoutDashboard, Eye, Zap, Settings, Megaphone, GitBranch,
  ChevronDown
} from "lucide-react";

// ─── Color Palette ───
const C = {
  bg: "#f3f4f8", sidebar: "#1b1b2f", sidebarHover: "#2a2a45",
  accent: "#6c5ce7", accentLight: "#ede9fe", accentDark: "#5a4bd1",
  card: "#ffffff", border: "#e5e7eb", borderLight: "#f0f0f5",
  text: "#1b1b2f", textSec: "#6b7280", textTer: "#9ca3af",
  green: "#10b981", greenBg: "#d1fae5", red: "#ef4444", redBg: "#fee2e2",
  amber: "#f59e0b", amberBg: "#fef3c7", blue: "#3b82f6", blueBg: "#dbeafe",
};

// ─── McD Customer Data ───
const CUSTOMER = {
  name: "Priya Sharma", phone: "+91 98XXX XX847", loyaltyId: "MCD-NE-847291",
  lifecycleStage: "Active Regular", stageColor: C.green,
  firstOrder: "15 Aug 2024", lastOrder: "18 Apr 2026",
  primaryStore: "Saket Select City #142", city: "New Delhi",
  cv90: 4850, aov: 485, recencyDays: 4, frequency90d: 10, totalOrders: 47, ltv12m: 24200,
};

const DERIVED_ATTRS = [
  { id: "churn", name: "Churn Risk Score", value: "0.23", tag: "Low", tagColor: C.green, tagBg: C.greenBg,
    def: "Probability of no transaction in next 30 days, calibrated to individual visit baseline.",
    pos: "Inter-visit gaps (Pine Labs timestamps) · Transaction count last 90d · Last visit date · Store cluster ID",
    method: "Survival analysis — Weibull distribution. Individual hazard rate from personal visit cadence. Z-score normalized against lifecycle-stage + store-cluster cohort. Score 0–1 (>0.6 = High Risk)." },
  { id: "daypart", name: "Daypart Affinity", value: "Breakfast", tag: "72%", tagColor: C.accent, tagBg: C.accentLight,
    def: "Dominant visit time window, weighted by recency to prevent stale patterns.",
    pos: "Transaction timestamps (Pine Labs) · Mapped to daypart buckets: Breakfast 7–10, Lunch 11–2, Snack 3–5, Dinner 6–9, Late Night 9+",
    method: "Exponential time-decay weighting (λ = 0.03/day). Recent visits weighted ~3× vs 90-day-old visits. Affinity = decayed visit share per daypart bucket." },
  { id: "store_loyalty", name: "Store Loyalty Index", value: "0.81", tag: "High", tagColor: C.green, tagBg: C.greenBg,
    def: "Concentration of visits at primary store vs all visited stores.",
    pos: "Store IDs from Pine Labs receipts · Visit frequency per store · Store geo-cluster mapping",
    method: "Herfindahl-Hirschman Index (HHI) on store-visit distribution. Score 0–1 where 1 = all visits at one store. Normalized against store density in customer's geo cluster." },
  { id: "basket", name: "Basket Archetype", value: "McCafe Regular", tag: "Cluster 3", tagColor: C.blue, tagBg: C.blueBg,
    def: "Behavioral cluster based on item-category purchase patterns over rolling window.",
    pos: "SKU-level line items (Pine Labs) · Mapped to McD categories: Burgers, McCafe, Sides, Combos, Desserts, Breakfast",
    method: "K-means clustering (k=6) on category-share vectors (% spend per category). Derived from N&E POS corpus. Reassigned monthly on 30-day rolling window." },
  { id: "discount", name: "Discount Sensitivity", value: "0.18", tag: "Low", tagColor: C.green, tagBg: C.greenBg,
    def: "Proportion of transactions driven by a coupon or discount within attribution window.",
    pos: "Discount flag + discount amount (Pine Labs) · Campaign exposure log (SMS / WhatsApp send timestamps)",
    method: "Attribution window 48 hrs from campaign send → transaction. Ratio = discounted txns / total txns in 90d. Low <0.3, Medium 0.3–0.6, High >0.6." },
  { id: "ltv_pred", name: "Predicted LTV (12M)", value: "₹24,200", tag: "±₹4.4K", tagColor: C.textSec, tagBg: C.borderLight,
    def: "Expected customer monetary value over the next 12 months.",
    pos: "All historical transactions (Pine Labs) · Visit frequency · AOV trend · Churn risk score",
    method: "BG/NBD model for expected future transactions × Gamma-Gamma model for expected monetary value. Calibrated on 18-month cohort data. 80% CI shown in tag." },
  { id: "cadence", name: "Visit Cadence Score", value: "0.87", tag: "Clockwork", tagColor: C.accent, tagBg: C.accentLight,
    def: "Regularity of visit pattern — how predictable the customer's visit timing is.",
    pos: "Transaction timestamps (Pine Labs) · Inter-visit gap sequence (last 12 visits minimum)",
    method: "Coefficient of variation (CV) of inter-visit gaps, inverted and normalized 0–1. >0.7 = Clockwork, 0.4–0.7 = Moderate, <0.4 = Sporadic." },
  { id: "trajectory", name: "Revenue Trajectory", value: "↑ +12%", tag: "Growing", tagColor: C.green, tagBg: C.greenBg,
    def: "Direction and magnitude of customer value change over recent period.",
    pos: "Transaction values — rolling 90-day windows current vs prior (Pine Labs)",
    method: "CV90 (current) vs CV90 (prior 90d). Normalized slope of rolling 30-day revenue. Growing >+5%, Stable ±5%, Declining <-5%." },
  { id: "mccafe_attach", name: "McCafe Attach Propensity", value: "0.64", tag: "Med-High", tagColor: C.amber, tagBg: C.amberBg,
    def: "Likelihood of adding a McCafe item to a non-McCafe transaction.",
    pos: "Basket composition (Pine Labs SKUs) · McCafe item presence flag · Transaction daypart · Basket size",
    method: "Logistic regression on attach rate by daypart, basket size, and customer archetype. Breakfast customers index 2.3× higher. Calibrated on N&E store data." },
  { id: "next_visit", name: "Predicted Next Visit", value: "24 Apr 2026", tag: "In 2 days", tagColor: C.blue, tagBg: C.blueBg,
    def: "Expected date of next transaction based on personal visit cadence.",
    pos: "All transaction timestamps (Pine Labs) · Visit cadence score · Day-of-week pattern",
    method: "Exponential smoothing on inter-visit gaps. Predicted gap = weighted avg of last 5 gaps with recency decay. 80% confidence: ±2 days." },
];

const SYSTEM_ATTRS = [
  { name: "Gender", value: "Female" }, { name: "City", value: "New Delhi" },
  { name: "Pincode", value: "110017" }, { name: "Age Band", value: "28–34" },
];

const POS_ATTRS = [
  { name: "CV_90", value: "₹4,850" }, { name: "CV_180", value: "₹9,420" }, { name: "CV_360", value: "₹17,850" },
  { name: "AOV", value: "₹485" }, { name: "TotalOrders", value: "47" }, { name: "FirstOrderDate", value: "15 Aug 2024" },
  { name: "LastOrderDate", value: "18 Apr 2026" }, { name: "FirstOrderStore", value: "#142 Saket" },
  { name: "PrimaryDaypart", value: "Breakfast" }, { name: "CouponsUsed", value: "4" },
  { name: "AvgBasketSize", value: "3.2 items" }, { name: "StoresVisited", value: "3" },
  { name: "PineLabs_MappedID", value: "PL-DEL-98471" }, { name: "LoyaltyTier", value: "Gold" },
  { name: "DiscountUsageSegment", value: "Low" }, { name: "CustomerValueTrend", value: "Growing" },
  { name: "WeekdayPref", value: "Weekday (82%)" }, { name: "FavCategory", value: "McCafe" },
  { name: "McCafeAttachRate", value: "64%" }, { name: "AvgTimeBetweenVisits", value: "6.2 days" },
  { name: "ChannelOptIn_SMS", value: "true" }, { name: "ChannelOptIn_WhatsApp", value: "true" },
  { name: "LastCampaignResponse", value: "12 Apr 2026" }, { name: "CampaignResponseRate", value: "34%" },
];

// ─── Personas Data ───
const PERSONAS = [
  { id: 1, name: "Habitual Breakfast Regular", customers: 38400, orders: 122880, revenue: 46694400, aov: 380, freq: "3.2/mo", recency: "0–15", daypart: "Breakfast", topItems: "McMuffin, McCafe Latte, Hash Brown",
    catData: [{n:"McCafe",v:38},{n:"Breakfast",v:28},{n:"Burgers",v:15},{n:"Sides",v:12},{n:"Combos",v:7}],
    dayData: [{n:"Breakfast",v:72},{n:"Lunch",v:12},{n:"Snack",v:8},{n:"Dinner",v:5},{n:"Late",v:3}],
    storeData: [{n:"Delhi NCR",v:45},{n:"Punjab",v:22},{n:"UP",v:18},{n:"East",v:10},{n:"Rajasthan",v:5}],
    insight: "Nudge-responsive, not discount-driven. McCafe attach is natural. Intervene within 48hrs of missed expected visit." },
  { id: 2, name: "Weekend Family Diner", customers: 52100, orders: 93780, revenue: 67521600, aov: 720, freq: "1.8/mo", recency: "15–30", daypart: "Dinner", topItems: "McSpicy Combo, Happy Meal, McFlurry",
    catData: [{n:"Combos",v:42},{n:"Burgers",v:22},{n:"Desserts",v:16},{n:"Sides",v:12},{n:"McCafe",v:8}],
    dayData: [{n:"Dinner",v:48},{n:"Lunch",v:32},{n:"Snack",v:12},{n:"Breakfast",v:5},{n:"Late",v:3}],
    storeData: [{n:"Delhi NCR",v:52},{n:"Punjab",v:18},{n:"UP",v:14},{n:"Rajasthan",v:10},{n:"East",v:6}],
    insight: "High AOV, weekend-skewed. Family combo upsell is the lever. Saturday 6–8 PM is the peak intervention window." },
  { id: 3, name: "Late-Night Impulse Buyer", customers: 24800, orders: 37200, revenue: 12648000, aov: 340, freq: "1.5/mo", recency: "15–30", daypart: "Late Night", topItems: "McSpicy, Fries, Coke",
    catData: [{n:"Burgers",v:45},{n:"Sides",v:28},{n:"Beverages",v:15},{n:"Desserts",v:8},{n:"McCafe",v:4}],
    dayData: [{n:"Late",v:62},{n:"Dinner",v:22},{n:"Snack",v:10},{n:"Lunch",v:4},{n:"Breakfast",v:2}],
    storeData: [{n:"Delhi NCR",v:68},{n:"Punjab",v:12},{n:"UP",v:10},{n:"East",v:6},{n:"Rajasthan",v:4}],
    insight: "Low competition window — no discount needed. Craving-based nudges at 10 PM perform 2.1× vs generic sends." },
  { id: 4, name: "Lapsed Loyal", customers: 89200, orders: 0, revenue: 0, aov: 0, freq: "0/mo", recency: "90+", daypart: "—", topItems: "Last known: McAloo Tikki Combo, Fries",
    catData: [{n:"Burgers",v:35},{n:"Combos",v:30},{n:"Sides",v:18},{n:"McCafe",v:10},{n:"Desserts",v:7}],
    dayData: [{n:"Lunch",v:38},{n:"Dinner",v:30},{n:"Breakfast",v:15},{n:"Snack",v:12},{n:"Late",v:5}],
    storeData: [{n:"Delhi NCR",v:40},{n:"UP",v:22},{n:"Punjab",v:18},{n:"East",v:12},{n:"Rajasthan",v:8}],
    insight: "89K dormant customers with known purchase history. Win-back via SMS with store-specific offer. ₹50 coupon reactivates 12% within 14 days." },
  { id: 5, name: "McCafe Enthusiast", customers: 15600, orders: 63960, revenue: 18548400, aov: 290, freq: "4.1/mo", recency: "0–7", daypart: "Breakfast", topItems: "McCafe Latte, Cappuccino, Muffin",
    catData: [{n:"McCafe",v:68},{n:"Breakfast",v:18},{n:"Desserts",v:8},{n:"Sides",v:4},{n:"Burgers",v:2}],
    dayData: [{n:"Breakfast",v:58},{n:"Snack",v:22},{n:"Lunch",v:12},{n:"Dinner",v:5},{n:"Late",v:3}],
    storeData: [{n:"Delhi NCR",v:55},{n:"Punjab",v:20},{n:"UP",v:12},{n:"Rajasthan",v:8},{n:"East",v:5}],
    insight: "Highest frequency cohort. Cross-sell into meal combos is the value lever. Every visit is an upsell opportunity — attach burger at ₹99 converts 28%." },
  { id: 6, name: "Price-Sensitive Deal Seeker", customers: 67300, orders: 141330, revenue: 57945300, aov: 410, freq: "2.1/mo", recency: "15–45", daypart: "Lunch", topItems: "McAloo Tikki, Value Meals, Fries",
    catData: [{n:"Combos",v:38},{n:"Burgers",v:30},{n:"Sides",v:18},{n:"Beverages",v:10},{n:"Desserts",v:4}],
    dayData: [{n:"Lunch",v:42},{n:"Dinner",v:28},{n:"Snack",v:16},{n:"Breakfast",v:8},{n:"Late",v:6}],
    storeData: [{n:"Delhi NCR",v:38},{n:"UP",v:25},{n:"Punjab",v:16},{n:"East",v:14},{n:"Rajasthan",v:7}],
    insight: "Coupon-dependent — 72% of transactions use a discount. Wean-off strategy: reduce coupon depth by ₹10 every 3rd order. Monitor if organic rate rises." },
];

// ─── Store Data ───
const STORE_CLUSTERS = [
  { id: "ncr", name: "Delhi NCR", stores: 45, revenue: 824, orders: 189400, newCust: 42100, repeatRate: 38, mcCafeAttach: 24, aov: 435, trend: 8, anomaly: null },
  { id: "punjab", name: "Punjab", stores: 18, revenue: 312, orders: 71800, newCust: 18200, repeatRate: 34, mcCafeAttach: 19, aov: 410, trend: 5, anomaly: null },
  { id: "up", name: "Uttar Pradesh", stores: 22, revenue: 287, orders: 68900, newCust: 21400, repeatRate: 31, mcCafeAttach: 15, aov: 375, trend: -3, anomaly: "Repeat rate ↓ 6pts vs prior quarter — concentrated in Lucknow cluster" },
  { id: "east", name: "East (KOL/PAT/BHU)", stores: 15, revenue: 198, orders: 49200, newCust: 15800, repeatRate: 28, mcCafeAttach: 12, aov: 362, trend: 2, anomaly: null },
  { id: "rajasthan", name: "Rajasthan", stores: 12, revenue: 156, orders: 38100, newCust: 11200, repeatRate: 33, mcCafeAttach: 17, aov: 392, trend: 11, anomaly: null },
  { id: "other", name: "Other N&E", stores: 58, revenue: 423, orders: 102600, newCust: 34800, repeatRate: 30, mcCafeAttach: 14, aov: 388, trend: 1, anomaly: null },
];

const STORE_PERF = [
  { name: "Burgers", revenue: 482, orders: 142000, contribution: 22.1, trend: -0.02 },
  { name: "McCafe", revenue: 368, orders: 98000, contribution: 16.9, trend: 0.08 },
  { name: "Combos", revenue: 524, orders: 118000, contribution: 24.0, trend: 0.01 },
  { name: "Sides & Fries", revenue: 245, orders: 164000, contribution: 11.2, trend: -0.01 },
  { name: "Breakfast", revenue: 198, orders: 52000, contribution: 9.1, trend: 0.12 },
  { name: "Desserts", revenue: 142, orders: 48000, contribution: 6.5, trend: -0.04 },
  { name: "Beverages", revenue: 128, orders: 62000, contribution: 5.9, trend: 0.03 },
  { name: "Value Meals", revenue: 95, orders: 38000, contribution: 4.3, trend: -0.06 },
];

const REVENUE_TREND = [
  { month: "Nov", ncr: 78, punjab: 28, up: 26, east: 18, raj: 14 },
  { month: "Dec", ncr: 92, punjab: 35, up: 30, east: 22, raj: 18 },
  { month: "Jan", ncr: 80, punjab: 30, up: 28, east: 19, raj: 15 },
  { month: "Feb", ncr: 76, punjab: 29, up: 27, east: 18, raj: 14 },
  { month: "Mar", ncr: 84, punjab: 32, up: 26, east: 20, raj: 16 },
  { month: "Apr", ncr: 82, punjab: 31, up: 29, east: 20, raj: 16 },
];

const PIE_COLORS = [C.accent, "#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

// ─── Components ───

function MetricCard({ label, value, sub, trend }) {
  return (
    <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "16px 20px", flex: 1, minWidth: 140 }}>
      <div style={{ fontSize: 12, color: C.textSec, fontWeight: 500, marginBottom: 4, textTransform: "uppercase", letterSpacing: 0.5 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 700, color: C.text }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: C.textTer, marginTop: 2 }}>{sub}</div>}
      {trend !== undefined && (
        <div style={{ fontSize: 12, marginTop: 4, color: trend >= 0 ? C.green : C.red, fontWeight: 600, display: "flex", alignItems: "center", gap: 3 }}>
          {trend >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
          {trend >= 0 ? "+" : ""}{trend}% vs prior 90d
        </div>
      )}
    </div>
  );
}

function AttrTooltip({ attr, onClose }) {
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center" }} onClick={onClose}>
      <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.25)" }} />
      <div onClick={e => e.stopPropagation()} style={{
        position: "relative", background: C.card, borderRadius: 14, padding: "28px 32px", maxWidth: 520, width: "90%",
        boxShadow: "0 20px 60px rgba(0,0,0,0.15)", border: `1px solid ${C.border}`
      }}>
        <button onClick={onClose} style={{ position: "absolute", top: 14, right: 14, background: "none", border: "none", cursor: "pointer", color: C.textSec }}><X size={18} /></button>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
          <Zap size={16} color={C.accent} />
          <span style={{ fontSize: 11, fontWeight: 700, color: C.accent, textTransform: "uppercase", letterSpacing: 1 }}>WebEngage Black — Derived Attribute</span>
        </div>
        <div style={{ fontSize: 18, fontWeight: 700, color: C.text, marginBottom: 4 }}>{attr.name}</div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 18 }}>
          <span style={{ fontSize: 20, fontWeight: 700, color: C.text }}>{attr.value}</span>
          <span style={{ fontSize: 12, fontWeight: 600, color: attr.tagColor, background: attr.tagBg, padding: "2px 10px", borderRadius: 20 }}>{attr.tag}</span>
        </div>
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: C.textSec, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 4 }}>Definition</div>
          <div style={{ fontSize: 13, color: C.text, lineHeight: 1.5 }}>{attr.def}</div>
        </div>
        <div style={{ marginBottom: 16, background: "#f8f9fc", borderRadius: 8, padding: "12px 14px" }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: C.textSec, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 4 }}>POS Data Used</div>
          <div style={{ fontSize: 13, color: C.text, lineHeight: 1.5 }}>{attr.pos}</div>
        </div>
        <div style={{ background: C.accentLight, borderRadius: 8, padding: "12px 14px", borderLeft: `3px solid ${C.accent}` }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: C.accent, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 4 }}>Black Method</div>
          <div style={{ fontSize: 13, color: C.text, lineHeight: 1.5 }}>{attr.method}</div>
        </div>
      </div>
    </div>
  );
}

function SidebarIcon({ icon: Icon, active, onClick, label }) {
  return (
    <div onClick={onClick} title={label} style={{
      width: 42, height: 42, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center",
      cursor: "pointer", background: active ? C.accent : "transparent", color: active ? "#fff" : "#9ca3af",
      transition: "all 0.15s", marginBottom: 4
    }}>
      <Icon size={20} />
    </div>
  );
}

// ─── Views ───

function CustomerProfileView() {
  const [tooltipAttr, setTooltipAttr] = useState(null);
  const [tab, setTab] = useState("derived");

  return (
    <div>
      {/* User Header */}
      <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: "20px 28px", marginBottom: 16, display: "flex", alignItems: "center", gap: 24, flexWrap: "wrap" }}>
        <div style={{ width: 56, height: 56, borderRadius: "50%", background: C.accentLight, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, fontWeight: 700, color: C.accent }}>PS</div>
        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ fontSize: 20, fontWeight: 700, color: C.text }}>{CUSTOMER.name}</div>
          <div style={{ fontSize: 13, color: C.textSec, marginTop: 2 }}>{CUSTOMER.phone} · Loyalty: {CUSTOMER.loyaltyId}</div>
        </div>
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: C.green, background: C.greenBg, padding: "4px 14px", borderRadius: 20 }}>{CUSTOMER.lifecycleStage}</span>
          <span style={{ fontSize: 12, color: C.textSec }}>Since {CUSTOMER.firstOrder}</span>
          <span style={{ fontSize: 12, color: C.textSec }}>·</span>
          <span style={{ fontSize: 12, color: C.textSec, display: "flex", alignItems: "center", gap: 4 }}><MapPin size={13} />{CUSTOMER.primaryStore}</span>
        </div>
      </div>

      {/* Key Metrics */}
      <div style={{ display: "flex", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
        <MetricCard label="CV 90-Day" value={`₹${CUSTOMER.cv90.toLocaleString()}`} trend={12} />
        <MetricCard label="Avg Order Value" value={`₹${CUSTOMER.aov}`} trend={4} />
        <MetricCard label="Recency" value={`${CUSTOMER.recencyDays} days`} sub="Last order: 18 Apr" />
        <MetricCard label="Frequency (90d)" value={CUSTOMER.frequency90d} sub={`${CUSTOMER.totalOrders} lifetime orders`} trend={8} />
        <MetricCard label="Pred. LTV 12M" value={`₹${CUSTOMER.ltv12m.toLocaleString()}`} sub="BG/NBD + Gamma-Gamma" />
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 0, marginBottom: 0, borderBottom: `2px solid ${C.border}` }}>
        {[["derived", "Derived Attributes"], ["system", "System Attributes"], ["pos", "POS Attributes"]].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} style={{
            padding: "10px 22px", fontSize: 13, fontWeight: tab === key ? 700 : 500, border: "none", cursor: "pointer",
            color: tab === key ? C.accent : C.textSec, borderBottom: tab === key ? `2px solid ${C.accent}` : "2px solid transparent",
            background: "none", marginBottom: -2, transition: "all 0.15s"
          }}>{label}</button>
        ))}
      </div>

      {/* Tab Content */}
      <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: "0 0 12px 12px", borderTop: "none", padding: "20px 24px" }}>
        {tab === "derived" && (
          <div>
            <div style={{ fontSize: 11, color: C.textTer, marginBottom: 16, fontWeight: 500 }}>
              Attributes derived by WebEngage Black from POS + campaign response data. Click <Info size={11} style={{ display: "inline", verticalAlign: "middle" }} /> for methodology.
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 10 }}>
              {DERIVED_ATTRS.map(attr => (
                <div key={attr.id} style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px",
                  borderRadius: 8, border: `1px solid ${C.borderLight}`, background: "#fafbfd", transition: "all 0.15s"
                }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, color: C.textSec, fontWeight: 500 }}>{attr.name}</div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 3 }}>
                      <span style={{ fontSize: 16, fontWeight: 700, color: C.text }}>{attr.value}</span>
                      <span style={{ fontSize: 11, fontWeight: 600, color: attr.tagColor, background: attr.tagBg, padding: "1px 8px", borderRadius: 12 }}>{attr.tag}</span>
                    </div>
                  </div>
                  <button onClick={() => setTooltipAttr(attr)} style={{
                    background: "none", border: "none", cursor: "pointer", color: C.accent, padding: 4,
                    borderRadius: "50%", display: "flex", alignItems: "center"
                  }} title="View methodology">
                    <Info size={17} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "system" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
            {SYSTEM_ATTRS.map(a => (
              <div key={a.name} style={{ padding: "8px 0" }}>
                <span style={{ fontSize: 13, color: C.textSec }}>{a.name}: </span>
                <span style={{ fontSize: 13, fontWeight: 600, color: C.text }}>{a.value}</span>
              </div>
            ))}
          </div>
        )}

        {tab === "pos" && (
          <div>
            <div style={{ fontSize: 11, color: C.textTer, marginBottom: 16, fontWeight: 500 }}>Raw attributes synced from Pine Labs POS + campaign logs. Updated at T+1.</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 6 }}>
              {POS_ATTRS.map(a => (
                <div key={a.name} style={{ padding: "7px 0", borderBottom: `1px solid ${C.borderLight}` }}>
                  <span style={{ fontSize: 13, color: C.textSec }}>{a.name}: </span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: C.text }}>{a.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {tooltipAttr && <AttrTooltip attr={tooltipAttr} onClose={() => setTooltipAttr(null)} />}
    </div>
  );
}

function PersonasView() {
  const [detail, setDetail] = useState(null);

  if (detail) {
    const p = detail;
    return (
      <div>
        <button onClick={() => setDetail(null)} style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", cursor: "pointer", color: C.accent, fontWeight: 600, fontSize: 13, marginBottom: 16, padding: 0 }}>
          <ArrowLeft size={16} /> Back to all personas
        </button>
        {/* Header */}
        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: "20px 28px", marginBottom: 16 }}>
          <div style={{ fontSize: 20, fontWeight: 700, color: C.text, marginBottom: 12 }}>{p.name}</div>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            {[["Customers", p.customers.toLocaleString()], ["Revenue", `₹${(p.revenue/100000).toFixed(1)}L`], ["AOV", `₹${p.aov}`], ["Frequency", p.freq], ["Recency", `${p.recency} days`]].map(([l, v]) => (
              <div key={l} style={{ background: C.accentLight, borderRadius: 8, padding: "8px 18px", textAlign: "center" }}>
                <div style={{ fontSize: 11, color: C.textSec, fontWeight: 600, textTransform: "uppercase" }}>{l}</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: C.text }}>{v}</div>
              </div>
            ))}
          </div>
        </div>
        {/* Insight */}
        <div style={{ background: C.amberBg, border: `1px solid #fde68a`, borderRadius: 10, padding: "14px 20px", marginBottom: 16, fontSize: 13, color: "#92400e", lineHeight: 1.5 }}>
          <strong>Black Insight:</strong> {p.insight}
        </div>
        {/* Charts */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: "18px 22px" }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: C.text, marginBottom: 12 }}>Category Mix</div>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={p.catData} layout="vertical" margin={{ left: 10 }}>
                <XAxis type="number" tick={{ fontSize: 11, fill: C.textSec }} />
                <YAxis dataKey="n" type="category" width={75} tick={{ fontSize: 11, fill: C.text }} />
                <Bar dataKey="v" fill={C.accent} radius={[0, 4, 4, 0]} />
                <RTooltip formatter={v => `${v}%`} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: "18px 22px" }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: C.text, marginBottom: 12 }}>Daypart Distribution</div>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={p.dayData} dataKey="v" nameKey="n" cx="50%" cy="50%" outerRadius={75} label={({ n, v }) => `${n} ${v}%`} labelLine={false}>
                  {p.dayData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <RTooltip formatter={v => `${v}%`} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: "18px 22px" }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: C.text, marginBottom: 12 }}>Region Distribution</div>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={p.storeData} layout="vertical" margin={{ left: 10 }}>
                <XAxis type="number" tick={{ fontSize: 11, fill: C.textSec }} />
                <YAxis dataKey="n" type="category" width={85} tick={{ fontSize: 11, fill: C.text }} />
                <Bar dataKey="v" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                <RTooltip formatter={v => `${v}%`} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: "18px 22px" }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: C.text, marginBottom: 12 }}>Segment Profile</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {[["Peak Daypart", p.daypart, Clock], ["Top Items", p.topItems, Coffee], ["Recency Bucket", `${p.recency} days`, Activity], ["Frequency", p.freq, Target]].map(([l, v, Icon]) => (
                <div key={l} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 32, height: 32, borderRadius: 8, background: C.accentLight, display: "flex", alignItems: "center", justifyContent: "center" }}><Icon size={15} color={C.accent} /></div>
                  <div>
                    <div style={{ fontSize: 11, color: C.textSec }}>{l}</div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: C.text }}>{v}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ fontSize: 11, color: C.textTer, marginBottom: 16, fontWeight: 500 }}>
        Behavioral personas derived from POS transaction patterns across 170+ N&E stores. Clustering powered by WebEngage Black.
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 14 }}>
        {PERSONAS.map(p => (
          <div key={p.id} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: "20px 24px", display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 16, fontWeight: 700, color: C.text, marginBottom: 14, textAlign: "center", paddingBottom: 12, borderBottom: `1px solid ${C.borderLight}` }}>{p.name}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 7, flex: 1 }}>
              {[["👥 Customers", p.customers.toLocaleString()], ["🛒 Total Orders", p.orders.toLocaleString()], ["💰 Net Revenue", `₹${(p.revenue / 10000000).toFixed(1)} Cr`], ["🧾 Average Order Value", `₹${p.aov}`], ["📊 Frequency", p.freq], ["⏱ Recency Bucket", `${p.recency} days`]].map(([l, v]) => (
                <div key={l} style={{ fontSize: 13, color: C.text }}>
                  <span>{l}: </span><strong>{v}</strong>
                </div>
              ))}
            </div>
            <button onClick={() => setDetail(p)} style={{
              marginTop: 16, padding: "9px 0", background: C.accent, color: "#fff", border: "none", borderRadius: 8,
              fontSize: 13, fontWeight: 600, cursor: "pointer", width: "100%", transition: "all 0.15s"
            }}>View Details</button>
          </div>
        ))}
      </div>
    </div>
  );
}

function StoreIntelligenceView() {
  const [storeTab, setStoreTab] = useState("overview");
  const [expandedCluster, setExpandedCluster] = useState("ncr");

  return (
    <div>
      {/* Tab Bar */}
      <div style={{ display: "flex", gap: 0, marginBottom: 16, background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, overflow: "hidden" }}>
        {[["overview", "Store Overview"], ["performance", "Performance Deep Dive"], ["anomaly", "Anomaly Detection"]].map(([key, label]) => (
          <button key={key} onClick={() => setStoreTab(key)} style={{
            flex: 1, padding: "12px 18px", fontSize: 13, fontWeight: storeTab === key ? 700 : 500, border: "none", cursor: "pointer",
            color: storeTab === key ? "#fff" : C.textSec, background: storeTab === key ? C.accent : "transparent", transition: "all 0.15s"
          }}>{label}</button>
        ))}
      </div>

      {storeTab === "overview" && (
        <div style={{ display: "grid", gridTemplateColumns: "340px 1fr", gap: 16 }}>
          {/* Left: Cluster list */}
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {STORE_CLUSTERS.map(c => (
              <div key={c.id} onClick={() => setExpandedCluster(c.id === expandedCluster ? null : c.id)} style={{
                background: C.card, border: `1px solid ${expandedCluster === c.id ? C.accent : C.border}`, borderRadius: 10,
                padding: "14px 18px", cursor: "pointer", transition: "all 0.15s"
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 14, fontWeight: 600, color: expandedCluster === c.id ? C.accent : C.text }}>{c.name}</span>
                  <ChevronDown size={16} color={C.textSec} style={{ transform: expandedCluster === c.id ? "rotate(180deg)" : "none", transition: "transform 0.2s" }} />
                </div>
                {expandedCluster === c.id && (
                  <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 6 }}>
                    {[["Stores", c.stores], ["Total Orders", c.orders.toLocaleString()], ["New Customers", c.newCust.toLocaleString()],
                      ["Revenue", `₹${c.revenue}L`], ["AOV", `₹${c.aov}`], ["Repeat Rate", `${c.repeatRate}%`], ["McCafe Attach", `${c.mcCafeAttach}%`]].map(([l, v]) => (
                      <div key={l} style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                        <span style={{ color: C.textSec }}>{l}</span>
                        <span style={{ fontWeight: 600, color: C.text }}>{v}</span>
                      </div>
                    ))}
                    <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 4, fontSize: 12, fontWeight: 600, color: c.trend >= 0 ? C.green : C.red }}>
                      {c.trend >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                      {c.trend >= 0 ? "+" : ""}{c.trend}% revenue vs prior quarter
                    </div>
                    {c.anomaly && (
                      <div style={{ marginTop: 8, background: C.redBg, borderRadius: 6, padding: "8px 12px", fontSize: 12, color: C.red, fontWeight: 500, borderLeft: `3px solid ${C.red}` }}>
                        ⚠ {c.anomaly}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
          {/* Right: Comparison chart */}
          <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: "22px 26px" }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: C.text, marginBottom: 4 }}>Revenue Trend by Region (₹ Lakhs)</div>
            <div style={{ fontSize: 11, color: C.textTer, marginBottom: 16 }}>Last 6 months · Source: Pine Labs POS aggregated</div>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={REVENUE_TREND}>
                <CartesianGrid strokeDasharray="3 3" stroke={C.borderLight} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: C.textSec }} />
                <YAxis tick={{ fontSize: 12, fill: C.textSec }} />
                <RTooltip />
                <Line type="monotone" dataKey="ncr" stroke={C.accent} strokeWidth={2} name="Delhi NCR" dot={{ r: 3 }} />
                <Line type="monotone" dataKey="punjab" stroke="#3b82f6" strokeWidth={2} name="Punjab" dot={{ r: 3 }} />
                <Line type="monotone" dataKey="up" stroke="#10b981" strokeWidth={2} name="UP" dot={{ r: 3 }} />
                <Line type="monotone" dataKey="east" stroke="#f59e0b" strokeWidth={2} name="East" dot={{ r: 3 }} />
                <Line type="monotone" dataKey="raj" stroke="#ef4444" strokeWidth={2} name="Rajasthan" dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {storeTab === "performance" && (
        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: "22px 26px" }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: C.text, marginBottom: 4 }}>Category Performance — All N&E Stores</div>
          <div style={{ fontSize: 11, color: C.textTer, marginBottom: 16 }}>This Month · Sorted by revenue contribution</div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: `2px solid ${C.border}` }}>
                  {["Category", "Revenue (₹L)", "Orders", "Contribution %", "Trend (Norm.)"].map(h => (
                    <th key={h} style={{ textAlign: "left", padding: "10px 14px", fontSize: 12, fontWeight: 700, color: C.textSec, textTransform: "uppercase" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {STORE_PERF.map((r, i) => (
                  <tr key={r.name} style={{ borderBottom: `1px solid ${C.borderLight}`, background: i % 2 === 0 ? "#fafbfd" : C.card }}>
                    <td style={{ padding: "10px 14px", fontWeight: 600, color: C.text }}>{r.name}</td>
                    <td style={{ padding: "10px 14px", color: C.text }}>₹{r.revenue}</td>
                    <td style={{ padding: "10px 14px", color: C.text }}>{r.orders.toLocaleString()}</td>
                    <td style={{ padding: "10px 14px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div style={{ width: 80, height: 8, background: C.borderLight, borderRadius: 4, overflow: "hidden" }}>
                          <div style={{ width: `${(r.contribution / 24) * 100}%`, height: "100%", background: C.accent, borderRadius: 4 }} />
                        </div>
                        <span style={{ fontWeight: 600, color: C.text }}>{r.contribution}%</span>
                      </div>
                    </td>
                    <td style={{ padding: "10px 14px" }}>
                      <span style={{
                        fontSize: 12, fontWeight: 600, padding: "2px 10px", borderRadius: 12,
                        color: r.trend > 0 ? C.green : r.trend < -0.03 ? C.red : C.textSec,
                        background: r.trend > 0 ? C.greenBg : r.trend < -0.03 ? C.redBg : C.borderLight
                      }}>
                        {r.trend > 0 ? "+" : ""}{(r.trend * 100).toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ marginTop: 20 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: C.text, marginBottom: 12 }}>Revenue by Category</div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={STORE_PERF}>
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: C.textSec }} angle={-20} textAnchor="end" height={50} />
                <YAxis tick={{ fontSize: 11, fill: C.textSec }} />
                <RTooltip formatter={v => `₹${v}L`} />
                <Bar dataKey="revenue" fill={C.accent} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {storeTab === "anomaly" && (
        <div>
          <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 12, padding: "22px 26px", marginBottom: 16 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: C.text, marginBottom: 4 }}>Anomaly Detection</div>
            <div style={{ fontSize: 11, color: C.textTer, marginBottom: 16 }}>Automated monitoring across store clusters. Z-Score threshold: 1.5σ against 4-week rolling baseline.</div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
              <span style={{ fontSize: 12, color: C.textSec }}>Sensitivity (Z-Score):</span>
              <div style={{ display: "flex", gap: 8 }}>
                {["1.0σ", "1.5σ", "2.0σ", "2.5σ"].map((s, i) => (
                  <button key={s} style={{
                    padding: "5px 14px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer",
                    background: i === 1 ? C.accent : C.borderLight, color: i === 1 ? "#fff" : C.textSec, border: "none"
                  }}>{s}</button>
                ))}
              </div>
              <span style={{ fontSize: 12, color: C.textSec, marginLeft: 12 }}>Period:</span>
              <select style={{ padding: "5px 12px", borderRadius: 6, border: `1px solid ${C.border}`, fontSize: 12, color: C.text, background: C.card }}>
                <option>Last 30 days</option><option>Last 60 days</option><option>Last 90 days</option>
              </select>
            </div>
            {/* Anomaly alerts */}
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ border: `1px solid #fde68a`, background: C.amberBg, borderRadius: 10, padding: "16px 20px", borderLeft: `4px solid ${C.amber}` }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", marginBottom: 6 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#92400e" }}>McCafe Attach Rate ↓ in Punjab Cluster</div>
                  <span style={{ fontSize: 11, fontWeight: 600, color: C.amber, background: "#fff", padding: "2px 10px", borderRadius: 12 }}>Z = -1.82σ</span>
                </div>
                <div style={{ fontSize: 13, color: "#92400e", lineHeight: 1.5 }}>
                  McCafe attach rate dropped to 14.2% from 19.8% baseline across 12 of 18 Punjab stores. Concentrated in Ludhiana and Amritsar. Leading indicator: kiosk upsell prompt impressions ↓ 34% — possible UI/config issue.
                </div>
                <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                  <button style={{ padding: "6px 16px", borderRadius: 6, fontSize: 12, fontWeight: 600, background: C.accent, color: "#fff", border: "none", cursor: "pointer" }}>Create A/B Journey</button>
                  <button style={{ padding: "6px 16px", borderRadius: 6, fontSize: 12, fontWeight: 600, background: C.card, color: C.text, border: `1px solid ${C.border}`, cursor: "pointer" }}>View Causal Analysis</button>
                </div>
              </div>
              <div style={{ border: `1px solid #fecaca`, background: C.redBg, borderRadius: 10, padding: "16px 20px", borderLeft: `4px solid ${C.red}` }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", marginBottom: 6 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#991b1b" }}>Repeat Rate ↓ in Lucknow Sub-Cluster</div>
                  <span style={{ fontSize: 11, fontWeight: 600, color: C.red, background: "#fff", padding: "2px 10px", borderRadius: 12 }}>Z = -2.14σ</span>
                </div>
                <div style={{ fontSize: 13, color: "#991b1b", lineHeight: 1.5 }}>
                  30-day repeat rate fell to 24.8% from 31.2% baseline across 6 Lucknow stores. Cohort analysis: drop concentrated in "Weekend Family Diner" persona. Hypothesis: competitive new outlet (Burger King) opened within 2km of 3 affected stores.
                </div>
                <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                  <button style={{ padding: "6px 16px", borderRadius: 6, fontSize: 12, fontWeight: 600, background: C.accent, color: "#fff", border: "none", cursor: "pointer" }}>Create A/B Journey</button>
                  <button style={{ padding: "6px 16px", borderRadius: 6, fontSize: 12, fontWeight: 600, background: C.card, color: C.text, border: `1px solid ${C.border}`, cursor: "pointer" }}>View Causal Analysis</button>
                </div>
              </div>
              <div style={{ border: `1px solid ${C.border}`, background: C.greenBg, borderRadius: 10, padding: "16px 20px", borderLeft: `4px solid ${C.green}` }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", marginBottom: 6 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#065f46" }}>Breakfast Revenue ↑ in Delhi NCR</div>
                  <span style={{ fontSize: 11, fontWeight: 600, color: C.green, background: "#fff", padding: "2px 10px", borderRadius: 12 }}>Z = +1.94σ</span>
                </div>
                <div style={{ fontSize: 13, color: "#065f46", lineHeight: 1.5 }}>
                  Breakfast category revenue up 18% vs 4-week baseline across 28 NCR stores. Driver: "McCafe Enthusiast" persona showing 22% higher visit frequency post-SMS campaign (12 Apr). Recommended: scale campaign to Punjab + Rajasthan.
                </div>
                <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                  <button style={{ padding: "6px 16px", borderRadius: 6, fontSize: 12, fontWeight: 600, background: C.accent, color: "#fff", border: "none", cursor: "pointer" }}>Scale to Other Regions</button>
                  <button style={{ padding: "6px 16px", borderRadius: 6, fontSize: 12, fontWeight: 600, background: C.card, color: C.text, border: `1px solid ${C.border}`, cursor: "pointer" }}>View Responder Analysis</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main App ───
const SIDEBAR_ITEMS = [
  { key: "profile", icon: Users, label: "Customer 360" },
  { key: "personas", icon: Target, label: "Personas" },
  { key: "stores", icon: Store, label: "Store Intelligence" },
];

const SIDEBAR_INACTIVE = [
  { icon: GitBranch, label: "Journeys" },
  { icon: Megaphone, label: "Campaigns" },
  { icon: Layers, label: "Segments" },
  { icon: Eye, label: "Funnels" },
  { icon: Settings, label: "Settings" },
];

export default function App() {
  const [view, setView] = useState("profile");

  const viewTitles = { profile: "Customer 360", personas: "Personas & Insights", stores: "Store Intelligence" };

  return (
    <div style={{ display: "flex", height: "100vh", fontFamily: "'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", background: C.bg, overflow: "hidden" }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />

      {/* Sidebar */}
      <div style={{ width: 56, background: C.sidebar, display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 14, paddingBottom: 14, flexShrink: 0 }}>
        {/* Logo */}
        <div style={{ width: 34, height: 34, borderRadius: 8, background: C.accent, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 800, fontSize: 14, marginBottom: 20 }}>W</div>
        {/* Active nav */}
        {SIDEBAR_ITEMS.map(item => (
          <SidebarIcon key={item.key} icon={item.icon} label={item.label} active={view === item.key} onClick={() => setView(item.key)} />
        ))}
        <div style={{ width: 28, height: 1, background: "#3a3a55", margin: "10px 0" }} />
        {/* Inactive nav */}
        {SIDEBAR_INACTIVE.map((item, i) => (
          <SidebarIcon key={i} icon={item.icon} label={item.label} active={false} onClick={() => {}} />
        ))}
      </div>

      {/* Main */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {/* Header */}
        <div style={{ height: 52, background: C.card, borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 24px", flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 14, fontWeight: 700, color: C.text }}>WebEngage</span>
            <span style={{ fontSize: 12, fontWeight: 600, color: C.accent, background: C.accentLight, padding: "2px 10px", borderRadius: 12 }}>Black</span>
            <span style={{ fontSize: 13, color: C.textTer, marginLeft: 8 }}>·</span>
            <span style={{ fontSize: 13, color: C.textSec, marginLeft: 8 }}>{viewTitles[view]}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <span style={{ fontSize: 12, color: C.textSec, background: C.borderLight, padding: "4px 12px", borderRadius: 6 }}>McDonald's India — North & East</span>
            <Search size={18} color={C.textSec} style={{ cursor: "pointer" }} />
            <Bell size={18} color={C.textSec} style={{ cursor: "pointer" }} />
          </div>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflow: "auto", padding: 20 }}>
          {view === "profile" && <CustomerProfileView />}
          {view === "personas" && <PersonasView />}
          {view === "stores" && <StoreIntelligenceView />}
        </div>
      </div>
    </div>
  );
}
