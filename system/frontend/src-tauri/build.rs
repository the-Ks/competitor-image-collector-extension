fn main() {
    println!("cargo:rerun-if-env-changed=GUANLAN_DESKTOP_DATA_MODE");
    let mode =
        std::env::var("GUANLAN_DESKTOP_DATA_MODE").unwrap_or_else(|_| "internal".to_string());
    if mode != "internal" && mode != "formal" {
        panic!("GUANLAN_DESKTOP_DATA_MODE must be internal or formal, got {mode}");
    }
    println!("cargo:rustc-env=GUANLAN_DESKTOP_DATA_MODE={mode}");
    tauri_build::build()
}
