// Build script para embutir o manifesto do Windows no executável.
// Necessário para que o TaskDialogIndirect e outros controles do Common Controls v6 funcionem corretamente.

fn main() {
    if cfg!(target_os = "windows") {
        println!("cargo:rerun-if-changed=dungeonmaster-backend.exe.manifest");

        // Passa o manifesto para o linker do Windows para embutir no .exe
        println!("cargo:rustc-link-arg=/MANIFEST:EMBED");
        println!("cargo:rustc-link-arg=/MANIFESTFILE:dungeonmaster-backend.exe.manifest");
    }
}
