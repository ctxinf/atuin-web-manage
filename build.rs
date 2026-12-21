use std::{fs, process::Command};

fn npm(args: &[&str]) {
    let executable = if cfg!(windows) { "npm.cmd" } else { "npm" };
    let status = Command::new(executable)
        .args(args)
        .status()
        .expect("Install Node.js and npm to build the embedded React UI");
    assert!(status.success(), "npm {} failed", args.join(" "));
}

fn main() {
    for path in [
        "web",
        "build.mjs",
        "package.json",
        "package-lock.json",
        "dist/index.html",
    ] {
        println!("cargo:rerun-if-changed={path}");
    }

    // npm writes its hidden lockfile after installing dependencies.
    let installed =
        fs::metadata("node_modules/.package-lock.json").and_then(|file| file.modified());
    if installed.map_or(true, |time| {
        fs::metadata("package-lock.json")
            .unwrap()
            .modified()
            .unwrap()
            > time
    }) {
        npm(&["ci", "--no-audit", "--no-fund"]);
    }
    npm(&["run", "build"]);
}
