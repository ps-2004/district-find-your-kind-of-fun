import React, { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { GROUP_TYPES } from '../data/experiences';
import { useApp } from '../context/AppContext';
import { useRouter } from '../context/RouterContext';
import { GroupType } from '../types';
import { Modal } from './Modal';

export const AddToPlanModal: React.FC = () => {
  const {
    planModalExperienceId,
    closeAddToPlanModal,
    getExperienceById,
    plans,
    addExperienceToPlan,
    removeExperienceFromPlan,
    createPlan,
  } = useApp();
  const { navigate } = useRouter();

  const [creating, setCreating] = useState(false);
  const [newPlanName, setNewPlanName] = useState('');
  const [newPlanDate, setNewPlanDate] = useState('This Weekend');
  const [newPlanGroup, setNewPlanGroup] = useState<GroupType>('Friends');

  const experience = planModalExperienceId ? getExperienceById(planModalExperienceId) : undefined;

  if (!experience) return null;

  const handleCreateAndAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlanName.trim()) return;
    createPlan({
      name: newPlanName,
      outingDate: newPlanDate,
      groupType: newPlanGroup,
      groupSize: newPlanGroup === 'Couple' ? 2 : newPlanGroup === 'Solo' ? 1 : 4,
      budgetPerPerson: Math.max(500, experience.price + 200),
      experienceIds: [experience.id],
    });
    setNewPlanName('');
    setCreating(false);
  };

  return (
    <Modal
      isOpen={Boolean(planModalExperienceId)}
      onClose={closeAddToPlanModal}
      title="Add to Group Plan"
      subtitle={`${experience.title} · ${experience.city}`}
      footer={
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              closeAddToPlanModal();
              navigate('/plans');
            }}
            className="text-sm font-medium text-[var(--text-ink)] underline underline-offset-4 hover:text-[var(--accent)] cursor-pointer"
          >
            Open Group Plans
          </button>
          <button
            type="button"
            onClick={closeAddToPlanModal}
            className="min-h-[42px] px-5 py-2 rounded-xl bg-[var(--text-ink)] text-[var(--bg-canvas)] text-sm font-medium hover:opacity-90 cursor-pointer"
          >
            Done
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {plans.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[var(--text-muted)]">Choose a plan</p>
            {plans.map((plan) => {
              const included = plan.experienceIds.includes(experience.id);
              return (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() =>
                    included
                      ? removeExperienceFromPlan(plan.id, experience.id)
                      : addExperienceToPlan(plan.id, experience.id)
                  }
                  className={`w-full flex items-center justify-between gap-3 p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    included
                      ? 'border-[var(--text-ink)] bg-[var(--bg-canvas)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--text-ink)]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--text-ink)] truncate">
                      {plan.name}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      {plan.outingDate} · {plan.groupSize} people · {plan.experienceIds.length}{' '}
                      {plan.experienceIds.length === 1 ? 'option' : 'options'}
                    </p>
                  </div>
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                      included
                        ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                        : 'border-[var(--border-hairline)] text-transparent'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {!creating ? (
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl border border-dashed border-[var(--border-hairline)] text-sm font-medium text-[var(--text-ink)] hover:border-[var(--text-ink)] hover:bg-[var(--bg-canvas)] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create a new outing plan</span>
          </button>
        ) : (
          <form
            onSubmit={handleCreateAndAdd}
            className="p-4 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] space-y-3"
          >
            <p className="text-xs font-semibold text-[var(--text-ink)]">New outing plan</p>
            <div>
              <label htmlFor="quick-plan-name" className="block text-xs text-[var(--text-muted)] mb-1">
                Plan name
              </label>
              <input
                id="quick-plan-name"
                type="text"
                required
                value={newPlanName}
                onChange={(e) => setNewPlanName(e.target.value)}
                placeholder="e.g., Friday Night After Exams"
                className="w-full min-h-[42px] px-3 py-2 text-sm bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="quick-plan-date" className="block text-xs text-[var(--text-muted)] mb-1">
                  Target date
                </label>
                <input
                  id="quick-plan-date"
                  type="text"
                  value={newPlanDate}
                  onChange={(e) => setNewPlanDate(e.target.value)}
                  className="w-full min-h-[40px] px-3 py-2 text-sm bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)]"
                />
              </div>
              <div>
                <label htmlFor="quick-plan-group" className="block text-xs text-[var(--text-muted)] mb-1">
                  Group
                </label>
                <select
                  id="quick-plan-group"
                  value={newPlanGroup}
                  onChange={(e) => setNewPlanGroup(e.target.value as GroupType)}
                  className="w-full min-h-[40px] px-3 py-2 text-sm bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)]"
                >
                  {GROUP_TYPES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                className="flex-1 min-h-[40px] px-4 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold cursor-pointer"
              >
                Create & Add
              </button>
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="min-h-[40px] px-3 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-sm text-[var(--text-muted)] hover:text-[var(--text-ink)] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
};
