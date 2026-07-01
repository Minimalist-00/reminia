import Swal from 'sweetalert2';
import withReactContent from 'sweetalert2-react-content';

const MySwal = withReactContent(Swal);

// アプリのテーマに合わせたSweetAlert2のデフォルトオプション
const baseOptions = {
  customClass: {
    popup: 'bg-background text-foreground rounded-2xl shadow-xl border border-foreground/10',
    title: 'text-xl font-bold',
    htmlContainer: 'text-foreground/80',
    confirmButton: 'btn-primary px-6 py-2 rounded-full !bg-primary !text-foreground hover:!bg-primary-hover border-none font-bold mx-2',
    cancelButton: 'px-6 py-2 rounded-full bg-foreground/10 text-foreground hover:bg-foreground/20 transition-colors font-bold mx-2',
    input: 'input-field bg-card-bg border-foreground/20 text-foreground focus:ring-primary focus:border-primary w-full mt-4 !rounded-xl',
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
