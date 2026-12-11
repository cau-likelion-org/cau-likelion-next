import { ChangeEvent, Dispatch, SetStateAction, useState } from 'react';

import { NUMERIC_ONLY_REGEX } from '@utils/constant';

type UseNumericInputReturn = [string, (event: ChangeEvent<HTMLInputElement>) => void, Dispatch<SetStateAction<string>>];

const useNumericInput = (initialValue: string): UseNumericInputReturn => {
  const [value, setValue] = useState(initialValue);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (NUMERIC_ONLY_REGEX.test(event.target.value)) {
      setValue(event.target.value);
    }
  };

  return [value, handleChange, setValue];
};

export default useNumericInput;
