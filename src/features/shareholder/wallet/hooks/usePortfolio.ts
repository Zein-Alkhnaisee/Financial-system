import { useQuery } from '@tanstack/react-query';
import { getPortfolio } from '../services/walletService.ts';

export const usePortfolio = () => useQuery({ queryKey: ['shareholder', 'portfolio'], queryFn: getPortfolio });
