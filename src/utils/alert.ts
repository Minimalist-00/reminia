import Swal from 'sweetalert2';
import withReactContent from 'sweetalert2-react-content';

const MySwal = withReactContent(Swal);

// アプリのテーマに合わせたSweetAlert2のデフォルトオプション
const baseOptions: any = {
  background: 'var(--card-bg)',
  color: 'var(--foreground)',
  backdrop: 'rgba(0, 0, 0, 0.6)',
  customClass: {
    popup: '!backdrop-blur-xl !border !border-foreground/10 !rounded-3xl !shadow-2xl !p-8',
    title: '!text-2xl !font-bold !text-foreground !mb-2',
    htmlContainer: '!text-foreground/80 !text-sm',
    actions: '!mt-8 !w-full !flex !justify-center !gap-3',
    confirmButton: '!btn-primary !m-0 !px-8 !py-3 !text-base',
    cancelButton: '!px-8 !py-3 !rounded-full !bg-foreground/10 !text-foreground hover:!bg-foreground/20 !transition-colors !font-bold !m-0 !text-base',
    input: '!input-field !bg-input-bg !border-2 !border-transparent focus:!border-primary !text-foreground !w-full !max-w-xs !mt-6 !mx-auto !block !outline-none !shadow-none focus:!shadow-[0_0_0_4px_var(--focus-ring-color)] !transition-all !box-border',
  },
  buttonsStyling: false,
};

export const showAlert = (title: string, text?: string, icon: 'success' | 'error' | 'warning' | 'info' | 'question' = 'info') => {
  return MySwal.fire({
    ...baseOptions,
    title,
    text,
    icon,
    confirmButtonText: 'OK',
  });
};

export const showConfirm = async (title: string, text?: string): Promise<boolean> => {
  const result = await MySwal.fire({
    ...baseOptions,
    title,
    text,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'はい',
    cancelButtonText: 'キャンセル',
    reverseButtons: true, // キャンセルを左に
  });
  return result.isConfirmed;
};

export const showPrompt = async (title: string, defaultValue: string = '', inputPlaceholder: string = ''): Promise<string | null> => {
  const result = await MySwal.fire({
    ...baseOptions,
    title,
    input: 'text',
    inputValue: defaultValue,
    inputPlaceholder,
    showCancelButton: true,
    confirmButtonText: '保存',
    cancelButtonText: 'キャンセル',
    reverseButtons: true,
  });
  
  if (result.isConfirmed) {
    return result.value || '';
  }
  return null; // キャンセル時
};
