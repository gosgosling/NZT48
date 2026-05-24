"use client";

import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";

/**
 * Как useState, но синхронизируется с серверными props после router.refresh().
 */
export function useServerProps<T>(serverValue: T): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState(serverValue);
  const serialized = JSON.stringify(serverValue);
  const prev = useRef(serialized);

  useEffect(() => {
    if (prev.current !== serialized) {
      prev.current = serialized;
      setValue(serverValue);
    }
  }, [serialized, serverValue]);

  return [value, setValue];
}
