import Swal from 'sweetalert2';
import withReactContent from 'sweetalert2-react-content';

const MySwal = withReactContent(Swal);

// アプリのテーマに合わせたSweetAlert2のデフォルトオプション
const baseOptions: any = {
  background: 'var(--card-bg)',
  color: 'var(--foreground)',
  backdrop: 'rgba(0, 0, 0, 0.6)',
  customClass: {
    popup: '!w-[90%] !max-w-sm !backdrop-blur-xl !border !border-foreground/10 !rounded-3xl !shadow-2xl !p-6',
    title: '!text-xl !font-bold !text-foreground !mb-2',
    htmlContainer: '!text-foreground/80 !text-sm',
    actions: '!mt-6 !w-full !flex !justify-center !gap-3',
    confirmButton: '!btn-primary !m-0 !px-6 !py-2.5 !text-sm',
    cancelButton: '!px-6 !py-2.5 !rounded-full !bg-foreground/10 !text-foreground hover:!bg-foreground/20 !transition-colors !font-bold !m-0 !text-sm',
    input: '!input-field !text-sm !leading-relaxed !bg-input-bg !border-2 !border-transparent focus:!border-primary !text-foreground !w-full !mt-4 !mx-auto !block !outline-none !shadow-none focus:!shadow-[0_0_0_4px_var(--focus-ring-color)] !transition-all !box-border !resize-none !overflow-hidden',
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
    input: 'textarea',
    inputValue: defaultValue,
    inputPlaceholder,
    showCancelButton: true,
    confirmButtonText: '保存',
    cancelButtonText: 'キャンセル',
    reverseButtons: true,
    didOpen: () => {
      const input = MySwal.getInput();
      if (input && input.tagName === 'TEXTAREA') {
        const textarea = input as unknown as HTMLTextAreaElement;
        // 初期状態の高さ調整
        textarea.style.minHeight = '3rem'; // input-fieldと同等の高さ
        // 少し遅延させないとscrollHeightが正しく取れない場合がある
        setTimeout(() => {
          textarea.style.height = 'auto';
          textarea.style.height = `${textarea.scrollHeight}px`;
        }, 0);
        
        // 入力時の高さ調整
        textarea.addEventListener('input', () => {
          textarea.style.height = 'auto';
          textarea.style.height = `${textarea.scrollHeight}px`;
        });
      }
    }
  });
  
  if (result.isConfirmed) {
    return result.value || '';
  }
  return null; // キャンセル時
};
