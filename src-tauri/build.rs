fn main() {
    // O `tauri::generate_context!()` requer a variável de ambiente `OUT_DIR` para
    // gerar o contexto da aplicação em tempo de compilação. O cargo define
    // `OUT_DIR` apenas durante a execução do build script; republicamo-lo para
    // o rustc (incluindo macros de procedimento) via `cargo:rustc-env`.
    if let Ok(out_dir) = std::env::var("OUT_DIR") {
        let _ = std::fs::create_dir_all(&out_dir);
        println!("cargo:rustc-env=OUT_DIR={}", out_dir);
    }
}
