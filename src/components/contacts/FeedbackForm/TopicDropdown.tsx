import { useEffect, useRef, useState } from "preact/hooks";
import chevron from "../../../assets/components/contact-topics/chevron.svg?url";
import check from "../../../assets/components/contact-topics/check.svg?url";
import styles from "./TopicDropdown.module.css";

export interface TopicOption {
  value: string;
  label: string;
  description: string;
  icon: string;
  triggerIcon?: string;
}

interface Props {
  id: string;
  label: string;
  options: readonly TopicOption[];
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}

export default function TopicDropdown({ id, label, options, value, disabled, onChange }: Props) {
  const selectedIndex = Math.max(0, options.findIndex(option => option.value === value));
  const selected = options[selectedIndex];
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(selectedIndex);
  const [placement, setPlacement] = useState<"above" | "below">("below");
  const [maxHeight, setMaxHeight] = useState(438);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const searchRef = useRef({ text: "", time: 0 });

  const openMenu = (index = selectedIndex) => {
    if (disabled) return;
    const bounds = triggerRef.current?.getBoundingClientRect();
    if (bounds) {
      const below = window.innerHeight - bounds.bottom - 24;
      const above = bounds.top - 24;
      const flip = below < 200 && above > below;
      setPlacement(flip ? "above" : "below");
      setMaxHeight(Math.max(144, Math.min(438, flip ? above : below)));
    }
    searchRef.current = { text: "", time: 0 };
    setActiveIndex(index);
    setOpen(true);
  };
  const closeMenu = (restoreFocus = false) => {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus({ preventScroll: true });
  };
  const choose = (index: number) => {
    onChange(options[index].value);
    closeMenu(true);
  };

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) closeMenu();
    };
    const resize = () => closeMenu();
    document.addEventListener("pointerdown", outside);
    window.addEventListener("resize", resize);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("resize", resize);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const option = optionRefs.current[activeIndex];
    const list = listRef.current;
    option?.focus({ preventScroll: true });
    if (!option || !list) return;
    if (option.offsetTop < list.scrollTop) list.scrollTop = option.offsetTop;
    if (option.offsetTop + option.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = option.offsetTop + option.offsetHeight - list.clientHeight;
    }
  }, [open, activeIndex]);

  const onOptionKeyDown = (event: KeyboardEvent, index: number) => {
    const last = options.length - 1;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closeMenu(true);
    } else if (event.key === "Tab") {
      closeMenu();
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      choose(index);
    } else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      setActiveIndex(event.key === "Home" ? 0 : event.key === "End" ? last
        : (index + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length);
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      const now = Date.now();
      const letter = event.key.toLocaleLowerCase();
      const previous = now - searchRef.current.time < 700 ? searchRef.current.text : "";
      const query = previous === letter ? letter : previous + letter;
      searchRef.current = { text: query, time: now };
      for (let offset = 1; offset <= options.length; offset++) {
        const next = (index + offset) % options.length;
        if (options[next].label.toLocaleLowerCase().startsWith(query)) {
          setActiveIndex(next);
          break;
        }
      }
    }
  };

  return (
    <div class={styles.root} ref={rootRef}
      onFocusOut={(event) => {
        if (!rootRef.current?.contains(event.relatedTarget as Node | null)) closeMenu();
      }}>
      <span id={id + "-label"} class={styles.label}>{label}</span>
      <input type="hidden" name="topic" value={value} />
      <button type="button" ref={triggerRef} class={styles.trigger} disabled={disabled}
        aria-haspopup="listbox" aria-expanded={open} aria-controls={id + "-options"}
        aria-labelledby={id + "-label " + id + "-value"} aria-describedby={id + "-description"}
        onClick={() => open ? closeMenu() : openMenu()}
        onKeyDown={(event) => {
          if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
            event.preventDefault();
            openMenu(event.key === "Home" ? 0 : event.key === "End" ? options.length - 1 : selectedIndex);
          }
        }}>
        <span class={styles.triggerIcon}><img src={selected.triggerIcon ?? selected.icon} alt="" /></span>
        <span class={styles.triggerText}>
          <span class={styles.text}>
            <span class={styles.value} id={id + "-value"}>{selected.label}</span>
            <span class={styles.description} id={id + "-description"}>{selected.description}</span>
          </span>
          {/* Reserve space for the longest topic at the current width and font size. */}
          {options.map(option => (
            <span class={`${styles.text} ${styles.sizingCopy}`} aria-hidden="true" key={option.value}>
              <span class={styles.value}>{option.label}</span>
              <span class={styles.description}>{option.description}</span>
            </span>
          ))}
        </span>
        <span class={styles.chevron} data-open={open || undefined}><img src={chevron} alt="" width="24" height="24" /></span>
      </button>

      {open && <div id={id + "-options"} role="listbox" aria-labelledby={id + "-label"}
        class={styles.menu} data-placement={placement} ref={listRef}
        style={{ maxHeight: maxHeight + "px" }}>
        {options.map((option, index) => (
          <button type="button" role="option" key={option.value}
            ref={element => { optionRefs.current[index] = element; }}
            class={styles.option} aria-selected={option.value === value}
            aria-labelledby={id + "-option-" + option.value}
            aria-describedby={id + "-hint-" + option.value}
            tabIndex={activeIndex === index ? 0 : -1}
            onKeyDown={event => onOptionKeyDown(event, index)}
            onFocus={() => setActiveIndex(index)}
            onClick={() => choose(index)}>
            <span class={styles.optionIcon}><img src={option.icon} alt="" width="24" height="24" /></span>
            <span class={styles.text}>
              <span class={styles.optionTitle} id={id + "-option-" + option.value}>{option.label}</span>
              <span class={styles.description} id={id + "-hint-" + option.value}>{option.description}</span>
            </span>
            <span class={styles.check}>{option.value === value && <img src={check} alt="" width="24" height="24" />}</span>
          </button>
        ))}
      </div>}
    </div>
  );
}
