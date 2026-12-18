// Wrangler imports .wasm files as precompiled WebAssembly.Module values.
declare module "*.wasm" {
  const wasmModule: WebAssembly.Module;
  export default wasmModule;
}
