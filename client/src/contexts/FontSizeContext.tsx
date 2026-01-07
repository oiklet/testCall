import { createContext, useContext, useEffect, useState } from "react";

type FontSizeContextType = {
  fontSize: number;
  setFontSize: (size: number) => void;
};

const FontSizeContext = createContext<FontSizeContextType | undefined>(
  undefined
);

export function FontSizeProvider({ children }: { children: React.ReactNode }) {
  const [fontSize, setFontSizeState] = useState<number>(() => {
    const saved = localStorage.getItem("font-size");
    return saved ? parseFloat(saved) : 100;
  });

  useEffect(() => {
    // 기본 폰트 크기를 16px로 설정하고, 사용자가 선택한 비율을 적용
    // 100% = 16px (기본), 90% = 14.4px, 80% = 12.8px
    // 가장 작은 글자가 9pt가 되도록 하려면 기본 폰트 크기를 조정
    // 9pt ≈ 12px이므로, 100%일 때 가장 작은 글자가 12px이 되도록 설정
    // Tailwind의 text-xs는 0.75rem = 12px (기본 16px 기준)
    // 따라서 기본 폰트 크기를 16px로 유지하되, 비율만 조정
    document.documentElement.style.fontSize = `${(fontSize / 100) * 16}px`;
    localStorage.setItem("font-size", fontSize.toString());
  }, [fontSize]);

  const setFontSize = (size: number) => {
    setFontSizeState(size);
  };

  return (
    <FontSizeContext.Provider value={{ fontSize, setFontSize }}>
      {children}
    </FontSizeContext.Provider>
  );
}

export function useFontSize() {
  const context = useContext(FontSizeContext);
  if (context === undefined) {
    throw new Error("useFontSize must be used within a FontSizeProvider");
  }
  return context;
}
