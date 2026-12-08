//! Integration tests for the `defi-rwa` bad-debt socialized insurance pool:
//! - Reserve fund accumulation from protocol interest rate spreads
//! - Full and partial deficit absorption during underwater liquidations
//! - Zero-deficit preservation when collateral covers debt
//! - Access control invariants preventing arbitrary reserve drainage

use rwa_defi_contract::{
    PoolStorage, PropertyTokenContract, PropertyTokenContractClient, PRECISION,
};
use sep_40_oracle::{Asset, PriceData};
use soroban_sdk::{
    contract, contractimpl,
    testutils::{Address as _, Ledger as _},
    token::StellarAssetClient,
    Address, Env, String, Symbol,
};

#[contract]
pub struct TestOracle;

#[contractimpl]
impl TestOracle {
    pub fn set_price(env: Env, asset: Address, price: i128, timestamp: u64) {
        env.storage().persistent().set(
            &(Symbol::new(&env, "price"), asset),
            &PriceData { price, timestamp },
        );
    }

    pub fn lastprice(env: Env, asset: Asset) -> Option<PriceData> {
        match asset {
            Asset::Stellar(addr) => env
                .storage()
                .persistent()
                .get(&(Symbol::new(&env, "price"), addr)),
            Asset::Other(_) => None,
        }
    }

    pub fn decimals(_env: Env) -> u32 {
        18
    }
    pub fn resolution(_env: Env) -> u32 {
        1
    }
    pub fn base(env: Env) -> Asset {
        Asset::Other(Symbol::new(&env, "USD"))
    }
    pub fn assets(env: Env) -> soroban_sdk::Vec<Asset> {
        soroban_sdk::Vec::new(&env)
    }
}

struct Harness<'a> {
    env: Env,
    borrower: Address,
    liquidator: Address,
    pool_id: String,
    collateral_address: Address,
    oracle_id: Address,
    contract_id: Address,
    client: PropertyTokenContractClient<'a>,
}

fn setup_harness() -> Harness<'static> {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().set_timestamp(1_700_000_000);

    let admin = Address::generate(&env);
    let depositor = Address::generate(&env);
    let borrower = Address::generate(&env);
    let liquidator = Address::generate(&env);

    let usdc_admin = Address::generate(&env);
    let usdc_sac = env.register_stellar_asset_contract_v2(usdc_admin);
    let usdc_address = usdc_sac.address();
    let usdc = StellarAssetClient::new(&env, &usdc_address);

    let col_admin = Address::generate(&env);
    let col_sac = env.register_stellar_asset_contract_v2(col_admin);
    let collateral_address = col_sac.address();
    let col = StellarAssetClient::new(&env, &collateral_address);

    let contract_id = env.register(PropertyTokenContract, (&admin,));
    let client = PropertyTokenContractClient::new(&env, &contract_id);
    let oracle_id = env.register(TestOracle, ());

    client.set_oracle(&oracle_id, &admin);
    client.set_oracle_config(&admin, &(365 * 86_400), &0);

    let pool_id = String::from_str(&env, "USDC-POOL");
    client.create_pool(
        &admin,
        &pool_id,
        &String::from_str(&env, "USDC Lending Pool"),
        &String::from_str(&env, "USDC"),
        &usdc_address,
        &750_000_000_000_000_000_i128, // 75% CF
        &800_000_000_000_000_000_i128, // 80% LT
        &50_000_000_000_000_000_i128,  // 5% penalty
        &1000_u32,                     // 10% reserve factor
    );

    // Initial collateral price = $1.00
    env.as_contract(&oracle_id, || {
        TestOracle::set_price(
            env.clone(),
            collateral_address.clone(),
            PRECISION,
            env.ledger().timestamp(),
        );
    });

    usdc.mint(&depositor, &50_000_000_000);
    usdc.mint(&liquidator, &50_000_000_000);
    col.mint(&borrower, &50_000_000_000);

    client.deposit(&depositor, &pool_id, &10_000_000_000);

    Harness {
        env,
        borrower,
        liquidator,
        pool_id,
        collateral_address,
        oracle_id,
        contract_id,
        client,
    }
}

#[test]
fn test_reserve_fund_accumulates_from_interest_spread() {
    let h = setup_harness();
    // Borrow 1,000 USDC backed by 2,000 collateral @ $1.00
    h.client.borrow(
        &h.borrower,
        &h.pool_id,
        &1_000_000_000,
        &h.collateral_address,
        &2_000_000_000,
    );

    assert_eq!(h.client.get_insurance_reserves(&h.pool_id), 0);

    // Advance 180 days and accrue interest
    let t_after = h.env.ledger().timestamp() + 180 * 86_400;
    h.env.ledger().set_timestamp(t_after);
    h.client.accrue_interest(&h.pool_id);

    let reserves = h.client.get_insurance_reserves(&h.pool_id);
    assert!(
        reserves > 0,
        "protocol interest spread must accumulate into insurance reserves"
    );
    // Verify reserve accounting helper agrees with contract view
    let stored = h.env.as_contract(&h.contract_id, || {
        PoolStorage::get_reserves(&h.env, &h.pool_id)
    });
    assert_eq!(reserves, stored);
}

#[test]
fn test_underwater_liquidation_absorbs_full_deficit_from_insurance_reserve() {
    let h = setup_harness();
    // Borrow 1,000 USDC backed by 2,000 collateral @ $1.00
    h.client.borrow(
        &h.borrower,
        &h.pool_id,
        &1_000_000_000,
        &h.collateral_address,
        &2_000_000_000,
    );

    // Seed 500 USDC into the pool's insurance reserve
    h.env.as_contract(&h.contract_id, || {
        PoolStorage::add_reserves(&h.env, &h.pool_id, 500_000_000);
    });
    assert_eq!(h.client.get_insurance_reserves(&h.pool_id), 500_000_000);

    // Price crash: collateral drops from $1.00 to $0.40 => collateral value = 800 < 1,000 debt
    // Deficit = 1,000 - 800 = 200 USDC
    h.env.as_contract(&h.oracle_id, || {
        TestOracle::set_price(
            h.env.clone(),
            h.collateral_address.clone(),
            400_000_000_000_000_000, // $0.40
            h.env.ledger().timestamp(),
        );
    });

    assert!(h.client.is_liquidatable(&h.borrower, &h.pool_id));
    h.client.liquidate(&h.liquidator, &h.borrower, &h.pool_id);

    // 200 USDC deficit absorbed from 500 USDC reserve => 300 USDC remaining
    assert_eq!(h.client.get_insurance_reserves(&h.pool_id), 300_000_000);
    assert_eq!(h.client.get_total_borrows(&h.pool_id), 0);
}

#[test]
fn test_absorb_deficit_clamps_to_available_reserves_without_underflow() {
    let h = setup_harness();
    h.env.as_contract(&h.contract_id, || {
        // Non-positive add_reserves is a no-op
        PoolStorage::add_reserves(&h.env, &h.pool_id, 0);
        PoolStorage::add_reserves(&h.env, &h.pool_id, -100);
        assert_eq!(PoolStorage::get_reserves(&h.env, &h.pool_id), 0);

        // Seed 150 USDC, absorb 0 or negative => no-op
        PoolStorage::add_reserves(&h.env, &h.pool_id, 150_000_000);
        assert_eq!(PoolStorage::absorb_deficit(&h.env, &h.pool_id, 0), (0, 0));
        assert_eq!(PoolStorage::absorb_deficit(&h.env, &h.pool_id, -5), (0, 0));
        assert_eq!(PoolStorage::get_reserves(&h.env, &h.pool_id), 150_000_000);

        // Deficit of 400 exceeds 150 reserve => absorbs 150, leaves 250 uncovered, reserve = 0
        let (absorbed, uncovered) = PoolStorage::absorb_deficit(&h.env, &h.pool_id, 400_000_000);
        assert_eq!(absorbed, 150_000_000);
        assert_eq!(uncovered, 250_000_000);
        assert_eq!(PoolStorage::get_reserves(&h.env, &h.pool_id), 0);
    });
}

#[test]
fn test_overcollateralized_liquidation_leaves_insurance_reserve_untouched() {
    let h = setup_harness();
    // Borrow 1,000 USDC backed by 2,000 collateral @ $1.00
    h.client.borrow(
        &h.borrower,
        &h.pool_id,
        &1_000_000_000,
        &h.collateral_address,
        &2_000_000_000,
    );
    h.env.as_contract(&h.contract_id, || {
        PoolStorage::add_reserves(&h.env, &h.pool_id, 250_000_000);
    });

    // Collateral drops to $0.55 => value = 1,100 (> 1,000 debt), but HF = (1,100 * 0.8)/1,000 = 0.88 < 1.0
    h.env.as_contract(&h.oracle_id, || {
        TestOracle::set_price(
            h.env.clone(),
            h.collateral_address.clone(),
            550_000_000_000_000_000, // $0.55
            h.env.ledger().timestamp(),
        );
    });

    assert!(h.client.is_liquidatable(&h.borrower, &h.pool_id));
    h.client.liquidate(&h.liquidator, &h.borrower, &h.pool_id);

    // No deficit since collateral value (1,100) >= debt (1,000) => reserve untouched
    assert_eq!(h.client.get_insurance_reserves(&h.pool_id), 250_000_000);
}

#[test]
#[should_panic(expected = "Position is not eligible for liquidation")]
fn test_healthy_position_cannot_draw_from_insurance_reserve_via_liquidate() {
    let h = setup_harness();
    h.client.borrow(
        &h.borrower,
        &h.pool_id,
        &1_000_000_000,
        &h.collateral_address,
        &2_000_000_000,
    );
    h.env.as_contract(&h.contract_id, || {
        PoolStorage::add_reserves(&h.env, &h.pool_id, 500_000_000);
    });

    // Healthy position (HF = 1.6 >= 1.0) must reject liquidation so reserves cannot be drained
    h.client.liquidate(&h.liquidator, &h.borrower, &h.pool_id);
}
