# Lending Risk Mathematics & Safety Bounds

Formal mathematical specification of the `defi-rwa` lending risk engine, dual-slope interest rate curve, compound index accrual, health factor, and liquidation mechanics.

All formulas mirror the Soroban Rust implementation in [`apps/contracts/contracts/defi-rwa/src/`](../../apps/contracts/contracts/defi-rwa/src/).

---

## 1. Fixed-Point Representation & Constants

All rates, ratios, and normalized values use signed 128-bit fixed-point arithmetic (`i128`) scaled by $P = 10^{18}$ (`PRECISION`), truncating toward zero on integer division:

| Constant | Symbol | Value | Source |
| --- | --- | --- | --- |
| Fixed-point scale | $P$ | $10^{18}$ | `lending/interest.rs::PRECISION` |
| Seconds per year | $S_{\text{yr}}$ | $31{,}536{,}000$ ($365 \times 86{,}400$) | `lending/interest.rs::SECONDS_PER_YEAR` |
| Maximum borrow APR cap | $R_{\max}$ | $0.50 \times P$ ($50\%$) | `lending/interest.rs::MAX_BORROW_RATE` |
| Borrow origination minimum HF | $HF_{\min}$ | $1.50 \times P$ ($1.50$) | `lib.rs::borrow` (`15 * PRECISION / 10`) |
| Liquidation trigger HF | $HF_{\text{liq}}$ | $1.00 \times P$ ($1.00$) | `lib.rs::liquidate` (`hf < PRECISION`) |
| Reserve factor denominator | $B_{\text{bps}}$ | $10{,}000$ (basis points) | `lib.rs::accrue_interest_internal` |

---

## 2. Pool Utilization

Given total pool deposits $D = \text{total\_deposits}$ and total outstanding borrows $B = \text{total\_borrows}$ (`lending/pool.rs::PoolStorage::calculate_utilization`):

$$
U = \begin{cases}
0 & \text{if } D = 0 \\
\left\lfloor \dfrac{B \cdot P}{D} \right\rfloor & \text{if } D > 0
\end{cases}
$$

---

## 3. Dual-Slope Interest Rate Curve

Each pool configures an `InterestRateModel` (`lending/interest.rs`) with base rate $R_0$, pre-kink slope $R_1$, post-kink slope $R_2$, and optimal utilization $U_{\text{optimal}}$.

Default parameters (`InterestRateModel::default()`):

- $R_0 = 0.02 \cdot P$ ($2\%$)
- $R_1 = 0.04 \cdot P$ ($4\%$)
- $R_2 = 0.75 \cdot P$ ($75\%$)
- $U_{\text{optimal}} = 0.80 \cdot P$ ($80\%$)

### 3.1 Uncapped Dual-Slope Borrow APR

$$
R_{\text{raw}}(U) = \begin{cases}
R_0 + \dfrac{U}{U_{\text{optimal}}} R_1 & \text{if } U \le U_{\text{optimal}} \\[10pt]
R_0 + R_1 + \dfrac{U - U_{\text{optimal}}}{1 - U_{\text{optimal}}} R_2 & \text{if } U > U_{\text{optimal}}
\end{cases}
$$

### 3.2 Hard-Capped Borrow APR (Debt-Spiral Bound)

To prevent runaway debt spirals under extreme utilization, `calculate_borrow_rate` enforces a hard ceiling at $R_{\max} = 50\%$:

$$
R_{\text{borrow}}(U) = \min\!\big(R_{\text{raw}}(U),\; R_{\max}\big)
$$

With default parameters, $R_{\text{raw}}(U)$ reaches $R_{\max} = 50\%$ at:

$$
U_{\text{cap}} = U_{\text{optimal}} + \frac{R_{\max} - (R_0 + R_1)}{R_2}(1 - U_{\text{optimal}}) = 0.80 + \frac{0.44}{0.75}(0.20) \approx 91.733\%
$$

For all $U \in [U_{\text{cap}}, 100\%]$, $R_{\text{borrow}}(U)$ is clamped at $50.00\%$.

### 3.3 Supply APR & Reserve Allocation

Given reserve factor $f_r \in [0, 1]$ (stored on `LendingPool.reserve_factor` in basis points, converted via $f_r = \frac{\text{reserve\_factor} \cdot P}{10{,}000}$):

$$
R_{\text{supply}}(U) = R_{\text{borrow}}(U) \cdot U \cdot (1 - f_r)
$$

### 3.4 Compound Interest Index Accrual

Over elapsed time $\Delta t = t_{\text{now}} - t_{\text{last}}$ seconds (`lending/interest.rs::InterestStorage::calculate_new_index`):

$$
r_{\text{sec}} = \left\lfloor \frac{R_{\text{borrow}}}{S_{\text{yr}}} \right\rfloor, \qquad
I_{\text{new}} = I_{\text{curr}} \cdot \left(1 + r_{\text{sec}}\right)^{\Delta t}
$$

Computed via binary exponentiation (`pow_fixed`) in $P$-scaled fixed-point arithmetic. Accrued pool interest and protocol reserves are:

$$
\Delta B = \left\lfloor \frac{B \cdot (I_{\text{new}} - I_{\text{curr}})}{I_{\text{curr}}} \right\rfloor, \qquad
\Delta \text{Reserves} = \left\lfloor \frac{\Delta B \cdot f_r}{P} \right\rfloor
$$

---

## 4. Health Factor, Collateral Haircuts & Liquidation Mechanics

### 4.1 Collateral Valuation & Haircut

Given oracle price $P_{\text{oracle}}$ (in $P$ units) and deposited collateral quantity $Q_c$:

$$
V_c = \left\lfloor \frac{P_{\text{oracle}} \cdot Q_c}{P} \right\rfloor
$$

The pool defines:

- **Collateral factor** ($\text{CF}$): maximum borrowing power ratio (LTV cap).
- **Liquidation threshold** ($\text{LT}$): risk-adjusted collateral ratio applied in health factor checks, implying an effective **collateral haircut** of:

$$
h_c = 1 - \frac{\text{LT}}{P}
$$

### 4.2 Health Factor

Implemented in `lending/positions.rs::PositionStorage::calculate_health_factor`:

$$
HF = \begin{cases}
\text{i128::MAX} & \text{if } V_d = 0 \\[6pt]
\left\lfloor \dfrac{V_c \cdot \text{LT}}{V_d} \right\rfloor & \text{if } V_d > 0
\end{cases}
$$

where $V_d$ is the borrower's current debt (`calculate_current_debt`), including accrued interest.

### 4.3 Safety Bounds & Liquidation Conditions

| State | Condition | Protocol Action |
| --- | --- | --- |
| Safe to originate new borrow | $HF \ge 1.50 \cdot P$ | `borrow()` succeeds (`lib.rs`) |
| Warning zone (no new borrow) | $1.00 \cdot P \le HF < 1.50 \cdot P$ | `borrow()` reverts; `liquidate()` reverts |
| Liquidatable (solvent seizure) | $\text{LT} \cdot P \le HF < 1.00 \cdot P$ (i.e. $V_c \ge V_d$) | `liquidate()` succeeds; liquidator repays $V_d$ and seizes $Q_c$ |
| Underwater (insolvent / bad debt) | $HF < \text{LT} \cdot P$ (i.e. $V_c < V_d$) | `liquidate()` repays $V_d$ for $V_c < V_d$, creating bad-debt shortfall $V_d - V_c$ |

### 4.4 Liquidator Incentive Bonus Bounds

In `lib.rs::liquidate`, the liquidator repays `total_debt` ($V_d$) and seizes `position.collateral_amount` ($Q_c$, valued at $V_c$).

- **Configured penalty parameter:** `pool.liquidation_penalty` ($\beta_{\text{liq}}$) bounds the target incentive premium in pool configuration.
- **Implied gross liquidator bonus at execution:**

$$
\text{Bonus}_{\text{gross}} = \frac{V_c - V_d}{V_d} = \frac{HF}{\text{LT}} - 1
$$

- **Upper bound at the liquidation boundary ($HF \to 1.00^-$):**

$$
\text{Bonus}_{\max} = \frac{1}{\text{LT}} - 1
$$

- **Break-even floor:** liquidations remain profitable for external keepers only while $V_c > V_d \iff HF > \text{LT}$. Below $HF = \text{LT}$, the position is **underwater** ($\text{Bonus}_{\text{gross}} < 0$) and requires protocol reserve/insurance backstop coverage.

---

## 5. Sample Calculation Tables & Numeric Edge Cases

### 5.1 Interest Rate Curve (Default Model: $R_0 = 2\%$, $R_1 = 4\%$, $R_2 = 75\%$, $U_{\text{optimal}} = 80\%$, $f_r = 10\%$, $R_{\max} = 50\%$)

| Scenario | Utilization $U$ | Uncapped $R_{\text{raw}}$ | Effective $R_{\text{borrow}}$ | Supply APR $R_{\text{supply}}$ | Notes |
| --- | --- | --- | --- | --- | --- |
| Idle pool | $0.00\%$ | $2.00\%$ | $2.00\%$ | $0.00\%$ | Floor at $R_0$ |
| Mid pre-kink | $40.00\%$ | $4.00\%$ | $4.00\%$ | $1.44\%$ | Linear slope $R_1$ |
| Exact kink | $80.00\%$ | $6.00\%$ | $6.00\%$ | $4.32\%$ | $R_0 + R_1$ |
| Post-kink (uncapped) | $90.00\%$ | $43.50\%$ | $43.50\%$ | $35.235\%$ | Steep slope $R_2$ active |
| Cap threshold | $91.733\%$ | $50.00\%$ | $50.00\%$ | $41.28\%$ | Hits `MAX_BORROW_RATE` |
| Full utilization | $100.00\%$ | $81.00\%$ | $50.00\%$ | $45.00\%$ | Clamped from $81\%$ to $50\%$ |

### 5.2 Health Factor & Liquidation Edge Cases ($\text{LT} = 0.80$, Haircut $h_c = 20\%$)

| Scenario | Collateral $V_c$ | Debt $V_d$ | Health Factor $HF$ | Eligible to Borrow? | Eligible to Liquidate? | Liquidator Net PnL ($V_c - V_d$) |
| --- | --- | --- | --- | --- | --- | --- |
| Zero debt | $\$10{,}000$ | $\$0$ | $\infty$ (`i128::MAX`) | Yes | No | N/A |
| Origination boundary | $\$15{,}000$ | $\$8{,}000$ | $1.500$ | Yes ($HF \ge 1.50$) | No | N/A |
| Warning zone | $\$12{,}000$ | $\$8{,}000$ | $1.200$ | No ($HF < 1.50$) | No ($HF \ge 1.00$) | N/A |
| Just liquidatable | $\$9{,}900$ | $\$8{,}000$ | $0.990$ | No | **Yes** ($HF < 1.00$) | $+\$1{,}900$ ($+23.75\%$) |
| Break-even boundary | $\$8{,}000$ | $\$8{,}000$ | $0.800$ | No | **Yes** ($HF < 1.00$) | $\$0$ ($0.00\%$) |
| Underwater debt | $\$6{,}500$ | $\$8{,}000$ | $0.650$ | No | **Yes** (insolvent) | $-\$1{,}500$ (bad debt) |
