import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { api, errMsg } from '#lib/api';
import { useFeedback } from '#context/Feedback';

/** Paginated/filtered GET. Returns react-query result whose data is { data, meta }. */
export function useList(key, path, params, options = {}) {
  return useQuery({ queryKey: [key, params], queryFn: () => api.get(path, params), placeholderData: keepPreviousData, ...options });
}

/** Mutation with toast + cache invalidation. */
export function useAction(fn, { success, invalidate = [], onDone } = {}) {
  const qc = useQueryClient();
  const { toast } = useFeedback();
  return useMutation({
    mutationFn: fn,
    onSuccess: (res) => {
      if (success) toast.success(success);
      invalidate.forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
      onDone?.(res);
    },
    onError: (e) => toast.error(errMsg(e)),
  });
}
