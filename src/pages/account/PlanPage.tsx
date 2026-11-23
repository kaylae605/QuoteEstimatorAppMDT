import { useStore } from '../../data/store';
import { PageHeader } from '../../components/Layout';
import { Pill, useToast } from '../../components/ui';
import { monthKey, monthName } from '../../lib/format';
import { PLANS, getPlan } from '../../lib/plans';

export function PlanPage() {
  const { state, setPlan } = useStore();
  const toast = useToast();
  const current = getPlan(state.profile.planId);
  const thisMonth = monthKey(new Date());
  const used = state.activity.filter((e) => e.type === 'ai_estimate' && monthKey(e.at) === thisMonth).length;
  const limit = current.monthlyQuotes;

  return (
    <>
      <PageHeader title="Manage your Plan" subtitle="Quotes, pricing and billing" back="/account" />
      <div className="page-body">
        <section className="card" style={{ gap: 8 }}>
          <span className="eyebrow">Quotes used · {monthName(thisMonth)}</span>
          <div className="row">
            <span style={{ fontSize: 30, fontWeight: 700 }}>
              {used}
              <span className="muted" style={{ fontSize: 18, fontWeight: 600 }}>
                {' '}
                / {limit ?? '∞'}
              </span>
            </span>
            <Pill tone="brand" round>
              {current.name}
            </Pill>
          </div>
          {limit !== null && (
            <div className="meter" role="progressbar" aria-valuenow={used} aria-valuemax={limit}>
              <div className="meter__fill" style={{ width: `${Math.min(100, (used / limit) * 100)}%` }} />
            </div>
          )}
          <span className="text-sm secondary">
            {limit === null ? 'Unlimited AI quotes on your plan.' : `${Math.max(0, limit - used)} quotes remaining. Resets on the 1st.`}
          </span>
        </section>

        {PLANS.map((plan) => {
          const active = plan.id === current.id;
          return (
            <section
              key={plan.id}
              className="card"
              style={{ gap: 6, borderColor: active ? 'var(--brand)' : undefined, borderWidth: active ? 2 : 1 }}
            >
              <div className="row">
                <h2 style={{ fontSize: 17, fontWeight: 700 }}>{plan.name}</h2>
                {active && <Pill tone="brand">Current plan</Pill>}
              </div>
              <div className="row">
                <span style={{ fontSize: 26, fontWeight: 700 }}>
                  ${plan.monthlyPrice}
                  <span className="text-md muted medium">/mo</span>
                </span>
                <span className="text-md semibold">{plan.monthlyQuotes === null ? 'Unlimited quotes' : `${plan.monthlyQuotes} quotes / month`}</span>
              </div>
              <span className="text-sm secondary">{plan.blurb}</span>
              {!active && (
                <button
                  type="button"
                  className="btn btn--soft"
                  style={{ marginTop: 6 }}
                  onClick={() => {
                    setPlan(plan.id);
                    toast(`Switched to ${plan.name}`);
                  }}
                >
                  {plan.monthlyPrice > current.monthlyPrice ? 'Upgrade' : 'Switch'} to {plan.name}
                </button>
              )}
            </section>
          );
        })}
        <p className="text-xs muted center">Billing isn't connected yet. Switching plans here only changes your quote limit.</p>
      </div>
    </>
  );
}
