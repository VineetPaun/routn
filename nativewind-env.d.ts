/// <reference types="nativewind/types" />

declare module '*.css' {
  const styles: { [className: string]: string };
  export default styles;
}
