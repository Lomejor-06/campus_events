import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface DropdownProps {
  /** Content of the button that opens the menu. */
  label: ReactNode;
  children: ReactNode;
  buttonClassName?: string;
  menuClassName?: string;
  className?: string;
  align?: 'start' | 'end';
  ariaLabel?: string;
  /**
   * Show the menu on top of the page (fixed position). Use inside tables and
   * other scrolling boxes, where a normal menu would be cut off.
   */
  floating?: boolean;
}

/** Accessible dropdown menu without Bootstrap's JavaScript. Any click inside the menu closes it. */
export function Dropdown({
  label,
  children,
  buttonClassName = '',
  menuClassName = '',
  className = '',
  align = 'end',
  ariaLabel,
  floating = false,
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<CSSProperties>({});
  const wrapperRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const inside = (target: EventTarget | null) =>
      !!target && (wrapperRef.current?.contains(target as Node) || menuRef.current?.contains(target as Node));
    const onPointer = (event: MouseEvent | TouchEvent) => {
      if (!inside(event.target)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onMove = (event: Event) => {
      if (!inside(event.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('touchstart', onPointer);
    document.addEventListener('keydown', onKey);
    if (floating) {
      window.addEventListener('scroll', onMove, true);
      window.addEventListener('resize', onMove);
    }
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('touchstart', onPointer);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onMove, true);
      window.removeEventListener('resize', onMove);
    };
  }, [open, floating]);

  const toggle = () => {
    if (!open && floating && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const roomBelow = window.innerHeight - rect.bottom;
      const vertical = roomBelow < 280 && rect.top > roomBelow ? { bottom: window.innerHeight - rect.top + 6 } : { top: rect.bottom + 6 };
      const horizontal = align === 'end' ? { right: Math.max(8, window.innerWidth - rect.right) } : { left: Math.max(8, rect.left) };
      setPosition({ position: 'fixed', zIndex: 1080, margin: 0, ...vertical, ...horizontal });
    }
    setOpen((v) => !v);
  };

  const menu = open && (
    <div
      id={id}
      ref={menuRef}
      role="menu"
      className={`dropdown-menu show shadow ${align === 'end' && !floating ? 'dropdown-menu-end' : ''} ${menuClassName}`}
      data-bs-popper={floating ? undefined : 'static'}
      style={floating ? position : undefined}
      onClick={() => setOpen(false)}
    >
      {children}
    </div>
  );

  return (
    <div className={`dropdown ${className}`} ref={wrapperRef}>
      <button
        ref={buttonRef}
        type="button"
        className={buttonClassName}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={ariaLabel}
        onClick={toggle}
      >
        {label}
      </button>
      {floating && menu ? createPortal(menu, document.body) : menu}
    </div>
  );
}
