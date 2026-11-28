import { createContext, useContext } from 'react';

// App (button) language, separate from the languages the ASHA hears. Speech to the woman stays Hindi.
export const UiLang = createContext('hi');
export const useT = () => {
  const en = useContext(UiLang) === 'en';
  return (hi, eng) => (en ? eng : hi);
};
