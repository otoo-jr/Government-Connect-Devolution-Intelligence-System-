import createContextHook from "@nkzw/create-context-hook";
import { useState, useCallback, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Language, getTranslation } from "@/constants/translations";

const LANGUAGE_STORAGE_KEY = "@governmentconnect:language";

export const [LanguageContext, useLanguage] = createContextHook(() => {
  const [currentLanguage, setCurrentLanguage] = useState<Language>("en");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadLanguage = async () => {
      try {
        const stored = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
        if (stored && ["en", "sw", "luo", "kikuyu", "kisii", "kalenjin", "meru", "luhya"].includes(stored)) {
          setCurrentLanguage(stored as Language);
        }
      } catch (error) {
        console.error("Failed to load language:", error);
      } finally {
        setIsLoading(false);
      }
    };
    loadLanguage();
  }, []);

  const changeLanguage = useCallback(async (lang: Language) => {
    try {
      await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
      setCurrentLanguage(lang);
    } catch (error) {
      console.error("Failed to save language:", error);
    }
  }, []);

  const t = useCallback((key: string) => {
    return getTranslation(currentLanguage, key);
  }, [currentLanguage]);

  return {
    currentLanguage,
    changeLanguage,
    t,
    isLoading,
  };
});
