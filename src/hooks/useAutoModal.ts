import { useState, useEffect } from 'react';

export function useAutoModal(storageKey: string) {
  const [isOpen, setIsOpen] = useState(false);
  const [doNotShowAgain, setDoNotShowAgain] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);

  useEffect(() => {
    const isHiddenForever = localStorage.getItem(`${storageKey}_hidden`);
    const isShownInThisSession = sessionStorage.getItem(`${storageKey}_shown`);
    
    if (!isHiddenForever && !isShownInThisSession) {
      setIsOpen(true);
    } else {
      setIsCompleted(true);
    }
  }, [storageKey]);

  const handleClose = () => {
    sessionStorage.setItem(`${storageKey}_shown`, 'true');
    if (doNotShowAgain) {
      localStorage.setItem(`${storageKey}_hidden`, 'true');
    }
    setIsOpen(false);
    setIsCompleted(true);
  };

  return {
    isOpen,
    isCompleted,
    doNotShowAgain,
    setDoNotShowAgain,
    handleClose
  };
}
