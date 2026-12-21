use std::{env, fs, path::Path, process::Command};

fn npm(args: &[&str]) {
    let executable = if cfg!(windows) { "npm.cmd" } else { "npm" };
    let status = Command::new(executable)
        .current_dir("web")
        .args(args)
        .status()
        .expect("Install Node.js and npm to build the embedded React UI");
    assert!(status.success(), "npm {} failed", args.join(" "));
}

fn main() {
    for path in [
        "web/src",
        "web/package.json",
        "web/package-lock.json",
        "scripts/build-web.mjs",
    ] {
        println!("cargo:rerun-if-changed={path}");
    }

    // npm writes its hidden lockfile after installing dependencies.
    let installed =
        fs::metadata("web/node_modules/.package-lock.json").and_then(|file| file.modified());
    if installed.map_or(true, |time| {
        fs::metadata("web/package-lock.json")
            .unwrap()
            .modified()
            .unwrap()
            > time
    }) {
        npm(&["ci", "--no-audit", "--no-fund"]);
    }

    let out_dir = env::var("OUT_DIR").expect("OUT_DIR not set");
    let out_file = Path::new(&out_dir).join("index.html");
    npm(&["run", "build", "--", out_file.to_str().unwrap()]);
}
