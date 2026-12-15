import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

interface QuoteObjectFieldProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

const toNumber = (value: string) => parseFloat(value) || 0;

// Text-only field: when the value does not fit on one line at the regular size,
// the font is reduced by 20%, made bold and wrapped so the whole text stays visible.
const QuoteObjectField: React.FC<QuoteObjectFieldProps> = ({ value, onChange, disabled }) => {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [isLong, setIsLong] = useState(false);

  const recompute = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const style = window.getComputedStyle(el);
    const context = document.createElement('canvas').getContext('2d');
    if (!context) return;

    // Always measure at the regular size/weight so the result doesn't flip-flop.
    const regularFont = toNumber(style.fontSize) / (el.classList.contains('is-long') ? 0.8 : 1);
    context.font = `normal 400 ${regularFont}px ${style.fontFamily}`;
    const available = el.clientWidth - toNumber(style.paddingLeft) - toNumber(style.paddingRight);
    setIsLong(context.measureText(value).width > available);
  }, [value]);

  const fitHeight = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const style = window.getComputedStyle(el);
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + toNumber(style.borderTopWidth) + toNumber(style.borderBottomWidth)}px`;
  }, []);

  useLayoutEffect(() => {
    recompute();
  }, [recompute]);

  useLayoutEffect(() => {
    fitHeight();
  }, [value, isLong, fitHeight]);

  useEffect(() => {
    const onResize = () => {
      recompute();
      fitHeight();
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('beforeprint', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('beforeprint', onResize);
    };
  }, [recompute, fitHeight]);

  return (
    <textarea
      ref={ref}
      rows={1}
      className={`object-textarea${isLong ? ' is-long' : ''}`}
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\r?\n/g, ' '))}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.preventDefault();
      }}
      disabled={disabled}
    />
  );
};

export default QuoteObjectField;
