import useSWR from 'swr';

export function useDisplaySettings() {
  const { data: hideIntimacy, mutate } = useSWR('settings-hide-intimacy', () => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('timeless_hideIntimacy') === 'true';
  }, {
    fallbackData: false
  });

  const setHideIntimacy = (value: boolean) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('timeless_hideIntimacy', value.toString());
    }
    mutate(value, false);
  };

  return {
    hideIntimacy,
    setHideIntimacy
  };
}
