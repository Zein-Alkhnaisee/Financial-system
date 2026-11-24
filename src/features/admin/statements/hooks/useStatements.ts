import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { exportStatementPdf } from '../services/statementExportApi.ts';
import { getAccountStatementSummary, searchStatementShareholders } from '../services/statementsApi.ts';
import type {
  AccountStatementSummary,
  StatementPdfFile,
  StatementQuery,
  StatementsScenario,
} from '../types/statements.types.ts';
import { downloadFile } from '../utils/downloadFile.ts';

export function useShareholderSearch(term: string) {
  const debounced: string = useDebouncedValue(term.trim());
  const query = useQuery({
    queryKey: ['admin', 'statements', 'shareholder-search', debounced],
    queryFn: () => searchStatementShareholders(debounced),
    enabled: debounced.length > 0,
    placeholderData: keepPreviousData,
  });
  const isPending = term.trim() !== debounced || query.isFetching;
  return { results: debounced ? (query.data ?? []) : [], isPending, isError: query.isError };
}

/** query = null حتى يكتمل الاختيار (مساهم + عملة + فترة صالحة) */
export function useStatementSummary(query: StatementQuery | null, scenario?: StatementsScenario, enabled = true) {
  return useQuery({
    queryKey: ['admin', 'statements', 'summary', query, scenario ?? 'default'],
    queryFn: () => getAccountStatementSummary(query as StatementQuery, scenario),
    enabled: enabled && query !== null,
    retry: false,
  });
}

interface UseStatementExportOptions {
  onSaved: (file: StatementPdfFile) => void;
  onFailed: () => void;
}

/** النجاح يُعلَن فقط بعد اكتمال التصدير وتسليم الملف للمتصفح */
export function useStatementExport({ onSaved, onFailed }: UseStatementExportOptions) {
  return useMutation({
    mutationFn: (summary: AccountStatementSummary) => exportStatementPdf(summary),
    onSuccess: (file) => {
      downloadFile(file);
      onSaved(file);
    },
    onError: onFailed,
  });
}
