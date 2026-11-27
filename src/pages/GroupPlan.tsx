import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Plus,
  Share2,
  Star,
  ThumbsUp,
  Trash2,
  Users,
} from 'lucide-react';
import { ExperienceImage } from '../components/ExperienceImage';
import { Modal } from '../components/Modal';
import { useApp } from '../context/AppContext';
import { useRouter } from '../context/RouterContext';
import { GROUP_TYPES } from '../data/experiences';
import { Experience, GroupType } from '../types';
import { formatINR } from '../utils/filtering';

export const GroupPlan: React.FC = () => {
  const {
    experiences,
    plans,
    selectedCity,
    createPlan,
    updatePlan,
    deletePlan,
    addExperienceToPlan,
    removeExperienceFromPlan,
    setPreferredPlanExperience,
    toggleVotePlanExperience,
    updatePlanNotes,
    showToast,
  } = useApp();
  const { navigate } = useRouter();

  const [selectedPlanId, setSelectedPlanId] = useState<string>(() => plans[0]?.id ?? '');
  const [createOpen, setCreateOpen] = useState(false);
  const [addPickerOpen, setAddPickerOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');

  // Create form state
  const [newName, setNewName] = useState('');
  const [newDate, setNewDate] = useState('Sat, 28 Nov');
  const [newGroupType, setNewGroupType] = useState<GroupType>('Friends');
  const [newGroupSize, setNewGroupSize] = useState<number>(4);
  const [newBudgetPerPerson, setNewBudgetPerPerson] = useState<number>(1000);
  const [newNotes, setNewNotes] = useState('');

  const activePlan = useMemo(
    () => plans.find((p) => p.id === selectedPlanId) ?? plans[0] ?? null,
    [plans, selectedPlanId]
  );

  const planExperiences = useMemo(() => {
    if (!activePlan) return [];
    return activePlan.experienceIds
      .map((id) => experiences.find((e) => e.id === id))
      .filter((e): e is Experience => Boolean(e));
  }, [activePlan, experiences]);

  const pickerResults = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    return experiences
      .filter((exp) => exp.status !== 'Paused')
      .filter((exp) => {
        if (!q) return true;
        return (
          exp.title.toLowerCase().includes(q) ||
          exp.city.toLowerCase().includes(q) ||
          exp.category.toLowerCase().includes(q) ||
          exp.location.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (a.city === selectedCity ? -1 : b.city === selectedCity ? 1 : 0));
  }, [experiences, pickerQuery, selectedCity]);

  const topVotedInfo = useMemo(() => {
    if (!activePlan || planExperiences.length === 0) {
      return { maxVotes: 0, topIds: new Set<string>() };
    }
    const counts = planExperiences.map((exp) => ({
      id: exp.id,
      votes: activePlan.votes?.[exp.id] ?? 0,
    }));
    const maxVotes = Math.max(...counts.map((c) => c.votes), 0);
    const topIds = new Set(
      maxVotes > 0 ? counts.filter((c) => c.votes === maxVotes).map((c) => c.id) : []
    );
    return { maxVotes, topIds };
  }, [activePlan, planExperiences]);

  const handleCreatePlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created = createPlan({
      name: newName,
      outingDate: newDate,
      groupType: newGroupType,
      groupSize: newGroupSize,
      budgetPerPerson: newBudgetPerPerson,
      notes: newNotes,
    });
    setSelectedPlanId(created.id);
    setNewName('');
    setNewNotes('');
    setNewGroupSize(4);
    setNewBudgetPerPerson(1000);
    setCreateOpen(false);
  };

  const handleConfirmDeletePlan = () => {
    if (!activePlan) return;
    const remaining = plans.filter((p) => p.id !== activePlan.id);
    deletePlan(activePlan.id);
    setSelectedPlanId(remaining[0]?.id ?? '');
    setDeleteConfirmOpen(false);
  };

  const preferredExperience = planExperiences.find(
    (e) => e.id === activePlan?.preferredExperienceId
  );

  const estimatedPerPerson = useMemo(() => {
    if (preferredExperience) return preferredExperience.price;
    if (planExperiences.length === 0) return 0;
    const sum = planExperiences.reduce((acc, e) => acc + e.price, 0);
    return Math.round(sum / planExperiences.length);
  }, [preferredExperience, planExperiences]);

  const groupSize = activePlan?.groupSize ?? 4;
  const budgetPerPerson = activePlan?.budgetPerPerson ?? 1000;
  const estimatedGroupTotal = estimatedPerPerson * groupSize;
  const targetGroupBudget = budgetPerPerson * groupSize;

  const handleSharePlan = async () => {
    if (!activePlan) return;
    const lines = [
      `DISTRICT Outing Plan: ${activePlan.name}`,
      `When: ${activePlan.outingDate} · ${activePlan.groupType} (${groupSize} members) · Target budget: ${formatINR(budgetPerPerson)}/person`,
      '',
      'Shortlisted options:',
      ...planExperiences.map((exp, idx) => {
        const voteCount = activePlan.votes?.[exp.id] ?? 0;
        const badge =
          exp.id === activePlan.preferredExperienceId ? ' [Preferred Pick]' : '';
        return `${idx + 1}. ${exp.title} (${exp.location}, ${exp.city}) — ${formatINR(exp.price)}/person · ${voteCount} ${voteCount === 1 ? 'vote' : 'votes'}${badge}`;
      }),
      preferredExperience
        ? `\nTop pick right now: ${preferredExperience.title} (Est. group total: ${formatINR(preferredExperience.price * groupSize)})`
        : '',
      `\nView plan: ${window.location.origin}/plans`,
    ].filter(Boolean);

    const text = lines.join('\n');

    try {
      if (navigator.share) {
        await navigator.share({
          title: activePlan.name,
          text,
        });
        showToast('Shared outing plan');
      } else {
        await navigator.clipboard.writeText(text);
        showToast('Plan summary copied to clipboard — paste in your group chat!');
      }
    } catch {
      try {
        await navigator.clipboard.writeText(text);
        showToast('Plan summary copied to clipboard');
      } catch {
        showToast('Could not copy automatically — please copy from the page.');
      }
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[var(--text-muted)]">
            Collaborative outing planner <span aria-hidden="true">·</span> Shortlist, vote & budget
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[var(--text-ink)] tracking-tight">
            Group Plans
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)] max-w-2xl">
            Collect candidate experiences, track group size and total budget, vote on favorites, and
            jump straight to booking once everyone agrees.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="self-start sm:self-auto inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--text-ink)] hover:opacity-90 text-[var(--bg-canvas)] text-sm font-semibold transition-opacity whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New plan</span>
        </button>
      </div>

      {/* Plan Switcher Tabs */}
      {plans.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {plans.map((plan) => {
            const active = activePlan?.id === plan.id;
            return (
              <button
                key={plan.id}
                type="button"
                onClick={() => setSelectedPlanId(plan.id)}
                className={`min-h-[42px] px-4 py-2 rounded-xl border text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-ink)] border-[var(--border-hairline)] hover:border-[var(--text-ink)]'
                }`}
              >
                {plan.name}{' '}
                <span className={active ? 'opacity-85' : 'text-[var(--text-faint)]'}>
                  ({plan.experienceIds.length})
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Active Plan Workspace */}
      {!activePlan ? (
        <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-10 text-center max-w-xl mx-auto">
          <Users className="w-9 h-9 text-[var(--text-faint)] mx-auto mb-3" strokeWidth={1.6} />
          <h2 className="font-display text-xl font-bold text-[var(--text-ink)]">
            Create your first outing plan
          </h2>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Keep weekend options organized in one place, estimate group budgets, and vote with
            friends.
          </p>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="mt-6 min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold cursor-pointer"
          >
            Create a plan
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Plan Details & Shortlisted Experiences */}
          <div className="lg:col-span-8 space-y-5">
            <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-[var(--text-muted)]">
                    {activePlan.outingDate} <span aria-hidden="true">·</span>{' '}
                    {activePlan.groupType} outing <span aria-hidden="true">·</span>{' '}
                    <span className="tabular-nums">{groupSize} members</span>
                  </p>
                  <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-[var(--text-ink)]">
                    {activePlan.name}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setAddPickerOpen(true)}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--text-ink)] text-xs sm:text-sm font-medium text-[var(--text-ink)] cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add experience</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSharePlan}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-[var(--text-ink)] hover:opacity-90 text-[var(--bg-canvas)] text-xs sm:text-sm font-medium cursor-pointer whitespace-nowrap"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>Share plan</span>
                  </button>
                </div>
              </div>

              {/* Editable Group Parameters: Date, Group Size, Budget */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div>
                  <label
                    htmlFor="plan-date-edit"
                    className="block text-xs font-semibold text-[var(--text-muted)] mb-1"
                  >
                    Target date
                  </label>
                  <input
                    id="plan-date-edit"
                    type="text"
                    value={activePlan.outingDate}
                    onChange={(e) => updatePlan(activePlan.id, { outingDate: e.target.value })}
                    className="w-full min-h-[40px] px-3 py-2 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="plan-size-edit"
                    className="block text-xs font-semibold text-[var(--text-muted)] mb-1"
                  >
                    Group size (members)
                  </label>
                  <input
                    id="plan-size-edit"
                    type="number"
                    min={1}
                    max={25}
                    value={groupSize}
                    onChange={(e) =>
                      updatePlan(activePlan.id, {
                        groupSize: Math.max(1, Math.min(25, Number(e.target.value) || 1)),
                      })
                    }
                    className="w-full min-h-[40px] px-3 py-2 text-sm font-mono tabular-nums bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="plan-budget-edit"
                    className="block text-xs font-semibold text-[var(--text-muted)] mb-1"
                  >
                    Target budget / person (₹)
                  </label>
                  <input
                    id="plan-budget-edit"
                    type="number"
                    min={200}
                    max={20000}
                    step={100}
                    value={budgetPerPerson}
                    onChange={(e) =>
                      updatePlan(activePlan.id, {
                        budgetPerPerson: Math.max(200, Number(e.target.value) || 200),
                      })
                    }
                    className="w-full min-h-[40px] px-3 py-2 text-sm font-mono tabular-nums bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)]"
                  />
                </div>
              </div>

              {/* Editable Group Notes */}
              <div>
                <label
                  htmlFor="plan-notes"
                  className="block text-xs font-semibold text-[var(--text-muted)] mb-1.5"
                >
                  Outing notes
                </label>
                <textarea
                  id="plan-notes"
                  rows={2}
                  value={activePlan.notes}
                  onChange={(e) => updatePlanNotes(activePlan.id, e.target.value)}
                  placeholder="Add meeting point, dress code, or carpool details..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] placeholder:text-[var(--text-faint)] focus:outline-none focus:border-[var(--text-ink)] resize-none"
                />
              </div>
            </div>

            {/* Candidate Options List with Voting */}
            {planExperiences.length === 0 ? (
              <div className="bg-[var(--bg-surface)] border border-dashed border-[var(--border-hairline)] rounded-2xl p-8 text-center">
                <p className="font-display text-lg font-semibold text-[var(--text-ink)]">
                  No experiences added to this plan yet
                </p>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  Add 2 or 3 options to compare budgets and vote on a winner.
                </p>
                <button
                  type="button"
                  onClick={() => setAddPickerOpen(true)}
                  className="mt-4 min-h-[42px] px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold cursor-pointer"
                >
                  Add experiences now
                </button>
              </div>
            ) : (
              <div className="space-y-3.5">
                {planExperiences.map((exp) => {
                  const isPreferred = activePlan.preferredExperienceId === exp.id;
                  const voteCount = activePlan.votes?.[exp.id] ?? 0;
                  const userVoted = (activePlan.userVotedIds ?? []).includes(exp.id);
                  const isTopVoted = topVotedInfo.topIds.has(exp.id) && planExperiences.length > 1;
                  const withinBudget = exp.price <= budgetPerPerson;
                  return (
                    <div
                      key={exp.id}
                      className={`flex flex-col sm:flex-row gap-4 p-4 bg-[var(--bg-surface)] rounded-2xl border transition-colors ${
                        isPreferred
                          ? 'border-[var(--text-ink)]'
                          : 'border-[var(--border-hairline)]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => navigate(`/experience/${exp.id}`)}
                        className="w-full sm:w-40 aspect-[16/10] sm:aspect-[4/3] rounded-xl overflow-hidden bg-[var(--bg-subtle)] shrink-0 cursor-pointer"
                      >
                        <ExperienceImage
                          src={exp.image}
                          alt={exp.title}
                          category={exp.category}
                          className="w-full h-full object-cover"
                        />
                      </button>

                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                            <span className="truncate">
                              {exp.category} · {exp.location}, {exp.city} · {exp.distance} km
                            </span>
                            <span className="inline-flex items-center gap-1 font-medium text-[var(--text-ink)] tabular-nums shrink-0">
                              <Star className="w-3.5 h-3.5 fill-current text-[var(--text-ink)]" />
                              {exp.rating.toFixed(1)}
                            </span>
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                            <button
                              type="button"
                              onClick={() => navigate(`/experience/${exp.id}`)}
                              className="font-display text-lg font-bold text-[var(--text-ink)] hover:text-[var(--accent)] text-left cursor-pointer"
                            >
                              {exp.title}
                            </button>
                            {isTopVoted && (
                              <span className="text-xs font-semibold text-[var(--positive)]">
                                Top voted
                              </span>
                            )}
                          </div>

                          <p className="mt-1 text-xs text-[var(--text-muted)]">
                            {exp.date} · {exp.time} · {exp.duration} ·{' '}
                            <span className="font-mono font-semibold text-[var(--text-ink)] tabular-nums">
                              {formatINR(exp.price)}/person
                            </span>{' '}
                            <span className="text-[var(--text-faint)]">
                              ({formatINR(exp.price * groupSize)} for {groupSize})
                            </span>
                          </p>
                          {!withinBudget && (
                            <p className="mt-1 text-xs text-[var(--warning)]">
                              Above your {formatINR(budgetPerPerson)}/person target by{' '}
                              <span className="font-mono tabular-nums">
                                {formatINR(exp.price - budgetPerPerson)}
                              </span>
                            </p>
                          )}
                        </div>

                        <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => toggleVotePlanExperience(activePlan.id, exp.id)}
                              aria-pressed={userVoted}
                              className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                                userVoted
                                  ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                                  : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)] text-[var(--text-ink)] hover:border-[var(--text-ink)]'
                              }`}
                            >
                              <ThumbsUp className="w-3.5 h-3.5" />
                              <span>{userVoted ? 'Voted' : 'Vote'}</span>
                              <span className="font-mono tabular-nums">({voteCount})</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setPreferredPlanExperience(activePlan.id, exp.id)}
                              className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                isPreferred
                                  ? 'bg-[var(--text-ink)] text-[var(--bg-canvas)]'
                                  : 'bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-ink)] hover:border-[var(--text-ink)]'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>{isPreferred ? 'Preferred pick' : 'Set preferred'}</span>
                            </button>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={exp.status === 'Sold Out'}
                              onClick={() =>
                                navigate(
                                  `/checkout/${exp.id}?qty=${Math.min(10, Math.max(1, groupSize))}`
                                )
                              }
                              className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent)]/10 disabled:opacity-40 transition-colors cursor-pointer"
                            >
                              {exp.status === 'Sold Out' ? 'Sold out' : 'Book this'}
                            </button>
                            <button
                              type="button"
                              onClick={() => removeExperienceFromPlan(activePlan.id, exp.id)}
                              aria-label={`Remove ${exp.title} from plan`}
                              className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-[var(--text-faint)] hover:text-[var(--danger)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Preferred Decision Summary, Budget Breakdown & Delete Plan */}
          <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
            <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-2xl p-6 space-y-4">
              <h3 className="font-display text-lg font-bold text-[var(--text-ink)]">
                Outing summary
              </h3>

              <dl className="space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-[var(--text-muted)]">Group size</dt>
                  <dd className="font-mono font-semibold text-[var(--text-ink)] tabular-nums">
                    {groupSize} {groupSize === 1 ? 'person' : 'people'}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--text-muted)]">Shortlisted options</dt>
                  <dd className="font-mono font-semibold text-[var(--text-ink)] tabular-nums">
                    {planExperiences.length}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--text-muted)]">Target group budget</dt>
                  <dd className="font-mono font-semibold text-[var(--text-ink)] tabular-nums">
                    {formatINR(targetGroupBudget)}
                  </dd>
                </div>
                {planExperiences.length > 0 && (
                  <>
                    <div className="flex justify-between">
                      <dt className="text-[var(--text-muted)]">Per-person range</dt>
                      <dd className="font-mono font-semibold text-[var(--text-ink)] tabular-nums">
                        {formatINR(Math.min(...planExperiences.map((e) => e.price)))} –{' '}
                        {formatINR(Math.max(...planExperiences.map((e) => e.price)))}
                      </dd>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-[var(--border-subtle)]">
                      <dt className="font-medium text-[var(--text-ink)]">
                        Estimated total ({groupSize}×)
                      </dt>
                      <dd
                        className={`font-mono font-bold tabular-nums ${
                          estimatedGroupTotal <= targetGroupBudget
                            ? 'text-[var(--positive)]'
                            : 'text-[var(--warning)]'
                        }`}
                      >
                        {formatINR(estimatedGroupTotal)}
                      </dd>
                    </div>
                  </>
                )}
              </dl>

              {preferredExperience ? (
                <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
                  <p className="text-xs font-semibold text-[var(--positive)]">
                    Selected preferred option
                  </p>
                  <div>
                    <p className="font-display font-bold text-[var(--text-ink)]">
                      {preferredExperience.title}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      {preferredExperience.date} · {preferredExperience.time} ·{' '}
                      {formatINR(preferredExperience.price)}/person
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={preferredExperience.status === 'Sold Out'}
                    onClick={() =>
                      navigate(
                        `/checkout/${preferredExperience.id}?qty=${Math.min(10, Math.max(1, groupSize))}`
                      )
                    }
                    className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-4 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <span>
                      {preferredExperience.status === 'Sold Out'
                        ? 'Currently sold out'
                        : `Book for ${Math.min(10, groupSize)} ${groupSize === 1 ? 'guest' : 'guests'}`}
                    </span>
                    {preferredExperience.status !== 'Sold Out' && (
                      <ArrowRight className="w-4 h-4" />
                    )}
                  </button>
                </div>
              ) : (
                <p className="pt-3 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                  Add at least one experience and mark your group’s preferred pick to book directly.
                </p>
              )}

              <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between">
                <button
                  type="button"
                  onClick={handleSharePlan}
                  className="text-xs font-semibold text-[var(--text-ink)] hover:text-[var(--accent)] underline underline-offset-4 cursor-pointer"
                >
                  Copy shareable text
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteConfirmOpen(true)}
                  className="text-xs font-medium text-[var(--text-faint)] hover:text-[var(--danger)] cursor-pointer"
                >
                  Delete plan
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Create Plan Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create a new outing plan"
        subtitle="Shortlist options, estimate group budgets, and vote with friends."
      >
        <form onSubmit={handleCreatePlan} className="space-y-4">
          <div>
            <label
              htmlFor="new-plan-title"
              className="block text-xs font-semibold text-[var(--text-ink)] mb-1.5"
            >
              Plan name
            </label>
            <input
              id="new-plan-title"
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g., Sunday Hangout with College Friends"
              className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] placeholder:text-[var(--text-faint)] focus:outline-none focus:border-[var(--text-ink)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="new-plan-date"
                className="block text-xs font-semibold text-[var(--text-ink)] mb-1.5"
              >
                Target date
              </label>
              <input
                id="new-plan-date"
                type="text"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)]"
              />
            </div>

            <div>
              <label
                htmlFor="new-plan-group"
                className="block text-xs font-semibold text-[var(--text-ink)] mb-1.5"
              >
                Going with
              </label>
              <select
                id="new-plan-group"
                value={newGroupType}
                onChange={(e) => setNewGroupType(e.target.value as GroupType)}
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)]"
              >
                {GROUP_TYPES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="new-plan-size"
                className="block text-xs font-semibold text-[var(--text-ink)] mb-1.5"
              >
                Group size (members)
              </label>
              <input
                id="new-plan-size"
                type="number"
                min={1}
                max={25}
                value={newGroupSize}
                onChange={(e) => setNewGroupSize(Math.max(1, Number(e.target.value) || 1))}
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm font-mono tabular-nums bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)]"
              />
            </div>

            <div>
              <label
                htmlFor="new-plan-budget"
                className="block text-xs font-semibold text-[var(--text-ink)] mb-1.5"
              >
                Budget per person (₹)
              </label>
              <input
                id="new-plan-budget"
                type="number"
                min={200}
                max={20000}
                step={100}
                value={newBudgetPerPerson}
                onChange={(e) =>
                  setNewBudgetPerPerson(Math.max(200, Number(e.target.value) || 200))
                }
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm font-mono tabular-nums bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] focus:outline-none focus:border-[var(--text-ink)]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="new-plan-notes"
              className="block text-xs font-semibold text-[var(--text-ink)] mb-1.5"
            >
              Notes (optional)
            </label>
            <textarea
              id="new-plan-notes"
              rows={2}
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              placeholder="Preferred neighbourhood, timings, transport notes..."
              className="w-full px-3.5 py-2.5 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] placeholder:text-[var(--text-faint)] focus:outline-none focus:border-[var(--text-ink)] resize-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[var(--border-hairline)] text-sm font-medium text-[var(--text-muted)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-semibold cursor-pointer"
            >
              Create plan
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Plan Confirmation Modal */}
      {activePlan && (
        <Modal
          isOpen={deleteConfirmOpen}
          onClose={() => setDeleteConfirmOpen(false)}
          title="Delete outing plan?"
          subtitle={`Remove "${activePlan.name}" and its shortlisted options?`}
          footer={
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteConfirmOpen(false)}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-sm font-medium text-[var(--text-ink)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeletePlan}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-[var(--danger)] hover:opacity-90 text-white text-sm font-semibold cursor-pointer"
              >
                Delete plan
              </button>
            </div>
          }
        >
          <p className="text-sm text-[var(--text-muted)] leading-relaxed">
            This action removes the plan from your saved plans list. Your bookmarked experiences and
            bookings will remain untouched.
          </p>
        </Modal>
      )}

      {/* Add Experience to Active Plan Modal */}
      {activePlan && (
        <Modal
          isOpen={addPickerOpen}
          onClose={() => setAddPickerOpen(false)}
          title={`Add to "${activePlan.name}"`}
          subtitle="Tap any experience to toggle it in this plan."
          maxWidthClass="max-w-xl"
          footer={
            <button
              type="button"
              onClick={() => setAddPickerOpen(false)}
              className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--text-ink)] text-[var(--bg-canvas)] text-sm font-semibold cursor-pointer"
            >
              Done ({activePlan.experienceIds.length} selected)
            </button>
          }
        >
          <div className="space-y-4">
            <input
              type="text"
              value={pickerQuery}
              onChange={(e) => setPickerQuery(e.target.value)}
              placeholder="Search by title, city, or category..."
              aria-label="Filter experiences to add"
              className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl text-[var(--text-ink)] placeholder:text-[var(--text-faint)] focus:outline-none focus:border-[var(--text-ink)]"
            />

            <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
              {pickerResults.map((exp) => {
                const inPlan = activePlan.experienceIds.includes(exp.id);
                return (
                  <button
                    key={exp.id}
                    type="button"
                    onClick={() =>
                      inPlan
                        ? removeExperienceFromPlan(activePlan.id, exp.id)
                        : addExperienceToPlan(activePlan.id, exp.id)
                    }
                    className={`w-full flex items-center gap-3 p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      inPlan
                        ? 'border-[var(--text-ink)] bg-[var(--bg-canvas)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--text-ink)]'
                    }`}
                  >
                    <div className="w-14 h-14 rounded-lg overflow-hidden bg-[var(--bg-subtle)] shrink-0">
                      <ExperienceImage
                        src={exp.image}
                        alt={exp.title}
                        category={exp.category}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[var(--text-ink)] truncate">
                        {exp.title}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] truncate">
                        {exp.city} · {exp.category} · {formatINR(exp.price)}
                      </p>
                    </div>
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${
                        inPlan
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
          </div>
        </Modal>
      )}
    </div>
  );
};
