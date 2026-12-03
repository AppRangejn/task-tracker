import SearchIcon from '@mui/icons-material/Search';
import { InputAdornment, TextField } from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { FIELD_LIMITS, SEARCH_DEBOUNCE_MS } from '../../constants';

interface Props {
  value: string;
  onChange: (value: string) => void;
}


export function SearchField({ value, onChange }: Props) {
  const [draft, setDraft] = useState(value);
  const [applied, setApplied] = useState(value);

  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });


  if (value !== applied) {
    setApplied(value);
    setDraft(value);
  }

  useEffect(() => {
    if (draft.trim() === value) return;
    const timer = window.setTimeout(
      () => onChangeRef.current(draft.trim()),
      SEARCH_DEBOUNCE_MS,
    );
    return () => window.clearTimeout(timer);
  }, [draft, value]);

  return (
    <TextField
      size="small"
      type="search"
      label="Пошук"
      placeholder="Назва або опис"
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      sx={{ minWidth: 220 }}
      slotProps={{
        htmlInput: { maxLength: FIELD_LIMITS.searchMax },
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon fontSize="small" />
            </InputAdornment>
          ),
        },
      }}
    />
  );
}
