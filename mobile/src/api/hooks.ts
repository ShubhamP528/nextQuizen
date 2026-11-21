import { useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client';
import type {
  Analytics,
  AttemptListItem,
  AttemptReview,
  AssignedQuiz,
  Dashboard,
  LeaderboardEntry,
  LibraryPage,
  ManagedQuiz,
  OrgSummary,
  StartSummary,
} from './types';

/** Query keys in one place, so screens invalidate the right data after a change. */
export const keys = {
  dashboard: ['dashboard'] as const,
  assigned: ['quizzes', 'assigned'] as const,
  managed: (scope: 'mine' | 'org') => ['quizzes', 'managed', scope] as const,
  library: (q: string, category: string, page: number) => ['library', q, category, page] as const,
  summary: (id: string) => ['quiz', id, 'summary'] as const,
  leaderboard: (id: string) => ['quiz', id, 'leaderboard'] as const,
  analytics: (id: string) => ['quiz', id, 'analytics'] as const,
  attempts: ['attempts'] as const,
  review: (id: string) => ['attempt', id] as const,
  orgs: ['orgs'] as const,
};

export const useDashboard = () => useQuery({ queryKey: keys.dashboard, queryFn: () => api<Dashboard>('/api/dashboard') });

export const useAssigned = () =>
  useQuery({ queryKey: keys.assigned, queryFn: async () => (await api<{ items: AssignedQuiz[] }>('/api/quizzes?scope=assigned')).items });

export const useManaged = (scope: 'mine' | 'org') =>
  useQuery({ queryKey: keys.managed(scope), queryFn: async () => (await api<{ items: ManagedQuiz[] }>(`/api/quizzes?scope=${scope}`)).items });

export const useLibrary = (q: string, category: string, page = 1) =>
  useQuery({
    queryKey: keys.library(q, category, page),
    queryFn: () => {
      const params = new URLSearchParams({ scope: 'public', page: String(page) });
      if (q) params.set('q', q);
      if (category) params.set('category', category);
      return api<LibraryPage>(`/api/quizzes?${params}`);
    },
    placeholderData: prev => prev,
  });

export const useQuizSummary = (id: string) => useQuery({ queryKey: keys.summary(id), queryFn: () => api<StartSummary>(`/api/quizzes/${id}/summary`) });

export const useLeaderboard = (id: string) =>
  useQuery({
    queryKey: keys.leaderboard(id),
    queryFn: () => api<{ quiz: { id: string; title: string }; entries: LeaderboardEntry[]; me: string | null }>(`/api/quizzes/${id}/leaderboard`),
  });

export const useAnalytics = (id: string) => useQuery({ queryKey: keys.analytics(id), queryFn: () => api<Analytics>(`/api/quizzes/${id}/analytics`) });

export const useMyAttempts = () =>
  useQuery({ queryKey: keys.attempts, queryFn: async () => (await api<{ attempts: AttemptListItem[] }>('/api/attempts')).attempts });

export const useReview = (id: string) => useQuery({ queryKey: keys.review(id), queryFn: () => api<AttemptReview>(`/api/attempts/${id}`) });

export const useOrganizations = () =>
  useQuery({ queryKey: keys.orgs, queryFn: async () => (await api<{ organizations: OrgSummary[] }>('/api/orgs')).organizations });

/** After an attempt is submitted, these lists are out of date. */
export function useInvalidateAfterSubmit() {
  const qc = useQueryClient();
  // Stable identity: screens use this inside effect dependencies
  return useCallback(
    (quizId: string) => {
      qc.invalidateQueries({ queryKey: keys.dashboard });
      qc.invalidateQueries({ queryKey: keys.assigned });
      qc.invalidateQueries({ queryKey: keys.attempts });
      qc.invalidateQueries({ queryKey: ['quiz', quizId] });
    },
    [qc]
  );
}

export function useJoinOrg() {
  return useMutation({
    mutationFn: (code: string) => api<{ organization: { id: string; name: string } }>('/api/orgs/join', { method: 'POST', body: { code } }),
  });
}

export function useSwitchOrg() {
  return useMutation({
    mutationFn: (orgId: string | null) => api('/api/orgs/switch', { method: 'POST', body: { orgId } }),
  });
}
