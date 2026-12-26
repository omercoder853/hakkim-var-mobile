declare module '*.md' {
  const assetModule: number | string | { uri: string; width: number; height: number };
  export default assetModule;
}
